import { z } from "zod";
import { shortWalletId } from "@/lib/payouts";
import { formatDateTime } from "@/lib/time";
import { handler, readJson } from "@/server/api";
import { payoutSeller, sendNotice } from "@/server/payouts";
import { coreServices } from "@/server/services";

const Body = z.object({ code: z.string().trim().min(1, "Enter the code from your email").max(20) });

/** Step 2: the emailed code makes the new wallet the one cash-outs go to. */
export const POST = handler(async (req) => {
  const { code } = await readJson(req, Body);
  const seller = await payoutSeller();
  const { payouts } = coreServices();
  const { walletId, activeAt, previous } = payouts.confirmWallet(seller.id, code);
  sendNotice(seller.email, {
    subject: previous ? "Your cash-out wallet was changed" : "Your cash-out wallet was added",
    title: previous ? "Cash-out wallet changed" : "Cash-out wallet added",
    lines: [
      previous
        ? `Your Handover money will now go to ${shortWalletId(walletId)} instead of ${shortWalletId(previous)}.`
        : `Your Handover money will go to ${shortWalletId(walletId)}.`,
      ...(previous ? [`For your safety, cash-outs to it start ${formatDateTime(activeAt)} (Lagos time).`] : []),
      "If this wasn't you, sign in and change it back. Nobody can change it without a code sent to this email.",
    ],
  });
  return Response.json({ walletId, activeAt, onHold: payouts.destination(seller.id).onHold });
});
