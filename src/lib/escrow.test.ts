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
