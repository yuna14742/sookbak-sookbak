import { NextResponse } from "next/server";
import { db, newId } from "@/lib/server/db";
import { fail, requireUser } from "@/lib/server/auth";
import { isListed } from "@/lib/server/posts";
import { roomSummary } from "@/lib/server/chat";
import type { ChatRoom } from "@/lib/types";

export async function GET() {
  const g = await requireUser("browse");
  if ("error" in g) return g.error;
  const rooms = [...db().rooms.values()]
    .filter((r) => r.buyerId === g.user.id || r.sellerId === g.user.id)
    .map((r) => roomSummary(r, g.user.id))
    .sort((a, b) => b.lastAt - a.lastAt);
  return NextResponse.json({ rooms });
}

// 글 하나당 같은 상대와 채팅방은 하나 (PRD 7.7)
export async function POST(req: Request) {
  const g = await requireUser("member");
  if ("error" in g) return g.error;
  const d = db();
  const { postId } = (await req.json()) as { postId: string };
  const p = d.posts.get(postId);
  if (!p || !isListed(p, g.user.id)) return fail(404, "NOT_FOUND", "글을 찾을 수 없어요");
  if (p.authorId === g.user.id) return fail(400, "OWN_POST", "내 글에는 채팅할 수 없어요");
  const existing = [...d.rooms.values()].find((r) => r.postId === postId && r.buyerId === g.user.id);
  if (existing) return NextResponse.json({ id: existing.id });
  const room: ChatRoom = { id: newId("r"), postId, buyerId: g.user.id, sellerId: p.authorId, createdAt: Date.now(), lastReadAt: {} };
  d.rooms.set(room.id, room);
  return NextResponse.json({ id: room.id }, { status: 201 });
}
