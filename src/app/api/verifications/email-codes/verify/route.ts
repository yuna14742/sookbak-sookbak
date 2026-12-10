import { NextResponse } from "next/server";
import { db, nextReverifyDeadline } from "@/lib/server/db";
import { fail, requireUser } from "@/lib/server/auth";

export async function POST(req: Request) {
  const g = await requireUser("login");
  if ("error" in g) return g.error;
  const d = db();
  const entry = d.emailCodes.get(g.user.id);
  const { code } = (await req.json()) as { code?: string };
  if (!entry) return fail(400, "CODE_NOT_SENT", "인증번호를 먼저 받아 주세요");
  if (entry.lockedUntil && entry.lockedUntil > Date.now()) return fail(429, "CODE_LOCKED", "30분 뒤에 인증번호를 다시 받아 주세요");
  if (entry.expiresAt < Date.now()) return fail(400, "CODE_EXPIRED", "인증번호 시간이 지났어요. 다시 받아 주세요");
  if (code !== entry.code) {
    entry.attempts += 1;
    if (entry.attempts >= 5) {
      entry.lockedUntil = Date.now() + 30 * 60_000;
      return fail(429, "CODE_LOCKED", "5번 틀려서 30분 동안 다시 받을 수 없어요");
    }
    return fail(400, "CODE_MISMATCH", `인증번호가 맞지 않아요 (${entry.attempts}/5)`);
  }
  const now = Date.now();
  g.user.schoolEmail = entry.email;
  g.user.verifiedAt = now;
  g.user.reverifyBy = nextReverifyDeadline(now);
  d.emailCodes.delete(g.user.id);
  return NextResponse.json({ level: "MEMBER", reverifyBy: g.user.reverifyBy });
}
