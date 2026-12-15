#!/usr/bin/env node
// Fiber helper for the Handover server. No dependencies; Node 20+.
//
//   node deploy/fiber.mjs status            addresses to fund, balances, channels
//   node deploy/fiber.mjs open-channel 1000 buyer node opens a channel to the platform node (amount in CKB)
//   node deploy/fiber.mjs test-hold          real hold-invoice check: lock+release, then lock+refund
//   node deploy/fiber.mjs rebalance [CKB]    send money back from the platform side so the demo wallet can keep paying
//   node deploy/fiber.mjs wallet-id          the demo-wallet node's ID, to test seller cash-out
//   node deploy/fiber.mjs pay fibt1…         pay an order from the demo-wallet node as an outside wallet (a sale that can be cashed out)
//   node deploy/fiber.mjs reconnect          reconnect the demo wallet to the platform node (status does this too)
//
// Reads FIBER_SELLER_RPC_URL / FIBER_BUYER_RPC_URL (defaults 127.0.0.1:8227 / :8237) and CKB_RPC_URL.
import { createHash, randomBytes } from "node:crypto";
import { scriptToAddress } from "./ckb-address.mjs";

const PLATFORM = process.env.FIBER_SELLER_RPC_URL ?? "http://127.0.0.1:8227";
const BUYER = process.env.FIBER_BUYER_RPC_URL ?? "http://127.0.0.1:8237";
const CKB_RPC = process.env.CKB_RPC_URL ?? "https://testnet.ckbapp.dev/";
const SHANNONS = 100_000_000n;
const hex = (n) => `0x${BigInt(n).toString(16)}`;
const ckb = (v) => `${(Number(BigInt(v)) / 1e8).toLocaleString("en-US", { maximumFractionDigits: 2 })} CKB`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let id = 1;
async function rpc(url, method, params = []) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: id++, method, params }),
  });
  const body = await res.json();
  if (body.error) throw new Error(`${method}: ${body.error.message ?? JSON.stringify(body.error)}`);
  return body.result;
}

const stateName = (c) => c.state?.state_name ?? c.state_name ?? (typeof c.state === "string" ? c.state : JSON.stringify(c.state));

async function node(label, url) {
  try {
    const info = await rpc(url, "node_info", []);
    return { label, url, info, address: scriptToAddress(info.default_funding_lock_script, "testnet") };
  } catch (e) {
    console.error(`${label} node at ${url} isn't answering: ${e.message}`);
    console.error(`  Check it: sudo systemctl status fiber-${label} ; sudo journalctl -u fiber-${label} -n 50`);
    process.exit(1);
  }
}

async function onChainBalance(lock) {
  try {
    const r = await rpc(CKB_RPC, "get_cells_capacity", [{ script: lock, script_type: "lock" }]);
    return r?.capacity ?? "0x0";
  } catch {
    return null;
  }
}

async function status() {
  const nodes = [await node("platform", PLATFORM), await node("buyer", BUYER)];
  const balances = {};
  for (const n of nodes) {
    const bal = await onChainBalance(n.info.default_funding_lock_script);
    balances[n.label] = bal;
    const { channels } = await rpc(n.url, "list_channels", [{}]);
    console.log(`\n${n.label.toUpperCase()} node  (Fiber ${n.info.version})`);
    console.log(`  Fund this address:  ${n.address}`);
    console.log(`  On-chain balance:   ${bal === null ? "unknown (CKB RPC unreachable)" : ckb(bal)}`);
    console.log(`  Node id:            ${n.info.pubkey}`);
    console.log(`  Peers / channels:   ${Number(n.info.peers_count)} / ${channels.length}`);
    for (const c of channels) {
      console.log(`    ${c.channel_id.slice(0, 18)}…  ${stateName(c)}  mine ${ckb(c.local_balance)}  theirs ${ckb(c.remote_balance)}`);
    }
  }
  console.log("\nFaucet: https://faucet.nervos.org  (paste each address; testnet funds take a minute or two)");

  // One line that says whether checkout's demo wallet can pay, and what to do if not.
  const [platform] = nodes;
  const linked = await connectNodes(platform);
  const { channels } = await rpc(BUYER, "list_channels", [{ pubkey: platform.info.pubkey }]);
  const ready = channels.filter((c) => stateName(c) === "ChannelReady");
  const spendable = ready.reduce((s, c) => s + BigInt(c.local_balance), 0n);
  let verdict;
  if (ready.length && linked === false)
    verdict = "NO. The two nodes are disconnected and didn't reconnect. Check both are running: sudo systemctl status fiber-platform fiber-buyer";
  else if (ready.length && spendable >= 50n * SHANNONS) verdict = `YES. The demo wallet can spend ${ckb(spendable)}.`;
  else if (ready.length) verdict = `LOW. The demo wallet has only ${ckb(spendable)} left. Run: node deploy/fiber.mjs rebalance`;
  else if (channels.length) verdict = `NOT YET. The channel is ${channels.map(stateName).join(", ")}. Wait a few minutes and run status again.`;
  else if (balances.buyer !== null && BigInt(balances.buyer ?? 0) < 1200n * SHANNONS)
    verdict = `NO. The buyer node needs about 1,200 CKB on chain first (has ${ckb(balances.buyer ?? 0)}). Use the faucet.`;
  else verdict = "NO. There's no channel yet. Run: node deploy/fiber.mjs open-channel 1000";
  console.log(`\nReady to take payments: ${verdict}`);
}

/** Completed orders move money to the platform side; send some back so the demo wallet can keep paying. */
async function rebalance(amountCkb) {
  const platformNode = await node("platform", PLATFORM); // exits with help if it's down
  const buyer = await node("buyer", BUYER);
  await connectNodes(platformNode);
  const { channels } = await rpc(PLATFORM, "list_channels", [{ pubkey: buyer.info.pubkey }]);
  const ready = channels.filter((c) => stateName(c) === "ChannelReady");
  if (!ready.length) {
    console.error("No ready channel between the two nodes. Run status first.");
    process.exit(1);
  }
  const platformSide = ready.reduce((s, c) => s + BigInt(c.local_balance), 0n);
  const amount = amountCkb ? BigInt(Math.round(Number(amountCkb))) * SHANNONS : platformSide / 2n;
  if (amount <= 0n || amount > platformSide) {
    console.error(`The platform side holds ${ckb(platformSide)}; can't move ${ckb(amount)}.`);
    process.exit(1);
  }
  const preimage = `0x${randomBytes(32).toString("hex")}`;
  const { invoice_address } = await rpc(BUYER, "new_invoice", [
    {
      amount: hex(amount),
      currency: "Fibt",
      description: "Handover demo wallet top-up",
      payment_preimage: preimage,
      hash_algorithm: "sha256",
      expiry: hex(600),
    },
  ]);
  console.log(`Moving ${ckb(amount)} from the platform node back to the demo wallet…`);
  const pay = await rpc(PLATFORM, "send_payment", [{ invoice: invoice_address, timeout: hex(60) }]);
  for (let i = 0; i < 40; i++) {
    const p = await rpc(PLATFORM, "get_payment", [{ payment_hash: pay.payment_hash }]);
    if (p.status === "Success") {
      console.log("Done. Run status to see the new balances.");
      return;
    }
    if (p.status === "Failed") {
      console.error(`Failed: ${p.failed_error ?? "unknown error"}`);
      process.exit(1);
    }
    await sleep(1500);
  }
  console.error("Still in flight after a minute. Run status later.");
}

async function openChannel(amountCkb) {
  const platform = await node("platform", PLATFORM);
  const buyer = await node("buyer", BUYER);
  const bal = await onChainBalance(buyer.info.default_funding_lock_script);
  const amount = BigInt(Math.round(Number(amountCkb))) * SHANNONS;
  if (bal !== null && BigInt(bal) < amount + 200n * SHANNONS) {
    console.error(`The buyer node has ${ckb(bal)}; it needs about ${ckb(amount + 200n * SHANNONS)} (channel + fees). Use the faucet first.`);
    process.exit(1);
  }
  const port = (platform.info.addresses ?? []).map((a) => a.match(/\/tcp\/(\d+)/)?.[1]).find(Boolean) ?? "8228";
  console.log(`Connecting the buyer node to the platform node on port ${port}…`);
  await rpc(BUYER, "connect_peer", [{ address: `/ip4/127.0.0.1/tcp/${port}`, pubkey: platform.info.pubkey }]).catch(async () =>
    rpc(BUYER, "connect_peer", [{ address: `/ip4/127.0.0.1/tcp/${port}` }]),
  );
  await sleep(3000);
  console.log(`Opening a ${amountCkb} CKB channel…`);
  const { temporary_channel_id } = await rpc(BUYER, "open_channel", [{ pubkey: platform.info.pubkey, funding_amount: hex(amount), public: true }]);
  console.log(`  requested (${temporary_channel_id}). Waiting for it to confirm on chain; this can take a few minutes.`);
  for (let i = 0; i < 120; i++) {
    const { channels } = await rpc(BUYER, "list_channels", [{ pubkey: platform.info.pubkey }]);
    const states = channels.map(stateName);
    if (states.includes("ChannelReady")) {
      console.log("Channel is ready. Payments can flow from the buyer node to the platform node.");
      return;
    }
    process.stdout.write(`\r  ${states.join(", ") || "waiting"} (${i * 10}s)   `);
    await sleep(10_000);
  }
  console.log("\nStill not ready after 20 minutes. Run `status` again later; on-chain confirmation can be slow.");
}

async function waitInvoice(hash, want, ms = 60_000) {
  const end = Date.now() + ms;
  let status;
  while (Date.now() < end) {
    status = (await rpc(PLATFORM, "get_invoice", [{ payment_hash: hash }])).status;
    if (want.includes(status)) return status;
    await sleep(1500);
  }
  throw new Error(`invoice stayed ${status}, expected ${want.join("/")}`);
}

async function holdOnce(amount, finish) {
  const preimage = `0x${randomBytes(32).toString("hex")}`;
  const hash = `0x${createHash("sha256").update(Buffer.from(preimage.slice(2), "hex")).digest("hex")}`;
  const { invoice_address } = await rpc(PLATFORM, "new_invoice", [
    {
      amount: hex(amount),
      currency: "Fibt",
      description: `Handover test (${finish})`,
      payment_hash: hash,
      hash_algorithm: "sha256",
      expiry: hex(900),
      final_expiry_delta: hex(Number(process.env.INVOICE_FINAL_EXPIRY_HOURS ?? 96) * 3_600_000),
    },
  ]);
  console.log(`  hold invoice created`);
  const pay = await rpc(BUYER, "send_payment", [{ invoice: invoice_address, timeout: hex(60) }]);
  console.log(`  buyer paid: ${pay.status}`);
  console.log(`  invoice: ${await waitInvoice(hash, ["Received"])} (money is locked; the platform can't take it without the code)`);
  if (finish === "release") {
    await rpc(PLATFORM, "settle_invoice", [{ payment_hash: hash, payment_preimage: preimage }]);
    console.log(`  invoice: ${await waitInvoice(hash, ["Paid"])} (released with the buyer's secret)`);
  } else {
    await rpc(PLATFORM, "cancel_invoice", [{ payment_hash: hash }]);
    console.log(`  invoice: ${await waitInvoice(hash, ["Cancelled"])} (refunded)`);
  }
  for (let i = 0; i < 40; i++) {
    const p = await rpc(BUYER, "get_payment", [{ payment_hash: hash }]);
    if (p.status === "Success" || p.status === "Failed") {
      console.log(`  buyer side: ${p.status}${finish === "refund" && p.status === "Failed" ? " (money back with the buyer)" : ""}`);
      return p.status;
    }
    await sleep(1500);
  }
  return "unknown";
}

async function testHold() {
  const amount = 10n * SHANNONS;
  await connectNodes(await node("platform", PLATFORM));
  console.log("1) Lock 10 CKB, then release it (a completed handover):");
  const a = await holdOnce(amount, "release");
  console.log("\n2) Lock 10 CKB, then refund it (a handover that didn't happen):");
  const b = await holdOnce(amount, "refund");
  const ok = a === "Success" && b === "Failed";
  console.log(ok ? "\nBoth work. Set ESCROW_MODE=fiber and restart the app." : "\nSomething didn't behave as expected; send this output to your developer.");
  process.exit(ok ? 0 : 1);
}

/**
 * Seller cash-out pays a Fiber wallet by its ID. The demo-wallet node shares a channel with the
 * platform node, so it can stand in for a seller's wallet: add this ID in Dashboard → Wallet.
 * The CKB lands back in the demo wallet.
 */
async function walletId() {
  const { info } = await node("buyer", BUYER);
  console.log("Demo-wallet node ID. Add it in Dashboard → Wallet → Add wallet to cash out:\n");
  console.log(info.pubkey);
}

/**
 * Pay a Handover order's payment request from the demo-wallet node, the way a buyer's own wallet
 * would. Sales paid with the checkout's demo-wallet button can't be cashed out (they're Handover's
 * test money); this is how the operator makes a sale that can, to try cash-out end to end.
 */
async function payInvoice(invoice) {
  if (!invoice?.startsWith("fib")) {
    console.error("Give the payment request from checkout (Pay from your own Fiber wallet), e.g. node deploy/fiber.mjs pay fibt1…");
    process.exit(1);
  }
  await connectNodes(await node("platform", PLATFORM), true);
  const res = await rpc(BUYER, "send_payment", [{ invoice, timeout: hex(60) }]);
  console.log(`Sent: ${res.status}${res.failed_error ? ` (${res.failed_error})` : ""}. The order page shows it locked within a few seconds.`);
}

/**
 * After either node restarts (the setup script restarts both), the demo wallet loses its link to
 * the platform node. Channels still say ChannelReady, but payments fail until they reconnect.
 * Returns true (linked), false (couldn't link) or null (this fnn doesn't report peer pubkeys).
 */
async function connectNodes(platform, quiet = false) {
  const linked = async () => {
    const { peers } = await rpc(BUYER, "list_peers", []).catch(() => ({ peers: [] }));
    if (!peers.some((p) => typeof p.pubkey === "string")) return peers.length ? null : false;
    return peers.some((p) => p.pubkey === platform.info.pubkey);
  };
  const before = await linked();
  if (before !== false) return before;
  const port = (platform.info.addresses ?? []).map((a) => a.match(/\/tcp\/(\d+)/)?.[1]).find(Boolean) ?? "8228";
  if (!quiet) console.log("\nThe demo wallet wasn't connected to the platform node (normal after a restart). Reconnecting…");
  await rpc(BUYER, "connect_peer", [{ address: `/ip4/127.0.0.1/tcp/${port}` }]).catch(() =>
    rpc(BUYER, "connect_peer", [{ pubkey: platform.info.pubkey }]).catch(() => null),
  );
  for (let i = 0; i < 20; i++) {
    await sleep(500);
    if ((await linked()) !== false) {
      if (!quiet) console.log("  Reconnected.");
      await sleep(1500);
      return true;
    }
  }
  if (!quiet) console.log("  Couldn't reconnect.");
  return false;
}

async function reconnect() {
  const platform = await node("platform", PLATFORM);
  await node("buyer", BUYER);
  const linked = await connectNodes(platform);
  console.log(linked === false ? "Not connected. Check both nodes: sudo systemctl status fiber-platform fiber-buyer" : "The demo wallet and the platform node are connected.");
  if (linked === false) process.exit(1);
}

const [cmd, arg] = process.argv.slice(2);
const run = { status, "open-channel": () => openChannel(arg ?? "1000"), "test-hold": testHold, rebalance: () => rebalance(arg), "wallet-id": walletId, pay: () => payInvoice(arg), reconnect }[cmd];
if (!run) {
  console.log("Usage: node deploy/fiber.mjs status | open-channel [CKB] | test-hold | rebalance [CKB] | wallet-id | pay <invoice> | reconnect");
  process.exit(1);
}
run().catch((e) => {
  console.error(`\nFailed: ${e.message}`);
  process.exit(1);
});
