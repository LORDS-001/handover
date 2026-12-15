import "server-only";
import { getConfig } from "@/lib/config";
import { FiberClient, fromHex } from "@/lib/fiber/client";
import { fundingTxOf } from "@/lib/fiber/channels";
import type { Channel, NodeInfo } from "@/lib/fiber/types";

export type NodeRole = "platform" | "demo_wallet";

export interface ChannelStatus {
  state: string;
  ready: boolean;
  capacity: bigint;
  localBalance: bigint;
  /** The channel's funding transaction on CKB, when the node reports it. */
  fundingTx: string | null;
}

export interface NodeStatus {
  role: NodeRole;
  online: boolean;
  /** How long node_info took to answer, in milliseconds. */
  ms: number | null;
  version: string | null;
  pubkey: string | null;
  peers: number | null;
  channels: ChannelStatus[];
}

export interface NodesStatus {
  checkedAt: number;
  network: "testnet" | "mainnet";
  nodes: NodeStatus[];
}

const stateName = (c: Channel) =>
  typeof c.state === "string" ? c.state : ((c.state as { state_name?: string } | null)?.state_name ?? "Unknown");

const num = (v: unknown) => {
  try {
    return typeof v === "string" || typeof v === "number" ? Number(fromHex(v)) : null;
  } catch {
    return null;
  }
};

async function check(role: NodeRole, url: string, token?: string): Promise<NodeStatus> {
  const client = new FiberClient({ url, token, timeoutMs: 5_000 });
  const started = Date.now();
  try {
    const info = await client.call<NodeInfo>("node_info");
    const ms = Date.now() - started;
    const { channels } = await client.call<{ channels: Channel[] }>("list_channels", [{}]);
    return {
      role,
      online: true,
      ms,
      version: info.version ?? null,
      pubkey: info.pubkey ?? null,
      peers: num(info.peers_count),
      channels: channels.map((c) => {
        const local = fromHex(c.local_balance);
        const state = stateName(c);
        return {
          state,
          ready: state === "ChannelReady",
          capacity: local + fromHex(c.remote_balance),
          localBalance: local,
          fundingTx: fundingTxOf(c),
        };
      }),
    };
  } catch {
    return { role, online: false, ms: null, version: null, pubkey: null, peers: null, channels: [] };
  }
}

/** Shared for a short while: anyone can open the status page, and each check is two RPC calls per node. */
const FRESH_MS = 30_000;
let cached: { at: number; status: Promise<NodesStatus> } | null = null;

/** Both Fiber nodes this server runs, as seen right now. Null unless payments are live (ESCROW_MODE=fiber). */
export function nodesStatus(): Promise<NodesStatus> | null {
  const config = getConfig();
  if (config.ESCROW_MODE !== "fiber") return null;
  const now = Date.now();
  if (!cached || now - cached.at > FRESH_MS) {
    cached = {
      at: now,
      status: Promise.all([
        check("platform", config.FIBER_SELLER_RPC_URL, config.FIBER_RPC_TOKEN),
        check("demo_wallet", config.FIBER_BUYER_RPC_URL, config.FIBER_RPC_TOKEN),
      ]).then((nodes) => ({ checkedAt: now, network: config.FIBER_CURRENCY === "Fibb" ? "mainnet" : "testnet", nodes })),
    };
  }
  return cached.status;
}

export function explorerTxUrl(network: NodesStatus["network"], tx: string) {
  return `https://${network === "testnet" ? "testnet." : ""}explorer.nervos.org/transaction/${tx}`;
}
