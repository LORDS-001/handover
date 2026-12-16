import Link from "next/link";
import { getConfig } from "@/lib/config";
import { ASSET, formatRusd } from "@/lib/money";
import { database } from "@/server/services";

/**
 * Real counts from this server's orders, for the landing page. Seeded demo
 * orders are left out, and nothing shows in preview mode or before the first
 * real payment, so every number here is a payment that actually locked on Fiber.
 */
export async function LiveStats() {
  const config = getConfig();
  if (config.ESCROW_MODE !== "fiber") return null;
  const db = await database();
  const row = db
    .prepare(
      `SELECT
         COUNT(*) AS locked,
         COALESCE(SUM(CASE WHEN state = 'completed' THEN 1 END), 0) AS released,
         COALESCE(SUM(CASE WHEN state = 'expired_refunded' THEN 1 END), 0) AS refunded,
         COALESCE(SUM(CAST(amount_rusd AS INTEGER)), 0) AS volume
       FROM orders
       WHERE locked_at IS NOT NULL
         AND id NOT IN (SELECT order_id FROM events WHERE type = 'seeded_demo_data')`,
    )
    .get() as { locked: number; released: number; refunded: number; volume: number | bigint };
  if (row.locked === 0) return null;

  const stats = [
    { value: row.locked.toLocaleString("en-US"), label: "Payments locked" },
    { value: row.released.toLocaleString("en-US"), label: "Released at handover" },
    { value: row.refunded.toLocaleString("en-US"), label: "Refunded to buyers" },
    { value: formatRusd(BigInt(row.volume), config.RUSD_DECIMALS, 0).replace(` ${ASSET}`, ""), label: `${ASSET} moved through locks` },
  ];
  return (
    <div className="mt-6 rounded-[24px] border border-white/10 p-7">
      <p className="flex items-center gap-2.5 text-caption font-medium uppercase tracking-[0.18em] text-white/60">
        <span className="size-2 rounded-full bg-[#3CC68A]" aria-hidden />
        Live on this server · Fiber testnet
      </p>
      <dl className="mt-5 grid grid-cols-2 gap-6 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col-reverse gap-1">
            <dt className="text-small text-white/65">{s.label}</dt>
            <dd className="num font-display text-[clamp(30px,calc(var(--vw)*3.6),44px)] leading-none tracking-[-0.03em]">{s.value}</dd>
          </div>
        ))}
      </dl>
      <Link href="/proof" className="mt-5 inline-flex text-small font-medium text-[#3CC68A] hover:underline">
        See every payment and its ID →
      </Link>
    </div>
  );
}
