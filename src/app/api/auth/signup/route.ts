import { NextResponse } from "next/server";
import { fail, handle, requireUser } from "@/lib/server/auth";
import { nicknameTaken, updateUser } from "@/lib/server/repo";

// 처음 로그인한 뒤 닉네임·약관 동의 (API 설계서 5.2)
export const POST = handle(async (req: Request) => {
  const g = await requireUser("browse");
  if ("error" in g) return g.error;
  const { nickname, agreed } = (await req.json()) as { nickname?: string; agreed?: boolean };
  const nick = (nickname ?? "").trim();
  if (!/^[가-힣a-zA-Z0-9_]{2,12}$/.test(nick)) return fail(400, "INVALID_NICKNAME", "닉네임은 한글·영문·숫자 2~12자로 써 주세요");
  if (await nicknameTaken(nick, g.user.id)) return fail(409, "NICKNAME_TAKEN", "이미 쓰고 있는 닉네임이에요");
  if (!agreed) return fail(400, "TERMS_REQUIRED", "이용약관과 개인정보 처리방침에 동의해 주세요");
  await updateUser(g.user.id, { nickname: nick });
  return NextResponse.json({ ok: true });
});
