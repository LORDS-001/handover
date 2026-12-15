import { describe, expect, it } from "vitest";
import type { Config } from "./config";
import { FiberEscrow } from "./escrow";

const config = {
  FIBER_SELLER_RPC_URL: "http://127.0.0.1:1",
  FIBER_BUYER_RPC_URL: "http://127.0.0.1:2",
  FIBER_LOG_CALLS: "0",
  FIBER_CURRENCY: "Fibt",
  NEXT_PUBLIC_PAYMENT_ASSET: "CKB",
  INVOICE_FINAL_EXPIRY_HOURS: 20,
} as unknown as Config;

const channel = (state: unknown, local: bigint, enabled = true) => ({
  channel_id: "0x01",
  state,
  local_balance: `0x${local.toString(16)}`,
  remote_balance: "0x0",
  enabled,
});

function escrowWith({ platform, channels }: { platform?: Error; channels?: unknown[] | Error }) {
  const e = new FiberEscrow(config);
  Object.assign(e, {
    seller: { nodeInfo: async () => (platform ? Promise.reject(platform) : { pubkey: "02aa" }) },
    buyer: {
      listChannels: async () => (channels instanceof Error ? Promise.reject(channels) : { channels: channels ?? [] }),
    },
  });
  return e;
}

describe("demo wallet status", () => {
  it("is ready with the spendable balance of ready channels", async () => {
    const w = await escrowWith({
      channels: [
        channel({ state_name: "ChannelReady" }, BigInt(300)),
        channel({ state_name: "ChannelReady" }, BigInt(50)),
      ],
    }).demoWallet();
    expect(w).toEqual({ ready: true, spendable: BigInt(350) });
  });

  it("explains each way it can't pay", async () => {
    expect((await escrowWith({ platform: new Error("down") }).demoWallet()).reason).toBe("platform_offline");
    expect((await escrowWith({ channels: new Error("down") }).demoWallet()).reason).toBe("wallet_offline");
    expect((await escrowWith({ channels: [] }).demoWallet()).reason).toBe("no_channel");
    const pending = await escrowWith({
      channels: [channel({ state_name: "AwaitingChannelReady" }, BigInt(300))],
    }).demoWallet();
    expect(pending).toMatchObject({ ready: false, reason: "channel_not_ready" });
    const disabled = await escrowWith({
      channels: [channel({ state_name: "ChannelReady" }, BigInt(300), false)],
    }).demoWallet();
    expect(disabled.ready).toBe(false);
  });
});

describe("demo wallet link to the platform node", () => {
  const ready = [channel({ state_name: "ChannelReady" }, BigInt(300))];

  function linkedEscrow(opts: { connected: boolean; reconnects: boolean; reportsPubkeys?: boolean; alone?: boolean }) {
    const state = { connected: opts.connected, dialed: [] as unknown[], paid: 0 };
    const e = new FiberEscrow(config);
    e.reconnectTiming = { waitMs: 20, pollMs: 5, settleMs: 0 };
    const peer = (pubkey: string) => (opts.reportsPubkeys === false ? { peer_id: "Qm" } : { pubkey });
    Object.assign(e, {
      seller: { nodeInfo: async () => ({ pubkey: "02aa", addresses: ["/ip4/0.0.0.0/tcp/8228/p2p/QmX"] }) },
      buyer: {
        listChannels: async () => ({ channels: ready }),
        listPeers: async () => ({ peers: state.connected ? [peer("02aa")] : opts.alone ? [] : [peer("03ff")] }),
        connectPeer: async (p: unknown) => {
          state.dialed.push(p);
          if (opts.reconnects) state.connected = true;
          return null;
        },
        sendPayment: async () => {
          state.paid++;
          return { status: "Inflight" };
        },
      },
    });
    return { e, state };
  }

  it("leaves a connected wallet alone", async () => {
    const { e, state } = linkedEscrow({ connected: true, reconnects: true });
    expect((await e.demoWallet()).ready).toBe(true);
    expect(state.dialed).toEqual([]);
  });

  it("reconnects after a restart, on the platform node's local P2P port", async () => {
    const { e, state } = linkedEscrow({ connected: false, reconnects: true });
    expect(await e.demoWallet()).toEqual({ ready: true, spendable: BigInt(300) });
    expect(state.dialed).toEqual([{ address: "/ip4/127.0.0.1/tcp/8228" }]);
  });

  it("reconnects when the wallet is connected to nobody at all (right after a restart)", async () => {
    const { e, state } = linkedEscrow({ connected: false, reconnects: true, alone: true, reportsPubkeys: false });
    expect((await e.demoWallet()).ready).toBe(true);
    expect(state.dialed).toHaveLength(1);
  });

  it("reconnects before paying", async () => {
    const { e, state } = linkedEscrow({ connected: false, reconnects: true });
    await e.payFromDemoWallet("fibt1...");
    expect(state.dialed).toHaveLength(1);
    expect(state.paid).toBe(1);
  });

  it("reports it can't pay when the nodes won't reconnect", async () => {
    const { e } = linkedEscrow({ connected: false, reconnects: false });
    expect(await e.demoWallet()).toMatchObject({ ready: false, reason: "not_connected" });
  });

  it("doesn't block payments when the node doesn't report peer pubkeys", async () => {
    const { e, state } = linkedEscrow({ connected: false, reconnects: false, reportsPubkeys: false });
    expect((await e.demoWallet()).ready).toBe(true);
    expect(state.dialed).toEqual([]);
  });
});

describe("seller cash-out over keysend", () => {
  function payingEscrow(reply: (params: Record<string, unknown>) => unknown) {
    const calls: Record<string, unknown>[] = [];
    const e = new FiberEscrow(config);
    Object.assign(e, {
      seller: {
        sendPayment: async (params: Record<string, unknown>) => {
          calls.push(params);
          return reply(params);
        },
      },
    });
    return { e, calls };
  }
  const wallet = `02${"ab".repeat(32)}`;

  it("pays the wallet by its ID, with no invoice, and returns the node's payment hash", async () => {
    const { e, calls } = payingEscrow(() => ({ payment_hash: "0xfeed", status: "Inflight" }));
    expect(await e.sendPayout({ walletId: wallet, amount: BigInt(500_000_000) })).toEqual({ paymentHash: "0xfeed", status: "Inflight", error: undefined });
    expect(calls[0]).toMatchObject({ target_pubkey: wallet, amount: "0x1dcd6500", keysend: true });
    expect(calls[0]).not.toHaveProperty("invoice");
    expect(calls[0]).not.toHaveProperty("dry_run");
  });

  it("checks a wallet can be reached with a dry run, and treats errors as unreachable", async () => {
    const ok = payingEscrow(() => ({ payment_hash: "0x1", status: "Created" }));
    expect(await ok.e.canReach(wallet, BigInt(1))).toBe(true);
    expect(ok.calls[0]).toMatchObject({ dry_run: true, keysend: true });
    const noRoute = payingEscrow(() => Promise.reject(new Error("no path found")));
    expect(await noRoute.e.canReach(wallet, BigInt(1))).toBe(false);
  });
});
