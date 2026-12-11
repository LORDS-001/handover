/**
 * Day-1 Fiber spike (PRD §9.2). Runs the real hold-invoice flow between two of
 * our fnn nodes and records what actually happens, so the order service is
 * built on measured behaviour rather than docs.
 *
 *   npm run fiber:spike -- --amount 100000000            # lock, then settle
 *   npm run fiber:spike -- --amount 100000000 --cancel   # lock, then refund
 *   npm run fiber:spike -- --amount 100000000 --hold 30  # lock, never settle, watch for 30 min
 *
 * Reads FIBER_SELLER_RPC_URL / FIBER_BUYER_RPC_URL / FIBER_CURRENCY / RUSD_* from the env
 * (use `node --env-file=.env.local` or export them). Amount is in base units:
 * shannons for CKB, or RUSD base units when RUSD_CODE_HASH is set.
 * Results go to scripts/spike-results/<timestamp>.json for the technical write-up.
 */
import fs from "node:fs";
import path from "node:path";
import { parseConfig } from "../src/lib/config";
import { FiberClient, toHex } from "../src/lib/fiber/client";
import type { InvoiceStatus, PaymentStatus, Script } from "../src/lib/fiber/types";
import { generatePreimage, paymentHashFor } from "../src/lib/secret";

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const opt = (name: string, fallback: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const config = parseConfig(process.env);
const amount = BigInt(opt("amount", "100000000"));
const mode = flag("cancel") ? "cancel" : flag("hold") ? "hold" : "settle";
const holdMinutes = Number(opt("hold", "0"));

const log: { t: number; step: string; data?: unknown }[] = [];
const t0 = Date.now();
function note(step: string, data?: unknown) {
  log.push({ t: Date.now() - t0, step, data });
  console.log(`+${((Date.now() - t0) / 1000).toFixed(1)}s  ${step}`, data === undefined ? "" : JSON.stringify(data, null, 2));
}

const seller = new FiberClient({ url: config.FIBER_SELLER_RPC_URL, token: config.FIBER_RPC_TOKEN });
const buyer = new FiberClient({ url: config.FIBER_BUYER_RPC_URL, token: config.FIBER_RPC_TOKEN });
const udt: Script | undefined =
  config.RUSD_CODE_HASH && config.RUSD_ARGS
    ? { code_hash: config.RUSD_CODE_HASH as `0x${string}`, hash_type: config.RUSD_HASH_TYPE, args: config.RUSD_ARGS as `0x${string}` }
    : undefined;

async function waitFor<T>(label: string, fn: () => Promise<T>, done: (v: T) => boolean, timeoutMs: number, everyMs = 1000) {
  const start = Date.now();
  let last: T | undefined;
  while (Date.now() - start < timeoutMs) {
    last = await fn();
    if (done(last)) {
      note(`${label} after ${Date.now() - start}ms`, last);
      return last;
    }
    await new Promise((r) => setTimeout(r, everyMs));
  }
  note(`${label} TIMED OUT after ${timeoutMs}ms`, last);
  return last;
}

async function main() {
  note("config", {
    seller: config.FIBER_SELLER_RPC_URL,
    buyer: config.FIBER_BUYER_RPC_URL,
    currency: config.FIBER_CURRENCY,
    amount: amount.toString(),
    asset: udt ? "RUSD (UDT)" : "CKB",
    mode,
  });

  const [sInfo, bInfo] = await Promise.all([seller.nodeInfo(), buyer.nodeInfo()]);
  note("node_info", {
    seller: { version: sInfo.version, commit: sInfo.commit_hash, pubkey: sInfo.pubkey, tlc_expiry_delta: sInfo.tlc_expiry_delta },
    buyer: { version: bInfo.version, commit: bInfo.commit_hash, pubkey: bInfo.pubkey },
    // Q: are integers hex strings? This shows the raw encoding.
    raw_number_encoding_sample: { channel_count: sInfo.channel_count, tlc_min_value: sInfo.tlc_min_value },
  });

  const { channels } = await buyer.listChannels({});
  note(
    "buyer channels",
    channels.map((c) => ({
      id: c.channel_id,
      peer: c.pubkey,
      state: c.state,
      udt: c.funding_udt_type_script ?? "CKB",
      local_balance: c.local_balance,
      remote_balance: c.remote_balance,
      enabled: c.enabled,
    })),
  );

  const preimage = generatePreimage();
  const hash = await paymentHashFor(preimage);
  note("generated code (buyer side)", { payment_hash: hash });

  const invoice = await seller.newInvoice({
    amount: toHex(amount),
    currency: config.FIBER_CURRENCY,
    description: "Handover spike",
    payment_hash: hash,
    hash_algorithm: "sha256",
    expiry: toHex(15 * 60),
    final_expiry_delta: toHex(Math.round(config.INVOICE_FINAL_EXPIRY_HOURS * 3_600_000)),
    ...(udt ? { udt_type_script: udt } : {}),
  });
  note("new_invoice (hold, hash only)", { invoice_address: invoice.invoice_address, invoice: invoice.invoice });

  const open = await seller.getInvoice(hash);
  note("get_invoice before payment", { status: open.status });

  const sent = await buyer.sendPayment({ invoice: invoice.invoice_address, timeout: toHex(120) });
  note("send_payment", sent);

  // Q: does get_invoice reliably report Received for hold invoices?
  await waitFor<InvoiceStatus>("invoice Received", async () => (await seller.getInvoice(hash)).status, (s) => s !== "Open", 120_000);
  const payWhileHeld = await buyer.getPayment(hash);
  note("buyer get_payment while held", { status: payWhileHeld.status, fee: payWhileHeld.fee });

  if (mode === "settle") {
    await seller.settleInvoice(hash, preimage as `0x${string}`);
    note("settle_invoice called");
    await waitFor<InvoiceStatus>("invoice Paid", async () => (await seller.getInvoice(hash)).status, (s) => s === "Paid", 120_000);
    await waitFor<PaymentStatus>("buyer payment Success", async () => (await buyer.getPayment(hash)).status, (s) => s === "Success" || s === "Failed", 120_000);
  } else if (mode === "cancel") {
    await seller.cancelInvoice(hash);
    note("cancel_invoice called");
    // Q: refund timing — how long until the buyer sees the payment fail back?
    await waitFor<PaymentStatus>("buyer payment Failed (refunded)", async () => (await buyer.getPayment(hash)).status, (s) => s === "Failed" || s === "Success", 300_000);
    note("invoice after cancel", { status: (await seller.getInvoice(hash)).status });
  } else {
    // Q: what happens to a Received hold invoice that is never settled?
    const until = Date.now() + holdMinutes * 60_000;
    while (Date.now() < until) {
      const [inv, pay] = await Promise.all([seller.getInvoice(hash), buyer.getPayment(hash)]);
      note("holding", { invoice: inv.status, payment: pay.status });
      if (inv.status !== "Received") break;
      await new Promise((r) => setTimeout(r, 60_000));
    }
    note("hold window done — cancelling to release funds");
    await seller.cancelInvoice(hash).catch((e) => note("cancel failed", String(e)));
  }

  const after = await buyer.listChannels({});
  note("buyer channel balances after", after.channels.map((c) => ({ id: c.channel_id, local_balance: c.local_balance })));
}

main()
  .catch((error) => {
    note("ERROR", { message: String(error), data: (error as { data?: unknown }).data });
    process.exitCode = 1;
  })
  .finally(() => {
    const dir = path.join(process.cwd(), "scripts", "spike-results");
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `${new Date().toISOString().replace(/[:.]/g, "-")}-${mode}.json`);
    fs.writeFileSync(file, JSON.stringify(log, null, 2));
    console.log(`\nSaved ${file}`);
  });
