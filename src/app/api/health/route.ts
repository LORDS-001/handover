import { connection } from "next/server";
import { getConfig } from "@/lib/config";
import { handler } from "@/server/api";
import { coreServices } from "@/server/services";

/**
 * Can this deployment take payments right now? Checkout uses it to show the hosted
 * wallet's real balance, and operators can open it to see why payments fail.
 */
export const GET = handler(async () => {
  await connection();
  const { escrow } = coreServices();
  const wallet = escrow.demoWallet ? await escrow.demoWallet() : null;
  return Response.json(
    {
      payments: getConfig().ESCROW_MODE,
      demoWallet: wallet && {
        ready: wallet.ready,
        spendable: wallet.spendable.toString(),
        reason: wallet.reason ?? null,
      },
    },
    { headers: { "cache-control": "no-store" } },
  );
});
