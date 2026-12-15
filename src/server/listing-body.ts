import { z } from "zod";

export const ListingBody = z.object({
  title: z.string().max(200),
  description: z.string().max(2000).default(""),
  category: z.string().max(20),
  priceNaira: z.number().int(),
  stock: z.number().int(),
  status: z.enum(["draft", "active"]),
  images: z.array(z.string().max(200)).max(8),
  address: z.string().max(300).default(""),
  unlisted: z.boolean().default(false),
});
