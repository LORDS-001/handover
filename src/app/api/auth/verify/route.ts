import { cookies } from "next/headers";
import { z } from "zod";
import { handler, readJson } from "@/server/api";
import { authService, sessionCookie } from "@/server/auth";

const Body = z.object({ token: z.string().min(20).max(200) });

/**
 * Spends the emailed token and sets the session cookie. A POST from the confirm page,
 * not the GET from the email itself, so link scanners that open URLs can't burn it.
 */
export const POST = handler(async (req) => {
  const { token } = await readJson(req, Body);
  const { sessionId, hasShop } = authService().consumeLink(token);
  (await cookies()).set(sessionCookie(sessionId));
  return Response.json({ next: hasShop ? "/dashboard" : "/onboarding" });
});
