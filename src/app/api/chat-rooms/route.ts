import { NextResponse } from "next/server";
import { fail, handle, requireUser } from "@/lib/server/auth";
import { blockedSet, isListed } from "@/lib/server/posts";
import { roomSummaries } from "@/lib/server/chat";
import { findRoom, getPost, getUser, insertRoom, newId, roomsForUser } from "@/lib/server/repo";

export const GET = handle(async () => {
  const g = await requireUser("browse");
  if ("error" in g) return g.error;
  return NextResponse.json({ rooms: await roomSummaries(await roomsForUser(g.user.id), g.user.id) });
});

// 글 하나당 같은 상대와 채팅방은 하나 (PRD 7.7)
export const POST = handle(async (req: Request) => {
  const g = await requireUser("member");
  if ("error" in g) return g.error;
  const { postId } = (await req.json()) as { postId: string };
  const p = await getPost(postId);
  if (!p || !isListed(p, (await getUser(p.authorId)) ?? undefined, await blockedSet(g.user.id))) return fail(404, "NOT_FOUND", "글을 찾을 수 없어요");
  if (p.authorId === g.user.id) return fail(400, "OWN_POST", "내 글에는 채팅할 수 없어요");
  const existing = await findRoom(postId, g.user.id);
  if (existing) return NextResponse.json({ id: existing.id });
  const id = newId("r");
  await insertRoom({ id, postId, buyerId: g.user.id, sellerId: p.authorId, createdAt: Date.now(), lastReadAt: {} });
  return NextResponse.json({ id }, { status: 201 });
});
