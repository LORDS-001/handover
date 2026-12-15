import { getConfig } from "@/lib/config";
import { formatRusd } from "@/lib/money";
import { formatAgo } from "@/lib/time";
import { proofPayments, type ProofPayment } from "@/server/queries";
import { database } from "@/server/services";

type Activity = { key: string; at: number; ago: string; what: string; tone: "lock" | "release" | "refund"; item: string; shop: string; amount: string };

const DOT = { lock: "bg-[#F5B544]", release: "bg-[#3CC68A]", refund: "bg-white/50" } as const;

/**
 * The latest real payments on this server, as they happen: locked, released at the handover,
 * or refunded. Built from the same rows as /proof, so private sales stay "Private sale" and
 * buyers are never named. Fiber mode only; nothing shows before the first payment.
 */
export async function LiveActivity() {
  const config = getConfig();
  if (config.ESCROW_MODE !== "fiber") return null;
  const db = await database();
  const payments = proofPayments(db, 12);
  if (payments.length === 0) return null;

  const events = latestActivity(payments, config.RUSD_DECIMALS);

  return (
    <div className="mt-6 rounded-[24px] border border-white/10 p-7">
      <p className="flex items-center gap-2.5 text-caption font-medium uppercase tracking-[0.18em] text-white/60">
        <span className="relative flex size-2" aria-hidden>
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#3CC68A] opacity-60 motion-reduce:hidden" />
          <span className="relative inline-flex size-2 rounded-full bg-[#3CC68A]" />
        </span>
        Latest activity
      </p>
      <ul className="mt-5 flex flex-col divide-y divide-white/10">
        {events.map((e) => (
          <li key={e.key} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <span className={`size-2 shrink-0 rounded-full ${DOT[e.tone]}`} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="truncate text-body text-white">
                {e.what}
                <span className="text-white/60"> · {e.item}</span>
              </p>
              <p className="truncate text-small text-white/60">{e.shop}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="num text-small text-white">{e.amount}</p>
              <p className="text-caption text-white/50">{e.ago}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Each payment's lock, and its release or refund, newest first. */
function latestActivity(payments: ProofPayment[], decimals: number, limit = 6): Activity[] {
  const now = Date.now();
  const events: Omit<Activity, "ago">[] = [];
  for (const p of payments) {
    const base = { item: p.item, shop: p.shop, amount: formatRusd(BigInt(p.amountRusd), decimals) };
    events.push({ ...base, key: `${p.orderId}-lock`, at: p.lockedAt, what: "Payment locked", tone: "lock" });
    if (p.state === "completed" && p.closedAt) {
      events.push({ ...base, key: `${p.orderId}-done`, at: p.closedAt, what: "Released at the handover", tone: "release" });
    } else if (p.state === "expired_refunded" && p.closedAt) {
      events.push({ ...base, key: `${p.orderId}-refund`, at: p.closedAt, what: "Refunded to the buyer", tone: "refund" });
    }
  }
  return events
    .sort((a, b) => b.at - a.at)
    .slice(0, limit)
    .map((e) => ({ ...e, ago: formatAgo(now - e.at) }));
}
