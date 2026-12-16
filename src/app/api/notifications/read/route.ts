import { z } from "zod";
import { handler, readJson, requireSeller } from "@/server/api";
import { coreServices } from "@/server/services";

const Body = z.object({ ids: z.array(z.string().max(20)).max(100).optional() });

/** Marks the seller's notifications read: the ones given, or all. */
export const POST = handler(async (req) => {
  const seller = await requireSeller();
  const { ids } = await readJson(req, Body);
  const { inbox } = coreServices();
  inbox.markRead(seller.id, ids);
  return Response.json({ unread: inbox.unread(seller.id) });
});
