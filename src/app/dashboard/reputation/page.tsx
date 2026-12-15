import { BadgeCheck, ExternalLink, Flag, MapPin, Repeat, ShieldCheck, Star, Timer, Wallet } from "lucide-react";
import Link from "next/link";
import { NoShop } from "@/components/dashboard/no-shop";
import { PageHeader } from "@/components/dashboard/page-header";
import { TrackRecord, formatVolume } from "@/components/storefront/track-record";
import { Avatar } from "@/components/ui/avatar";
import { Card, CardHeader } from "@/components/ui/cards";
import { formatSpan } from "@/lib/time";
import { sellerProfileById, trackRecord } from "@/server/queries";
import { sellerContext } from "@/server/seller";

export const metadata = { title: "Reputation" };

export default async function ReputationPage() {
  const { db, seller } = await sellerContext();
  if (!seller) return <NoShop />;
  const profile = sellerProfileById(db, seller.id)!;
  const r = trackRecord(db, seller.id);

  const explain = [
    {
      Icon: ShieldCheck,
      title: `${r.completedOrders.toLocaleString("en-NG")} completed ${r.completedOrders === 1 ? "order" : "orders"}`,
      body: "Every one is a buyer who checked the item and released the money themselves. It can't be faked with reviews.",
    },
    {
      Icon: Repeat,
      title: `${r.repeatBuyers.toLocaleString("en-NG")} repeat buyers`,
      body: "People who came back and bought again. The strongest signal for new buyers.",
    },
    {
      Icon: Timer,
      title: r.completionRate === null ? "Handover rate: not enough orders yet" : `${Math.round(r.completionRate * 100)}% handed over`,
      body: "Paid orders that ended in a handover rather than a refund. Meeting buyers on time keeps this high.",
    },
    {
      Icon: Wallet,
      title: `${formatVolume(r.volumeNaira)} sold safely`,
      body: r.medianHandoverHours !== null ? `Typical time from payment to handover: ${formatSpan(r.medianHandoverHours * 3_600_000)}.` : "Total value of completed orders.",
    },
    {
      Icon: Star,
      title: r.ratingAverage === null ? "No ratings yet" : `${r.ratingAverage.toFixed(1)} stars from ${r.ratingCount} ${r.ratingCount === 1 ? "buyer" : "buyers"}`,
      body: "After a handover the buyer can rate you with one tap. Only buyers who paid and released the money can rate, so every rating is real.",
    },
    {
      Icon: Flag,
      title: r.openReports === 0 ? "No open buyer reports" : `${r.openReports} open buyer ${r.openReports === 1 ? "report" : "reports"}`,
      body: "A buyer can report a problem while their money is locked. It stops counting once they release the money or you refund them. Only reports left open when the hold runs out stay on your record.",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Reputation" description="Built from real handovers, shown on your shop and every product." />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader title="Your track record" />
            <TrackRecord record={r} />
          </Card>
          <Card>
            <CardHeader title="What each number means" />
            <ul className="flex flex-col gap-5">
              {explain.map(({ Icon, title, body }) => (
                <li key={title} className="flex gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink">
                    <Icon size={17} strokeWidth={1.75} aria-hidden />
                  </span>
                  <span>
                    <span className="block text-body font-medium">{title}</span>
                    <span className="block text-small text-text-2">{body}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="How buyers see you" subtitle="On every product page." />
            <div className="flex flex-col gap-4 rounded-card border border-border p-4">
              <div className="flex items-center gap-3">
                <Avatar name={profile.name} src={profile.avatarUrl} />
                <span className="min-w-0">
                  <span className="flex items-center gap-1 text-body font-bold">
                    <span className="truncate">{profile.name}</span>
                    {profile.verified && <BadgeCheck size={16} className="shrink-0 text-accent-ink" aria-label="Verified seller" />}
                  </span>
                  {profile.location && (
                    <span className="flex items-center gap-1 text-caption text-text-2">
                      <MapPin size={12} aria-hidden />
                      {profile.location}
                    </span>
                  )}
                </span>
              </div>
              <TrackRecord record={r} dense />
            </div>
            <Link href={`/s/${profile.slug}`} className="mt-4 inline-flex items-center gap-1.5 text-small font-medium text-accent-ink hover:underline">
              View your shop page
              <ExternalLink size={14} aria-hidden />
            </Link>
          </Card>

          <Card>
            <CardHeader title="Verified badge" />
            {profile.verified ? (
              <p className="flex items-start gap-2 text-small text-text-2">
                <BadgeCheck size={18} className="shrink-0 text-accent-ink" aria-hidden />
                You&apos;re verified. The blue tick shows next to your name everywhere.
              </p>
            ) : (
              <p className="text-small text-text-2">
                Verified after 10 completed orders with a handover rate of 90% or more. You&apos;re at{" "}
                <span className="num font-medium text-text">{r.completedOrders}</span>.
              </p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
