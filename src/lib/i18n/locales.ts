/**
 * Languages the buyer side speaks. The choice lives in a cookie (set by the language menu);
 * without one, the browser's Accept-Language picks the closest match, else English.
 */
export const LOCALES = ["en", "fr", "es", "pt", "id", "sw", "pcm"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "ho_lang";

/** Each language's name in itself, for the language menu. */
export const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  fr: "Français",
  es: "Español",
  pt: "Português",
  id: "Bahasa Indonesia",
  sw: "Kiswahili",
  pcm: "Naijá (Pidgin)",
};

/** The tag for Intl date formatting and the lang attribute. */
export const INTL_TAG: Record<Locale, string> = { en: "en-GB", fr: "fr-FR", es: "es-ES", pt: "pt-BR", id: "id-ID", sw: "sw-KE", pcm: "en-NG" };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Best supported language for an Accept-Language header ("fr-CA,fr;q=0.9,en;q=0.8" -> "fr"). */
export function matchLocale(header: string | null | undefined): Locale {
  if (!header) return DEFAULT_LOCALE;
  const wanted = header
    .split(",")
    .map((part, i) => {
      const [tag, ...params] = part.trim().toLowerCase().split(";");
      const q = Number(params.find((p) => p.trim().startsWith("q="))?.split("=")[1] ?? 1);
      return { tag, q: Number.isFinite(q) ? q : 0, i };
    })
    .filter((w) => w.tag && w.q > 0)
    .sort((a, b) => b.q - a.q || a.i - b.i);
  for (const { tag } of wanted) {
    if (isLocale(tag)) return tag;
    const base = tag.split("-")[0];
    if (isLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}

/** Fills {name} placeholders: fmt("Pay {amount}", { amount: "₦5,000" }). */
export function fmt(template: string, vars: Record<string, string | number> = {}) {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => (key in vars ? String(vars[key]) : whole));
}
