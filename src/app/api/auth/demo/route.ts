import { NextResponse } from "next/server";
import { SID, currentUser, fail, handle, sessionCookie } from "@/lib/server/auth";
import { googleEnabled } from "@/lib/server/google";
import { createSession, getUser, insertUser, newId, updateUser } from "@/lib/server/repo";
import { nextReverifyDeadline } from "@/lib/server/reverify";

// 구글 키가 없을 때만 쓰는 데모 로그인. { account: "new" | "reverify" | 데모 계정 id(u1~u4) }
// "new"는 숙명 구글 계정으로 처음 로그인한 것과 같은 상태(인증됨, 닉네임 없음)를 만든다
export const POST = handle(async (req: Request) => {
  if (googleEnabled()) return fail(404, "NOT_FOUND", "구글 로그인을 써 주세요");
  const { account } = (await req.json()) as { account?: string };
  const now = Date.now();
  if (account === "reverify") {
    const u = await currentUser();
    if (!u) return fail(401, "UNAUTHENTICATED", "로그인이 필요해요");
    await updateUser(u.id, { verifiedAt: now, reverifyBy: nextReverifyDeadline(now) });
    return NextResponse.json({ ok: true });
  }
  let userId = account;
  if (account === "new") {
    userId = newId("u");
    await insertUser({ id: userId, nickname: "", createdAt: now, schoolEmail: `${userId}@sookmyung.ac.kr`, verifiedAt: now, reverifyBy: nextReverifyDeadline(now) });
  }
  const user = userId ? await getUser(userId) : null;
  if (!user) return fail(404, "NOT_FOUND", "데모 계정을 찾을 수 없어요");
  const res = NextResponse.json({ needsNickname: !user.nickname });
  res.cookies.set(SID, await createSession(user.id), sessionCookie(new URL(req.url).protocol === "https:"));
  return res;
});
