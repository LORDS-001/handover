import { NextResponse, type NextRequest } from "next/server";

/**
 * A fast first gate: no session cookie, no dashboard. The pages still check the
 * session itself (an old or forged cookie gets through here but not there).
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has("ho_session")) return NextResponse.next();
  const url = new URL("/login", request.url);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/dashboard/:path*", "/onboarding"],
};
