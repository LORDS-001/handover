import { z } from "zod";
import { ApiError, handler, readJson } from "@/server/api";
import { authService, sessionEmail } from "@/server/auth";

const Body = z.object({
  shopName: z.string().max(60),
  slug: z.string().max(40),
  category: z.string().max(20),
  location: z.string().max(80).optional(),
  ownerName: z.string().max(80).optional(),
  phone: z.string().max(40).optional(),
});

/** Onboarding: the signed-in email opens its shop. */
export const POST = handler(async (req) => {
  const email = await sessionEmail();
  if (!email) throw new ApiError(401, "unauthorized", "Sign in first");
  const body = await readJson(req, Body);
  const seller = authService().createShop({ ...body, slug: body.slug.toLowerCase(), email });
  return Response.json({ shop: { slug: seller.shop_slug, name: seller.display_name } }, { status: 201 });
});
