import { slugProblem } from "@/lib/auth";
import { handler } from "@/server/api";
import { authService } from "@/server/auth";

/** Onboarding's live check: is this shop link free? */
export const GET = handler(async (req) => {
  const slug = (new URL(req.url).searchParams.get("slug") ?? "").toLowerCase();
  const problem = slugProblem(slug);
  const available = !problem && authService().slugAvailable(slug);
  return Response.json({ available, reason: problem ?? (available ? null : "That link is taken. Try another") });
});
