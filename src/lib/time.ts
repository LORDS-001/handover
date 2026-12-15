/** Display times in Lagos (UTC+1), the launch market. Safe on server and client. */
const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", ...opts });

const DATE_TIME = fmt({ day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
const DATE = fmt({ day: "numeric", month: "short", year: "numeric" });

export const formatDateTime = (ms: number) => DATE_TIME.format(ms);

const localized = new Map<string, Intl.DateTimeFormat>();
/** formatDateTime in another language: pass an Intl tag (INTL_TAG in lib/i18n/locales). Still Lagos time. */
export function formatDateTimeIn(tag: string, ms: number) {
  let f = localized.get(tag);
  if (!f) {
    f = new Intl.DateTimeFormat(tag, { timeZone: "Africa/Lagos", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    localized.set(tag, f);
  }
  return f.format(ms);
}
export const formatDate = (ms: number) => DATE.format(ms);

/** Like formatSpan, but says "under a minute" instead of "0m". */
export const formatElapsed = (ms: number) => (ms < 60_000 ? "under a minute" : formatSpan(ms));

/** How long ago, in one unit: "just now", "5 min ago", "3 h ago", "2 days ago". */
export function formatAgo(ms: number) {
  const m = Math.floor(Math.max(0, ms) / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? "1 day ago" : `${d} days ago`;
}

/** A hold length in words: "3 days", "1 day", "12 hours". */
export function formatHoldLength(hours: number) {
  if (hours >= 24 && hours % 24 === 0) return hours === 24 ? "1 day" : `${hours / 24} days`;
  return hours === 1 ? "1 hour" : `${hours} hours`;
}

/** "3h 20m", "2d 4h", "45m" — for elapsed or remaining spans. */
export function formatSpan(ms: number) {
  const m = Math.max(0, Math.round(ms / 60_000));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 48) return m % 60 ? `${h}h ${m % 60}m` : `${h}h`;
  const d = Math.floor(h / 24);
  return h % 24 ? `${d}d ${h % 24}h` : `${d}d`;
}
