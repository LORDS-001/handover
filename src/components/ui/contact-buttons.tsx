import { Mail, MessageCircle, Phone } from "lucide-react";
import { cn } from "@/lib/cn";
import { contactKind, formatPhone, telUrl, whatsappUrl } from "@/lib/phone";

const pill =
  "inline-flex h-10 items-center justify-center gap-2 rounded-control border border-border bg-surface px-3.5 text-small font-medium text-text transition-colors hover:bg-surface-2";

/** WhatsApp + Call for a phone number (international digits). */
export function PhoneButtons({ phone, message, className }: { phone: string; message?: string; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      <a href={whatsappUrl(phone, message)} target="_blank" rel="noopener noreferrer" className={pill}>
        <MessageCircle size={16} className="text-[#25D366]" aria-hidden />
        WhatsApp
      </a>
      <a href={telUrl(phone)} className={pill} aria-label={`Call ${formatPhone(phone)}`}>
        <Phone size={16} aria-hidden />
        Call
      </a>
    </div>
  );
}

/** Buttons for whatever a buyer typed at checkout: WhatsApp/Call for a phone, Email for an address. */
export function ContactButtons({ contact, message, subject, className }: { contact: string; message?: string; subject?: string; className?: string }) {
  const c = contactKind(contact);
  if (c.kind === "phone") return <PhoneButtons phone={c.phone} message={message} className={className} />;
  if (c.kind === "email") {
    const q = new URLSearchParams({ ...(subject ? { subject } : {}), ...(message ? { body: message } : {}) }).toString().replace(/\+/g, "%20");
    return (
      <div className={cn("flex flex-wrap gap-2", className)}>
        <a href={`mailto:${c.email}${q ? `?${q}` : ""}`} className={pill}>
          <Mail size={16} aria-hidden />
          Email
        </a>
      </div>
    );
  }
  return null;
}
