import { connection } from "next/server";
import { handler, requireSeller } from "@/server/api";
import { coreServices } from "@/server/services";

/** The signed-in seller's notification centre: latest notifications and the unread count. */
export const GET = handler(async () => {
  await connection();
  const seller = await requireSeller();
  const { inbox } = coreServices();
  return Response.json({ items: inbox.list(seller.id), unread: inbox.unread(seller.id) }, { headers: { "cache-control": "no-store" } });
});
