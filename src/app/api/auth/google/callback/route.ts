import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SID, handle, sessionCookie } from "@/lib/server/auth";
import { exchangeCode, googleEnabled, isSchoolAccount } from "@/lib/server/google";
import { createSession, findUserByGoogle, insertUser, newId, updateUser } from "@/lib/server/repo";
import { nextReverifyDeadline } from "@/lib/server/reverify";

export const GET = handle(async (req: Request) => {
  const url = new URL(req.url);
  const origin = url.origin;
  const back = (q: string) => NextResponse.redirect(`${origin}/login?${q}`);
  const state = (await cookies()).get("sb_oauth_state")?.value;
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

  const email = profile.email.toLowerCase();
  const now = Date.now();
  // 로그인할 때마다 학교 계정이 살아 있음이 확인되므로 인증일과 재인증 마감을 새로 잡는다
  const verified = { googleSub: profile.sub, schoolEmail: email, verifiedAt: now, reverifyBy: nextReverifyDeadline(now) };
  let user = await findUserByGoogle(profile.sub, email);
  if (user) await updateUser(user.id, verified);
  else {
    user = { id: newId("u"), nickname: "", createdAt: now, ...verified };
    await insertUser(user);
  }

  const res = NextResponse.redirect(`${origin}${user.nickname ? "/login?done=1" : "/signup"}`);
  res.cookies.set(SID, await createSession(user.id), sessionCookie(url.protocol === "https:"));
  res.cookies.delete("sb_oauth_state");
  return res;
});
