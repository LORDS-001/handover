import { z } from "zod";
import { getConfig } from "@/lib/config";
import { emailConfigured, sendSignInEmail } from "@/lib/email";
import { ApiError, handler, readJson } from "@/server/api";
import { appUrl, authService, clientKey } from "@/server/auth";

const Body = z.object({ email: z.string().max(254), name: z.string().max(80).optional() });

/**
 * S1: email a one-time sign-in link. The same answer whether or not the email has
 * a shop, so the form can't be used to find out who sells here.
 */
export const POST = handler(async (req) => {
  const { email, name } = await readJson(req, Body);
  const config = getConfig();
  const base = appUrl(req);
  const { token, email: to } = authService().requestLink({ email, name, client: clientKey(req) });
  const link = `${base}/auth/verify?token=${encodeURIComponent(token)}`;

  if (emailConfigured(config)) {
    try {
      await sendSignInEmail(config, to, link);
    } catch (error) {
      console.error("[auth] sending the sign-in email failed", error);
      throw new ApiError(502, "email_failed", "We couldn't send the email just now. Try again in a minute.");
    }
    return Response.json({ sent: true });
  }

  // No email service yet. In development, hand the link back so sign-in still works locally.
  if (process.env.NODE_ENV !== "production") {
    console.log(`[auth] email not configured; sign-in link for ${to}: ${link}`);
    return Response.json({ sent: false, devLink: link });
  }
  console.error("[auth] SMTP_HOST/SMTP_USER/SMTP_PASS are not set; can't send sign-in emails");
  throw new ApiError(503, "email_unavailable", "Sign-in emails aren't set up on this server yet.");
});
