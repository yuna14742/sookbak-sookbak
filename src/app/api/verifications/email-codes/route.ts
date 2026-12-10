import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { fail, requireUser } from "@/lib/server/auth";

const SCHOOL = /^[a-z0-9._%+-]+@sookmyung\.ac\.kr$/i;

// 학교 메일 인증번호 발송 (API 설계서 5.6). 데모 모드라 메일 대신 응답에 번호를 담아 화면에 보여 준다.
export async function POST(req: Request) {
  const g = await requireUser("login");
  if ("error" in g) return g.error;
  const d = db();
  const { email: raw } = (await req.json()) as { email?: string };
  // 재인증은 가입 때 연결한 메일로만
  const email = (g.user.schoolEmail ?? raw ?? "").trim().toLowerCase();
  if (!SCHOOL.test(email)) return fail(400, "NOT_SCHOOL_EMAIL", "숙명 학교 메일(@sookmyung.ac.kr)만 쓸 수 있어요");
  if ([...d.users.values()].some((u) => u.id !== g.user.id && u.schoolEmail === email))
    return fail(409, "EMAIL_TAKEN", "이미 다른 계정에서 인증한 메일이에요");
  const prev = d.emailCodes.get(g.user.id);
  if (prev?.lockedUntil && prev.lockedUntil > Date.now()) {
    const min = Math.ceil((prev.lockedUntil - Date.now()) / 60000);
    return fail(429, "CODE_LOCKED", `인증번호를 5번 틀려서 ${min}분 뒤에 다시 받을 수 있어요`);
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  d.emailCodes.set(g.user.id, { email, code, expiresAt: Date.now() + 10 * 60_000, attempts: 0 });
  return NextResponse.json({ email, expiresInSec: 600, devCode: code });
}
