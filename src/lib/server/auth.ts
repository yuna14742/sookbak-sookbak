import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getUser, sessionUserId } from "./repo";
import type { AuthLevel, User } from "../types";

export const SID = "sb_sid";
export const sessionCookie = (secure: boolean) => ({ httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 30 * 24 * 3600, secure });

export async function sid(): Promise<string | undefined> {
  return (await cookies()).get(SID)?.value;
}

export async function currentUser(): Promise<User | null> {
  const s = await sid();
  if (!s) return null;
  const uid = await sessionUserId(s);
  return uid ? getUser(uid) : null;
}

export function levelOf(u: User | null): AuthLevel {
  if (!u) return "GUEST";
  // 숙명 구글 계정으로 로그인했다 = 학교 메일 인증 (DEC-017). 학기 재인증 기한이 지나면 권한 제한
  if (!u.verifiedAt || (u.reverifyBy && u.reverifyBy < Date.now())) return "RESTRICTED";
  return "MEMBER";
}

export const fail = (status: number, code: string, message: string) => NextResponse.json({ code, message }, { status });

type Guard = { user: User; level: AuthLevel } | { error: NextResponse };

/** need: "browse" 로그인 회원(상세·찜·검색, 권한 제한 포함), "member" 정회원(글쓰기·새 채팅) */
export async function requireUser(need: "browse" | "member"): Promise<Guard> {
  const user = await currentUser();
  const level = levelOf(user);
  if (!user) return { error: fail(401, "UNAUTHENTICATED", "숙명 구글 계정으로 로그인해 주세요") };
  if (need === "member" && level !== "MEMBER") return { error: fail(403, "REVERIFICATION_REQUIRED", "재인증하면 다시 글쓰기와 채팅을 할 수 있어요") };
  return { user, level };
}

/** 라우트 오류를 한 곳에서: 서버 설정·DB 오류는 500으로 */
export function handle<A extends unknown[]>(fn: (...a: A) => Promise<Response>) {
  return async (...a: A) => {
    try {
      return await fn(...a);
    } catch (e) {
      console.error(e);
      return fail(500, "SERVER_ERROR", "잠시 후 다시 시도해 주세요");
    }
  };
}
