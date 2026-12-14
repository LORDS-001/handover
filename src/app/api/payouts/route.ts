import { z } from "zod";
import { ApiError, handler, readJson } from "@/server/api";
import { currentSeller } from "@/server/dashboard";
import { coreServices } from "@/server/services";

const Body = z.object({ invoice: z.string().min(1, "Paste the payment request from your wallet").max(4000) });

/** PRD S7: the seller cashes out to their own Fiber wallet by pasting a payment request from it. */
export const POST = handler(async (req) => {
  const { invoice } = await readJson(req, Body);
  const seller = await currentSeller();
  if (!seller) throw new ApiError(401, "unauthorized", "Sign in as a seller first");
  const { payouts } = coreServices();
  const payout = await payouts.request(seller.id, invoice);
  return Response.json({
    payout: { id: payout.id, status: payout.status, amount: payout.amount_rusd },
    available: payouts.summary(seller.id).available.toString(),
  });
});
