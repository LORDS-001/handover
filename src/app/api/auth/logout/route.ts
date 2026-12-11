import { cookies } from "next/headers";
import { handler } from "@/server/api";
import { authService, SESSION_COOKIE } from "@/server/auth";

export const POST = handler(async () => {
  const jar = await cookies();
  authService().endSession(jar.get(SESSION_COOKIE)?.value);
  jar.delete(SESSION_COOKIE);
  return Response.json({ ok: true });
});
