import "server-only";
import { cookies, headers } from "next/headers";
import { isLocale, LOCALE_COOKIE, matchLocale, type Locale } from "@/lib/i18n/locales";
import { MESSAGES, type Messages } from "@/lib/i18n/messages";

/**
 * The visitor's language: their choice in the language menu, else their browser's.
 * Reads the request, so call it only in pages that already render per request (inside Suspense).
 */
export async function i18n(): Promise<{ locale: Locale; m: Messages }> {
  const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = isLocale(chosen) ? chosen : matchLocale((await headers()).get("accept-language"));
  return { locale, m: MESSAGES[locale] };
}
