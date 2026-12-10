import { NextResponse } from "next/server";
import { fail, handle, requireUser } from "@/lib/server/auth";
import { blockedWith, getRoom, insertMessage, markRead, messages, newId, storePhoto } from "@/lib/server/repo";
import { asksTransfer, hasAccountNumber } from "@/lib/chatSafety";

type Ctx = { params: Promise<{ id: string }> };

async function room(ctx: Ctx, need: "browse" | "member") {
  const g = await requireUser(need);
  if ("error" in g) return g;
  const r = await getRoom((await ctx.params).id);
  if (!r || (r.buyerId !== g.user.id && r.sellerId !== g.user.id)) return { error: fail(404, "NOT_FOUND", "채팅방을 찾을 수 없어요") };
  return { ...g, room: r };
}

// after=시각(ms) 이후 메시지만 (폴링·재연결 동기화). 나중에 Supabase Realtime 구독으로 바꿀 수 있다 (ADR-004)
export const GET = handle(async (req: Request, ctx: Ctx) => {
  const g = await room(ctx, "browse");
  if ("error" in g) return g.error;
  const after = Number(new URL(req.url).searchParams.get("after") ?? 0);
  const otherId = g.room.buyerId === g.user.id ? g.room.sellerId : g.room.buyerId;
  return NextResponse.json({ messages: await messages([g.room.id], after), otherReadAt: g.room.lastReadAt[otherId] ?? 0 });
});

export const POST = handle(async (req: Request, ctx: Ctx) => {
  const g = await room(ctx, "member");
  if ("error" in g) return g.error;
  const otherId = g.room.buyerId === g.user.id ? g.room.sellerId : g.room.buyerId;
  const b = await blockedWith(g.user.id);
  if (b.iBlocked.has(otherId) || b.blockedMe.has(otherId)) return fail(403, "BLOCKED", "차단된 상대와는 메시지를 주고받을 수 없어요");
  const { text, photos } = (await req.json()) as { text?: string; photos?: string[] };
  const t = text?.trim();
  if (!t && !photos?.length) return fail(400, "EMPTY", "메시지를 입력해 주세요");
  if (photos && photos.length > 10) return fail(400, "TOO_MANY_PHOTOS", "사진은 한 번에 10장까지 보낼 수 있어요");
  if (t && hasAccountNumber(t)) return fail(400, "ACCOUNT_NUMBER", "계좌번호는 보낼 수 없어요. 숙박숙박은 송금을 중개하지 않고, 계약 전에는 절대 송금하면 안 돼요");
  const stored = photos?.length ? await Promise.all(photos.map((p) => storePhoto(p, `chats/${g.room.id}`))) : undefined;
  const message = await insertMessage({ id: newId("m"), roomId: g.room.id, senderId: g.user.id, text: t, photos: stored, transferWarning: t ? asksTransfer(t) : false });
  await markRead(g.room, g.user.id);
  return NextResponse.json({ message }, { status: 201 });
});
