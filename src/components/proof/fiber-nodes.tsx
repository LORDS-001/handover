import { ExternalLink } from "lucide-react";
import { CopyButton } from "@/components/ui/copy-button";
import { getConfig } from "@/lib/config";
import { formatRusd } from "@/lib/money";
import { explorerTxUrl, nodesStatus, type NodeRole } from "@/server/node-status";
import { database } from "@/server/services";

const ROLE: Record<NodeRole, { name: string; job: string }> = {
  platform: { name: "Platform node", job: "Issues the hold invoices, settles them at the handover and cancels them for refunds." },
  demo_wallet: { name: "Demo wallet node", job: "Pays for visitors who don't have a Fiber wallet of their own." },
};

const short = (s: string) => `${s.slice(0, 10)}…${s.slice(-6)}`;

/** Both Fiber nodes behind this server, asked live (cached 30 s). Fiber mode only. */
export async function FiberNodes() {
  await database(); // request time, not build time
  const pending = nodesStatus();
  if (!pending) return null;
  const { nodes, network } = await pending;
  const decimals = getConfig().RUSD_DECIMALS;

  return (
    <section aria-labelledby="nodes" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="nodes" className="text-h2 font-bold">
          Our Fiber nodes, right now
        </h2>
        <p className="text-small text-text-2">
          Checked live from this server (refreshed every 30 seconds). Each channel links to the CKB transaction that opened it.{" "}
          <a href="/api/status" className="font-medium text-accent-ink hover:underline">
            Same data as JSON
          </a>
          .
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {nodes.map((n) => (
          <div key={n.role} className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-1 dark:border dark:border-border">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-body font-semibold">{ROLE[n.role].name}</p>
                <p className="text-small text-text-2">{ROLE[n.role].job}</p>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-medium ${n.online ? "bg-success-soft text-success" : "bg-danger-soft text-danger"}`}
              >
                <span className={`size-1.5 rounded-full ${n.online ? "bg-success" : "bg-danger"}`} aria-hidden />
                {n.online ? "Online" : "Not answering"}
              </span>
            </div>
            {n.online && (
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-small">
                <div>
                  <dt className="text-text-2">Answered in</dt>
                  <dd className="num">{n.ms} ms</dd>
                </div>
                <div>
                  <dt className="text-text-2">Fiber version</dt>
                  <dd className="mono">{n.version ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-text-2">Peers</dt>
                  <dd className="num">{n.peers ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-text-2">Channels ready</dt>
                  <dd className="num">
                    {n.channels.filter((c) => c.ready).length} of {n.channels.length}
                  </dd>
                </div>
                {n.pubkey && (
                  <div className="col-span-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <dt className="text-text-2">Node ID</dt>
                      <dd className="mono truncate" title={n.pubkey}>
                        {short(n.pubkey)}
                      </dd>
                    </div>
                    <CopyButton value={n.pubkey} label="Copy" copiedMessage="Node ID copied" variant="ghost" />
                  </div>
                )}
              </dl>
            )}
            {n.channels.length > 0 && (
              <ul className="flex flex-col divide-y divide-border border-t border-border text-small">
                {n.channels.map((c, i) => (
                  <li key={i} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
                    <span>
                      <span className={c.ready ? "text-success" : "text-text-2"}>{c.ready ? "Ready" : c.state}</span>
                      <span className="text-text-2"> · {formatRusd(c.localBalance, decimals, 0)} on our side of {formatRusd(c.capacity, decimals, 0)}</span>
                    </span>
                    {c.fundingTx && (
                      <a
                        href={explorerTxUrl(network, c.fundingTx)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-accent-ink hover:underline"
                      >
                        Funding transaction
                        <ExternalLink size={13} aria-hidden />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
