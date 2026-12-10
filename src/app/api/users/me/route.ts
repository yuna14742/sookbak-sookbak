import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { currentUser, levelOf } from "@/lib/server/auth";
import { googleEnabled } from "@/lib/server/google";
import type { Me } from "@/lib/types";

export async function GET() {
  const u = await currentUser();
  const googleLogin = googleEnabled();
  if (!u) return NextResponse.json({ me: null, googleLogin });
  const d = db();
  let unreadChats = 0;
  for (const r of d.rooms.values()) {
    if (r.buyerId !== u.id && r.sellerId !== u.id) continue;
    const seen = r.lastReadAt[u.id] ?? 0;
    unreadChats += d.messages.filter((m) => m.roomId === r.id && m.senderId !== u.id && m.createdAt > seen).length;
  }
  const mask = (e: string) => e.replace(/^(.{2}).*(@.*)$/, "$1***$2");
  const me: Me = {
    id: u.id,
    nickname: u.nickname,
    level: levelOf(u),
    schoolEmailMasked: u.schoolEmail ? mask(u.schoolEmail) : undefined,
    reverifyBy: u.reverifyBy,
    unreadChats,
    needsNickname: !u.nickname,
  };
  return NextResponse.json({ me, googleLogin });
}
