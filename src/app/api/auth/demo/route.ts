import { NextResponse } from "next/server";
import { db, newId, nextReverifyDeadline } from "@/lib/server/db";
import { SID, currentUser, fail } from "@/lib/server/auth";
import { googleEnabled } from "@/lib/server/google";

// 구글 키가 없을 때만 쓰는 데모 로그인. { account: "new" | "reverify" | 데모 계정 id }
// "new"는 숙명 구글 계정으로 처음 로그인한 것과 같은 상태(인증됨, 닉네임 없음)를 만든다
export async function POST(req: Request) {
  if (googleEnabled()) return fail(404, "NOT_FOUND", "구글 로그인을 써 주세요");
  const { account } = (await req.json()) as { account?: string };
  const d = db();
  const now = Date.now();
  if (account === "reverify") {
    const u = await currentUser();
    if (!u) return fail(401, "UNAUTHENTICATED", "로그인이 필요해요");
    u.verifiedAt = now;
    u.reverifyBy = nextReverifyDeadline(now);
    return NextResponse.json({ ok: true });
  }
  let userId = account;
  if (account === "new") {
    userId = newId("u");
    d.users.set(userId, { id: userId, nickname: "", createdAt: now, schoolEmail: `${userId}@sookmyung.ac.kr`, verifiedAt: now, reverifyBy: nextReverifyDeadline(now) });
  }
  if (!userId || !d.users.has(userId)) return fail(404, "NOT_FOUND", "데모 계정을 찾을 수 없어요");
  const sid = crypto.randomUUID();
  d.sessions.set(sid, userId);
  const res = NextResponse.json({ needsNickname: !d.users.get(userId)!.nickname });
  res.cookies.set(SID, sid, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 30 * 24 * 3600 });
  return res;
}
