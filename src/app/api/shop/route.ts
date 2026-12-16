import { z } from "zod";
import { isDemoSeller } from "@/lib/demo";
import { ApiError, handler, readJson, requireSeller } from "@/server/api";
import { listingService } from "@/server/services";

const Body = z.object({
  name: z.string().max(100),
  bio: z.string().max(600).default(""),
  location: z.string().max(160).default(""),
  avatarUrl: z.string().max(200).nullable(),
  coverUrl: z.string().max(200).nullable().optional(),
  phone: z.string().max(40).default(""),
});

/** Settings: the seller's shop profile. */
export const PATCH = handler(async (req) => {
  const seller = await requireSeller();
  if (isDemoSeller(seller.id)) throw new ApiError(403, "demo_shop", "The demo shop's profile can't be changed. Create your own shop to set yours up.");
  listingService().updateProfile(seller.id, await readJson(req, Body));
  return Response.json({ ok: true });
});
