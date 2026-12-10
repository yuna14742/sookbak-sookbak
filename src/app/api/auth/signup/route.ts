import { NextResponse } from "next/server";
import { db, newId } from "@/lib/server/db";
import { fail, sid } from "@/lib/server/auth";

export async function POST(req: Request) {
  const s = await sid();
  const d = db();
  const kakaoId = s && d.pending.get(s);
  if (!s || !kakaoId) return fail(401, "SIGNUP_EXPIRED", "가입 시간이 지났어요. 카카오로 다시 시작해 주세요");
  const { nickname, agreed } = (await req.json()) as { nickname?: string; agreed?: boolean };
  const nick = (nickname ?? "").trim();
  if (!/^[가-힣a-zA-Z0-9_]{2,12}$/.test(nick)) return fail(400, "INVALID_NICKNAME", "닉네임은 한글·영문·숫자 2~12자로 써 주세요");
  if ([...d.users.values()].some((u) => u.nickname === nick)) return fail(409, "NICKNAME_TAKEN", "이미 쓰고 있는 닉네임이에요");
  if (!agreed) return fail(400, "TERMS_REQUIRED", "이용약관과 개인정보 처리방침에 동의해 주세요");
  const id = newId("u");
  d.users.set(id, { id, kakaoId, nickname: nick, createdAt: Date.now() });
  d.pending.delete(s);
  d.sessions.set(s, id);
  return NextResponse.json({ id });
}
