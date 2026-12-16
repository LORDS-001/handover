import { z } from "zod";
import { getConfig } from "@/lib/config";
import { formatRusd } from "@/lib/money";
import { shortWalletId } from "@/lib/payouts";
import { handler, readJson } from "@/server/api";
import { payoutSeller, sendNotice } from "@/server/payouts";
import { coreServices } from "@/server/services";

/** Base units of the payment asset, as a string of digits (amounts can exceed 2^53). */
const Body = z.object({ amount: z.string().regex(/^\d{1,30}$/, "Enter an amount to cash out") });

/** PRD S7: the seller cashes out to the Fiber wallet they confirmed by email. Nowhere else. */
export const POST = handler(async (req) => {
  const { amount } = await readJson(req, Body);
  const seller = await payoutSeller();
  const { payouts, inbox, push } = coreServices();
  const payout = await payouts.request(seller.id, BigInt(amount));
  const sent = `${formatRusd(payout.amount_rusd, getConfig().RUSD_DECIMALS)} ${payout.status === "sent" ? "sent" : "on its way"} to your wallet`;
  const n = inbox.add(seller.id, { kind: "cashed_out", orderId: null, title: sent, body: `Cash-out reference ${payout.id}.`, url: "/dashboard/wallet" });
  void push.notify(`seller:${seller.id}`, { title: n.title, body: n.body, url: n.url, tag: payout.id });
  sendNotice(seller.email, {
    subject: "You cashed out from Handover",
    title: `${formatRusd(payout.amount_rusd, getConfig().RUSD_DECIMALS)} ${payout.status === "sent" ? "sent" : "on its way"} to your wallet`,
    lines: [
      `We sent it to your Fiber wallet ${shortWalletId(payout.destination ?? "")}. Reference ${payout.id}.`,
      "If this wasn't you, sign in and check your wallet page.",
    ],
  });
  return Response.json({
    payout: { id: payout.id, status: payout.status, amount: payout.amount_rusd },
    available: payouts.summary(seller.id).available.toString(),
  });
});
