import { z } from "zod";
import { shortWalletId } from "@/lib/payouts";
import { handler, readJson } from "@/server/api";
import { payoutSeller, sendCodeEmail } from "@/server/payouts";
import { coreServices } from "@/server/services";

const Body = z.object({ walletId: z.string().trim().min(1, "Enter your Fiber wallet ID").max(80) });

/**
 * Step 1 of adding or changing the cash-out wallet: we email a code to the seller's
 * sign-in address. Someone holding only the seller's session can't finish without it.
 */
export const POST = handler(async (req) => {
  const { walletId: input } = await readJson(req, Body);
  const seller = await payoutSeller();
  const { walletId, code, reachable, changing } = await coreServices().payouts.startWalletChange(seller.id, input);
  await sendCodeEmail(seller.email, {
    subject: `Your Handover code: ${code}`,
    title: `Your code: ${code}`,
    lines: [
      `Enter this code in Handover to ${changing ? "change your cash-out wallet to" : "add your cash-out wallet"} ${shortWalletId(walletId)}.`,
      "It works for 15 minutes.",
      "If you didn't ask for this, don't share the code with anyone. Your wallet stays as it is without it.",
    ],
  });
  return Response.json({ pending: walletId, reachable });
});
