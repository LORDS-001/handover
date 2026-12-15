import "server-only";
import { getConfig } from "@/lib/config";
import { isDemoSeller } from "@/lib/demo";
import { emailConfigured, sendUpdateEmail } from "@/lib/email";
import { ApiError } from "./api";
import { authService, sessionEmail } from "./auth";

/** The signed-in seller and the address they signed in with: where cash-out codes and notices go. */
export async function payoutSeller() {
  const email = await sessionEmail();
  const seller = email ? authService().sellerByEmail(email) : null;
  if (!email || !seller) throw new ApiError(401, "unauthorized", "Sign in as a seller first");
  if (isDemoSeller(seller.id)) throw new ApiError(403, "demo_shop", "Cash-out is turned off in the demo shop. Create your own shop to get paid.");
  return { ...seller, email };
}

type Message = Parameters<typeof sendUpdateEmail>[1];

function walletUrl() {
  return `${(getConfig().APP_URL ?? "http://localhost:3000").replace(/\/$/, "")}/dashboard/wallet`;
}

/** A code email must arrive, or the seller can't go on: send it now and fail loudly. */
export async function sendCodeEmail(to: string, message: Omit<Message, "to" | "button">) {
  const config = getConfig();
  const full = { ...message, to, button: { label: "Open your wallet", url: walletUrl() } };
  if (!emailConfigured(config)) {
    if (process.env.NODE_ENV === "production") {
      throw new ApiError(503, "email_unavailable", "We can't send email right now, so wallet changes are paused. Try again later.");
    }
    console.info(`[email] (not sent, SMTP not set) to ${to}: ${message.subject} | ${message.title}`);
    return;
  }
  try {
    await sendUpdateEmail(config, full);
  } catch (error) {
    console.error("[email] payout code failed", String(error));
    throw new ApiError(502, "email_failed", "We couldn't send the email. Try again in a moment.");
  }
}

/** Notices (wallet changed, money sent) go out in the background. */
export function sendNotice(to: string, message: Omit<Message, "to" | "button">) {
  const config = getConfig();
  if (!emailConfigured(config)) return;
  sendUpdateEmail(config, { ...message, to, button: { label: "Open your wallet", url: walletUrl() } }).catch((error) =>
    console.error("[email] payout notice failed", String(error)),
  );
}
