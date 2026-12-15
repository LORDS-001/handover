import { connection } from "next/server";
import { getConfig } from "@/lib/config";
import { handler } from "@/server/api";
import { explorerTxUrl, nodesStatus } from "@/server/node-status";

/** Public: are this server's Fiber nodes up, which version, and their channels. Shown on /proof. */
export const GET = handler(async () => {
  await connection();
  const pending = nodesStatus();
  if (!pending) return Response.json({ payments: getConfig().ESCROW_MODE, nodes: [] }, { headers: { "cache-control": "no-store" } });
  const { checkedAt, network, nodes } = await pending;
  return Response.json(
    {
      payments: "fiber",
      network,
      checkedAt: new Date(checkedAt).toISOString(),
      nodes: nodes.map((n) => ({
        role: n.role,
        online: n.online,
        ms: n.ms,
        version: n.version,
        pubkey: n.pubkey,
        peers: n.peers,
        channels: n.channels.map((c) => ({
          state: c.state,
          capacity: c.capacity.toString(),
          localBalance: c.localBalance.toString(),
          fundingTx: c.fundingTx,
          explorer: c.fundingTx ? explorerTxUrl(network, c.fundingTx) : null,
        })),
      })),
    },
    { headers: { "cache-control": "no-store" } },
  );
});
