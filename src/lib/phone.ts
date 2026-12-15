/**
 * Phone numbers for WhatsApp and calls. Stored as international digits ("2348031234567").
 * Nigerian local numbers ("0803 123 4567") get the 234 country code.
 */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** International digits, or null if it doesn't look like a phone number. */
export function normalisePhone(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || /[a-z@]/i.test(trimmed)) return null;
  let digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("00")) digits = digits.slice(2);
  else if (!trimmed.startsWith("+") && digits.length === 11 && digits.startsWith("0")) digits = `234${digits.slice(1)}`;
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

/** "+234 803 123 4567" for Nigerian numbers, "+<digits>" otherwise. */
export function formatPhone(intl: string): string {
  const m = /^234(\d{3})(\d{3})(\d{4})$/.exec(intl);
  return m ? `+234 ${m[1]} ${m[2]} ${m[3]}` : `+${intl}`;
}

export function whatsappUrl(intl: string, text?: string): string {
  return `https://wa.me/${intl}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function telUrl(intl: string): string {
  return `tel:+${intl}`;
}

/** What a buyer typed at checkout: a phone number, an email, or something else. */
export function contactKind(contact: string): { kind: "phone"; phone: string } | { kind: "email"; email: string } | { kind: "other" } {
  const value = contact.trim();
  if (EMAIL.test(value)) return { kind: "email", email: value };
  const phone = normalisePhone(value);
  return phone ? { kind: "phone", phone } : { kind: "other" };
}
