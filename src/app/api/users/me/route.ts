import { NextResponse } from "next/server";
import { currentUser, handle, levelOf } from "@/lib/server/auth";
import { googleEnabled } from "@/lib/server/google";
import { messages, roomsForUser } from "@/lib/server/repo";
import type { Me } from "@/lib/types";

export const GET = handle(async () => {
  const googleLogin = googleEnabled();
  const u = await currentUser();
  if (!u) return NextResponse.json({ me: null, googleLogin });
  const rooms = await roomsForUser(u.id);
  const msgs = await messages(rooms.map((r) => r.id));
  const unreadChats = msgs.filter((m) => {
    const r = rooms.find((x) => x.id === m.roomId)!;
    return m.senderId !== u.id && m.createdAt > (r.lastReadAt[u.id] ?? 0);
  }).length;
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
});
