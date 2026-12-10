import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { db } from "./db";
import type { AuthLevel, User } from "../types";

export const SID = "sb_sid";

export async function sid(): Promise<string | undefined> {
  return (await cookies()).get(SID)?.value;
}

export async function currentUser(): Promise<User | null> {
  const s = await sid();
  if (!s) return null;
  const uid = db().sessions.get(s);
  return (uid && db().users.get(uid)) || null;
}

export function levelOf(u: User | null): AuthLevel {
  if (!u) return "GUEST";
  if (!u.verifiedAt) return "UNVERIFIED";
  if (u.reverifyBy && u.reverifyBy < Date.now()) return "RESTRICTED";
  return "MEMBER";
}

/** 글 상세·찜·검색을 쓸 수 있는 회원 (정회원 + 권한 제한) */
export const canBrowse = (l: AuthLevel) => l === "MEMBER" || l === "RESTRICTED";

export const fail = (status: number, code: string, message: string) =>
  NextResponse.json({ code, message }, { status });

type Guard = { user: User; level: AuthLevel } | { error: NextResponse };

/** need: "login" 로그인만, "browse" 인증 회원(상세·찜·검색), "member" 정회원(글쓰기·새 채팅) */
export async function requireUser(need: "login" | "browse" | "member"): Promise<Guard> {
  const user = await currentUser();
  const level = levelOf(user);
  if (!user) return { error: fail(401, "UNAUTHENTICATED", "로그인이 필요해요") };
  if (need === "browse" && !canBrowse(level)) return { error: fail(403, "VERIFICATION_REQUIRED", "학교 메일 인증이 필요해요") };
  if (need === "member" && level !== "MEMBER")
    return {
      error:
        level === "RESTRICTED"
          ? fail(403, "REVERIFICATION_REQUIRED", "재인증하면 다시 글쓰기와 채팅을 할 수 있어요")
          : fail(403, "VERIFICATION_REQUIRED", "학교 메일 인증이 필요해요"),
    };
  return { user, level };
}
