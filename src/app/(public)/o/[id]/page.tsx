import type { Metadata } from "next";
import Link from "next/link";
import { BuyerOrder } from "@/components/buyer/buyer-order";
import { DEMO_CODES, isDemoOrder } from "@/data/demo-codes";
import { LanguageMenu } from "@/components/ui/language-menu";
import { I18nProvider } from "@/lib/i18n/client";
import { INTL_TAG } from "@/lib/i18n/locales";
import { buyerView } from "@/lib/orders/buyer-view";
import { i18n } from "@/server/i18n";
import { orderById } from "@/server/queries";
import { pageData } from "@/server/services";

export const metadata: Metadata = { title: "Your order · Handover", robots: { index: false } };

/** PRD B4-B6: the buyer's order page. No login: the link and the code on this device are the access. */
export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db, simulated } = await pageData();
  const order = orderById(db, id.toUpperCase());
  const { locale, m } = await i18n();

  if (!order || order.state === "created") {
    return (
      <I18nProvider locale={locale} messages={m}>
        <div lang={INTL_TAG[locale]} className="mx-auto flex max-w-lg flex-col items-center gap-3 px-4 py-16 text-center">
          <LanguageMenu className="self-end" />
          <h1 className="text-h1 font-bold">{m.receipt.orderNotFoundTitle}</h1>
          <p className="text-body text-text-2">{m.receipt.orderNotFoundBody}</p>
          <Link href="/discover" className="font-medium text-accent-ink hover:underline">
            {m.receipt.browseShops}
          </Link>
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
        <BuyerOrder
          preview={simulated || isDemoOrder(order.id)}
          fallbackCode={DEMO_CODES[order.id] ?? null}
          order={buyerView(order)}
        />
      </div>
    </I18nProvider>
  );
}
