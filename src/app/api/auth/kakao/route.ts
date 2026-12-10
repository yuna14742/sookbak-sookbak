import { NextResponse } from "next/server";
import { db, newId } from "@/lib/server/db";
import { SID, fail } from "@/lib/server/auth";

// 데모 모드: 카카오 인가 코드 대신 { account: "new" | 데모 계정 id }를 받는다.
// 실제 연결 시 KAKAO_REST_API_KEY로 인가 코드를 회원번호로 바꾸는 부분만 갈아 끼운다 (API 설계서 5.1).
export async function POST(req: Request) {
  const { account } = (await req.json()) as { account?: string };
  const d = db();
  const sid = newId("s") + Math.random().toString(36).slice(2);
  const cookie = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 30 * 24 * 3600 };
  if (account === "new") {
    d.pending.set(sid, `demo-${newId("k")}`);
    const res = NextResponse.json({ needsSignup: true });
    res.cookies.set(SID, sid, cookie);
    return res;
  }
  const user = account ? d.users.get(account) : undefined;
  if (!user) return fail(404, "NOT_FOUND", "데모 계정을 찾을 수 없어요");
  d.sessions.set(sid, user.id);
  const res = NextResponse.json({ needsSignup: false });
  res.cookies.set(SID, sid, cookie);
  return res;
}
