import { CheckCircle2, Lock, Package, RotateCcw, Search, ShieldCheck, ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, StatCard } from "@/components/ui/cards";
import { CountBadge, DeltaChip, SourceChip, StatusChip } from "@/components/ui/chips";
import { Input } from "@/components/ui/input";
import { ProductCard } from "@/components/ui/product-card";
import { ORDER_STATES } from "@/lib/orders/state";

export const metadata: Metadata = { title: "Design system" };

const SWATCHES = [
  "bg", "surface", "surface-2", "sidebar", "border", "text", "text-2", "text-3", "accent", "accent-soft",
  "secondary", "success", "success-soft", "danger", "danger-soft", "warning", "warning-soft", "ink", "tooltip",
];

/**
 * Living reference for design.md: flip the theme toggle to check every component in both themes.
 * Development only; production builds serve a 404 here.
 */
export default function DesignPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-h1 font-bold">Design system</h1>
          <p className="text-body text-text-2">Tokens and components from design.md v0.2.</p>
        </div>
        <ThemeToggle />
      </header>

      <Card>
        <CardHeader title="Colour tokens" subtitle="Values switch with the theme" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {SWATCHES.map((name) => (
            <div key={name} className="flex flex-col gap-2">
              <span className="h-14 rounded-stat border border-border" style={{ background: `var(--${name})` }} />
              <code className="text-caption text-text-2">--{name}</code>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader title="Typography" subtitle="Numbers use tabular figures" />
        <div className="flex flex-col gap-3">
          <Amount naira={248500} rusdUnits="15531250000" rusdDecimals={8} size="display" />
          <p className="text-h1 font-bold">Good morning, Tola</p>
          <p className="text-h2 font-bold">Last orders</p>
          <p className="text-body">Body: your money is locked until you show your code.</p>
          <p className="text-small text-text-2">Small: helper text and table cells.</p>
          <p className="text-caption text-text-3">CAPTION · LABELS · AXIS</p>
          <code className="num text-h2 tracking-[0.08em]">7K2P-9QXM-4D1A</code>
        </div>
      </Card>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Package} label="Active listings" value="24" delta={12.5} />
        <StatCard icon={CheckCircle2} label="Completed orders" value="138" delta={8.1} />
        <StatCard icon={RotateCcw} label="Refunded orders" value="3" delta={-2.4} />
        <StatCard icon={ShoppingBag} label="Top product sales" value="₦1.2m" delta={4.0} />
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Buttons" />
          <div className="flex flex-wrap gap-3">
            <Button icon={<Lock size={18} strokeWidth={2} aria-hidden />}>Pay with protection</Button>
            <Button variant="ink" icon={<ShieldCheck size={18} strokeWidth={2} aria-hidden />}>Confirm handover</Button>
            <Button variant="secondary">Copy code</Button>
            <Button variant="ghost">Cancel</Button>
            <Button loading>Paying</Button>
            <Button disabled>Disabled</Button>
          </div>
        </Card>

        <Card>
          <CardHeader title="Inputs" />
          <div className="flex flex-col gap-4">
            <Input placeholder="Search orders" icon={<Search size={18} strokeWidth={1.75} aria-hidden />} aria-label="Search orders" />
            <Input label="Price (₦)" inputMode="numeric" defaultValue="25000" hint="Buyers also see the stablecoin value." />
            <Input label="Code" defaultValue="7K2P-9QXM" error="That code doesn't match this order." />
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Chips" subtitle="Status is never colour alone" />
        <div className="flex flex-wrap items-center gap-2">
          {ORDER_STATES.map((s) => (
            <StatusChip key={s} state={s} />
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <DeltaChip value={12.5} />
          <DeltaChip value={-3.2} />
          <SourceChip source="whatsapp" />
          <SourceChip source="instagram" />
          <SourceChip source="x" />
          <SourceChip source="direct" />
          <CountBadge count={3} />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-1 rounded-full bg-surface-2 p-1 w-fit" role="group" aria-label="Range">
          {["1d", "7d", "30d", "16m", "Max"].map((r, i) => (
            <span
              key={r}
              className={i === 2 ? "rounded-full bg-ink px-3 py-1.5 text-caption font-medium text-on-ink" : "rounded-full px-3 py-1.5 text-caption font-medium text-text-2"}
            >
              {r}
            </span>
          ))}
        </div>
      </Card>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { title: "Vintage Levi's denim jacket", price: 25000, seller: "Tola Thrift", n: 42, v: true },
          { title: "iPhone 13, 128GB, UK used", price: 385000, seller: "Lekki Gadgets", n: 117, v: true },
          { title: "Jollof party pack (serves 10)", price: 45000, seller: "Mama Ada Kitchen", n: 8, v: false },
          { title: "Adire two-piece set", price: 32000, seller: "Kemi Adire", n: 23, v: true },
        ].map((p) => (
          <ProductCard
            key={p.title}
            rusdDecimals={8}
            product={{
              id: "design",
              title: p.title,
              priceNaira: p.price,
              priceRusd: String(Math.round((p.price / 1600) * 1e8)),
              stock: 3,
              category: "fashion",
              imageUrl: null,
              seller: { name: p.seller, slug: "design", verified: p.v, completedOrders: p.n },
            }}
          />
        ))}
      </section>

      <Card className="flex flex-col items-center gap-4 text-center">
        <span className="grid size-16 animate-padlock place-items-center rounded-full bg-accent-soft text-accent-ink">
          <Lock size={28} strokeWidth={1.75} aria-hidden />
        </span>
        <StatusChip state="locked" />
        <div className="rounded-image bg-white p-4" role="img" aria-label="QR tile (always white)">
          <div className="size-40 rounded-[8px] bg-[repeating-conic-gradient(#0E1220_0_25%,#fff_0_50%)] bg-[length:16px_16px]" />
        </div>
        <p className="text-small text-text-2">Show this code only after you have checked the item.</p>
      </Card>
    </main>
  );
}
