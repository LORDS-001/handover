import { fmt } from "./locales";
import type { Messages } from "./messages/en";

/** A hold length in words, in the page's language: "3 days", "1 day", "12 hours". */
export function holdLength(m: Messages, hours: number) {
  if (hours >= 24 && hours % 24 === 0) return hours === 24 ? m.common.oneDay : fmt(m.common.days, { n: hours / 24 });
  return hours === 1 ? m.common.oneHour : fmt(m.common.hours, { n: hours });
}
