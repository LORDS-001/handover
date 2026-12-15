import { z } from "zod";
import { handler, readJson, requireSeller } from "@/server/api";
import { listingService } from "@/server/services";

const Body = z.object({
  name: z.string().max(100),
  bio: z.string().max(600).default(""),
  location: z.string().max(160).default(""),
  avatarUrl: z.string().max(200).nullable(),
  phone: z.string().max(40).default(""),
});

/** Settings: the seller's shop profile. */
export const PATCH = handler(async (req) => {
  const seller = await requireSeller();
  listingService().updateProfile(seller.id, await readJson(req, Body));
  return Response.json({ ok: true });
});
