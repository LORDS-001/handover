import type { Config } from "../config";
import type { DB } from "../db";
import { emailConfigured, sendUpdateEmail } from "../email";
import { formatNaira } from "../money";
import { RateLimiter } from "../rate-limit";
import { formatDateTime } from "../time";
import type { OrderNotifier } from "./service";
import type { ClosedBy, OrderState } from "./state";

export interface NoticeOrder {
  id: string;
  item: string;
  amountNaira: number;
  expiresAt: number | null;
  sellerName: string;
  sellerEmail: string;
  /** What the buyer typed at checkout: a phone number or an email. Only emails get updates. */
  buyerContact: string | null;
  /** Paid from Handover's demo wallet: test money that counts toward the record but can't be cashed out. */
  testMoney?: boolean;
  /** Where the seller hands the item over, if the listing has one. */
  address?: string | null;
}

export interface Notice {
  to: string;
  subject: string;
  title: string;
  lines: string[];
  button: { label: string; url: string };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Buyer addresses are typed in at checkout and never verified, so cap what one address can receive. */
export const BUYER_EMAILS_PER_DAY = 10;

/** The emails for one state change. Plain words, no payment-network terms (design.md). */
export function orderNotices(order: NoticeOrder, to: OrderState, by: ClosedBy | null, appUrl: string): Notice[] {
  const amount = formatNaira(order.amountNaira);
  const sellerUrl = `${appUrl}/dashboard/orders/${order.id}`;
  const buyerUrl = `${appUrl}/o/${order.id}`;
  const buyer = order.buyerContact && EMAIL.test(order.buyerContact.trim()) ? order.buyerContact.trim() : null;
  const notices: Notice[] = [];

  if (to === "locked") {
    const until = order.expiresAt ? formatDateTime(order.expiresAt) : null;
    notices.push({
      to: order.sellerEmail,
      subject: `Payment locked: ${order.item}`,
      title: `${amount} is locked for ${order.item}`,
      lines: [
        "The buyer has paid. The money is locked: you can see it, but you get it only when the item is handed over.",
        "Meeting in person? Scan the buyer's code when you meet. Sending it by rider? The buyer releases the money when it arrives.",
        until ? `If it isn't handed over by ${until}, the money goes back to the buyer.` : "If it isn't handed over in time, the money goes back to the buyer.",
        ...(order.buyerContact ? [`Buyer's contact: ${order.buyerContact.trim()}`] : []),
      ],
      button: { label: "Open the order", url: sellerUrl },
    });
    if (buyer) {
      notices.push({
        to: buyer,
        subject: `Your money is locked: ${order.item}`,
        title: "Your money is locked",
        lines: [
          `${amount} for ${order.item} is locked. ${order.sellerName} can't take it until you show your code at the handover.`,
          ...(order.address ? [`Handover address: ${order.address}`] : []),
          "Show your code only after you've checked the item. It's on the order page, on the phone you paid with.",
          until ? `If the handover doesn't happen by ${until}, your money comes back to you.` : "If the handover doesn't happen in time, your money comes back to you.",
        ],
        button: { label: "Open your order", url: buyerUrl },
      });
    }
  } else if (to === "completed") {
    notices.push({
      to: order.sellerEmail,
      subject: order.testMoney ? `Sale complete (test money): ${order.item}` : `You've been paid for ${order.item}`,
      title: `${amount} released to you`,
      lines: [
        by === "buyer" ? `The buyer confirmed they received ${order.item}.` : `You scanned the buyer's code for ${order.item}.`,
        order.testMoney
          ? "The buyer paid with Handover's demo wallet, so this is test money: it counts toward your track record but can't be cashed out."
          : "The money is now in your wallet.",
      ],
      button: { label: "See your wallet", url: `${appUrl}/dashboard/wallet` },
    });
    if (buyer) {
      notices.push({
        to: buyer,
        subject: `Handover complete: ${order.item}`,
        title: "Handover complete",
        lines: [`${amount} was released to ${order.sellerName} for ${order.item}. Enjoy it.`],
        button: { label: "See your order", url: buyerUrl },
      });
    }
  } else if (to === "expired_refunded") {
    const why =
      by === "seller" ? `${order.sellerName} couldn't complete this order and refunded it.` : "The handover didn't happen before the hold ended.";
    notices.push({
      to: order.sellerEmail,
      subject: `Order refunded: ${order.item}`,
      title: "Order refunded",
      lines: [
        by === "seller" ? `You refunded the order for ${order.item}.` : `The hold on ${order.item} ended before the handover.`,
        `${amount} went back to the buyer. The item is back in stock.`,
      ],
      button: { label: "Open the order", url: sellerUrl },
    });
    if (buyer) {
      notices.push({
        to: buyer,
        subject: `Your money is back: ${order.item}`,
        title: "Your money is back",
        lines: [why, `${amount} went back to your wallet. ${order.sellerName} never received it.`],
        button: { label: "See your order", url: buyerUrl },
      });
    }
  }
  return notices;
}

/** Loads the order and sends its emails in the background. Never throws into the order flow. */
export function createOrderNotifier(config: Config, db: DB, send = sendUpdateEmail): OrderNotifier {
  const appUrl = (config.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const limits = new RateLimiter(db);
  return ({ orderId, to, by }) => {
    if (to !== "locked" && to !== "completed" && to !== "expired_refunded") return;
    const row = db
      .prepare(
        `SELECT o.id, o.amount_naira, o.expires_at, o.buyer_contact, p.title, p.handover_address, s.display_name, s.email,
                EXISTS (SELECT 1 FROM events e WHERE e.order_id = o.id AND e.type = 'demo_wallet_paid') AS test_money
         FROM orders o JOIN products p ON p.id = o.product_id JOIN sellers s ON s.id = o.seller_id
         WHERE o.id = ? AND o.id NOT IN (SELECT order_id FROM events WHERE type = 'seeded_demo_data')`,
      )
      .get(orderId) as
      | {
          id: string;
          amount_naira: number;
          expires_at: number | null;
          buyer_contact: string | null;
          title: string;
          handover_address: string | null;
          display_name: string;
          email: string;
          test_money: number;
        }
      | undefined;
    if (!row) return;
    const all = orderNotices(
      {
        id: row.id,
        item: row.title,
        amountNaira: row.amount_naira,
        expiresAt: row.expires_at,
        sellerName: row.display_name,
        sellerEmail: row.email,
        buyerContact: row.buyer_contact,
        testMoney: row.test_money === 1,
        address: row.handover_address,
      },
      to,
      by,
      appUrl,
    );
    // The seller's own address was verified at sign-in; a buyer's could be anyone's.
    const notices = all.filter(
      (n) => n.to === row.email || limits.take("buyer-email", n.to.toLowerCase(), BUYER_EMAILS_PER_DAY, 86_400_000),
    );
    if (!emailConfigured(config)) {
      if (process.env.NODE_ENV !== "production") {
        for (const n of notices) console.info(`[email] (not sent, SMTP not set) to ${n.to}: ${n.subject}`);
      }
      return;
    }
    for (const n of notices) {
      send(config, n).catch((error) => console.error(`[email] ${orderId} ${to} to ${n.to} failed`, String(error)));
    }
  };
}
