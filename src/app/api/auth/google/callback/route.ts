import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db, newId, nextReverifyDeadline } from "@/lib/server/db";
import { SID } from "@/lib/server/auth";
import { exchangeCode, googleEnabled, isSchoolAccount } from "@/lib/server/google";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = url.origin;
  const back = (q: string) => NextResponse.redirect(`${origin}/login?${q}`);
  const jar = await cookies();
  const state = jar.get("sb_oauth_state")?.value;
  const code = url.searchParams.get("code");
  if (!googleEnabled()) return back("error=not_configured");
  if (url.searchParams.get("error")) return back("error=cancelled");
  if (!code || !state || state !== url.searchParams.get("state")) return back("error=state");

  let profile;
  try {
    profile = await exchangeCode(origin, code);
  } catch {
    return back("error=google");
  }
  if (!isSchoolAccount(profile)) return back("error=not_school");

  const d = db();
  const email = profile.email.toLowerCase();
  const now = Date.now();
  let user = [...d.users.values()].find((u) => u.googleSub === profile.sub || u.schoolEmail === email);
  const isNew = !user;
  if (!user) {
    user = { id: newId("u"), googleSub: profile.sub, nickname: "", createdAt: now };
    d.users.set(user.id, user);
  }
  // 로그인할 때마다 학교 계정이 살아 있음이 확인되므로 인증일과 재인증 마감을 새로 잡는다
  user.googleSub = profile.sub;
  user.schoolEmail = email;
  user.verifiedAt = now;
  user.reverifyBy = nextReverifyDeadline(now);

  const sid = crypto.randomUUID();
  d.sessions.set(sid, user.id);
  const res = NextResponse.redirect(`${origin}${isNew || !user.nickname ? "/signup" : "/login?done=1"}`);
  res.cookies.set(SID, sid, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 30 * 24 * 3600, secure: origin.startsWith("https") });
  res.cookies.delete("sb_oauth_state");
  return res;
}
