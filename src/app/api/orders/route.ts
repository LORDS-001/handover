import { z } from "zod";
import { getDb } from "@/lib/db";
import { ORDER_SOURCES } from "@/lib/orders/service";
import { buyerOrder, handler, readJson } from "@/server/api";
import { coreServices } from "@/server/services";

const Body = z.object({
  productId: z.string().min(1).max(40),
  buyerContact: z.string().trim().max(120).optional(),
  source: z.enum(ORDER_SOURCES).optional(),
});

/** B1: a guest buyer starts an order. No account, no payment yet. */
export const POST = handler(async (req) => {
  const body = await readJson(req, Body);
  const { orders } = coreServices();
  const order = orders.start({ ...body, buyerContact: body.buyerContact || undefined });
  return Response.json({ order: buyerOrder(getDb(), order.id) }, { status: 201 });
});
