import { NextResponse } from "next/server";
import { authUrl, googleEnabled } from "@/lib/server/google";

export async function GET(req: Request) {
  const origin = new URL(req.url).origin;
  if (!googleEnabled()) return NextResponse.redirect(`${origin}/login?error=not_configured`);
  const state = crypto.randomUUID();
  const res = NextResponse.redirect(authUrl(origin, state));
  res.cookies.set("sb_oauth_state", state, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 600, secure: origin.startsWith("https") });
  return res;
}
