import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckoutFlow } from "@/components/buyer/checkout-flow";
import { YourOrderLink } from "@/components/buyer/your-order-link";
import { LanguageMenu } from "@/components/ui/language-menu";
import { I18nProvider } from "@/lib/i18n/client";
import { fmt, INTL_TAG } from "@/lib/i18n/locales";
import { i18n } from "@/server/i18n";
import { productById } from "@/server/queries";
import { pageData } from "@/server/services";

export default async function CheckoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db, rusdDecimals, holdHours, simulated } = await pageData();
  const data = productById(db, id);
  if (!data || data.product.status !== "active") notFound();
  const p = data.product;
  const { locale, m } = await i18n();

  if (p.stock < 1) {
    return (
      <I18nProvider locale={locale} messages={m}>
        <div lang={INTL_TAG[locale]} className="mx-auto flex max-w-lg flex-col items-center gap-3 px-4 py-20 text-center">
          <LanguageMenu className="self-end" />
          {/* The buyer whose own order took the last one needs the way back to it, not a dead end. */}
          <YourOrderLink productId={p.id} className="mb-4 w-full text-left" />
          <h1 className="text-h1 font-bold">{m.product.soldOutTitle}</h1>
          <p className="text-body text-text-2">{fmt(m.product.soldOutBody, { seller: p.seller.name })}</p>
          <Link href={`/s/${p.seller.slug}`} className="font-medium text-accent-ink hover:underline">{m.product.visitTheShop}</Link>
        </div>
      </I18nProvider>
    );
  }

  return (
    <I18nProvider locale={locale} messages={m}>
      <div lang={INTL_TAG[locale]} className="px-4 py-6 sm:py-10">
        <div className="mx-auto mb-3 flex w-full max-w-lg justify-end">
          <LanguageMenu />
        </div>
        <CheckoutFlow
          rusdDecimals={rusdDecimals}
          holdHours={holdHours}
          simulated={simulated}
          product={{
            id: p.id,
            title: p.title,
            category: p.category,
            imageUrl: p.imageUrl,
            priceNaira: p.priceNaira,
            priceRusd: p.priceRusd,
            seller: { name: p.seller.name, slug: p.seller.slug },
            address: p.address,
          }}
        />
      </div>
    </I18nProvider>
  );
}
