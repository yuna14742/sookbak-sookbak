import { db } from "./db";
import { priceText } from "../format";
import type { ChatRoom } from "../types";

export function roomSummary(r: ChatRoom, viewerId: string) {
  const d = db();
  const p = d.posts.get(r.postId)!;
  const otherId = r.buyerId === viewerId ? r.sellerId : r.buyerId;
  const other = d.users.get(otherId)!;
  const msgs = d.messages.filter((m) => m.roomId === r.id);
  const last = msgs[msgs.length - 1];
  const seen = r.lastReadAt[viewerId] ?? 0;
  return {
    id: r.id,
    post: {
      id: p.id,
      type: p.type,
      title: p.title,
      status: p.status,
      thumb: p.photos[0]?.url ?? null,
      price: p.type === "SALE" ? priceText(p.sale) : null,
      deleted: !!p.deleted,
    },
    isSeller: r.sellerId === viewerId,
    other: { id: other.id, nickname: other.nickname },
    lastMessage: last ? (last.text ?? "사진") : null,
    lastAt: last?.createdAt ?? r.createdAt,
    unread: msgs.filter((m) => m.senderId !== viewerId && m.createdAt > seen).length,
    blocked: d.blocks.has(`${viewerId}:${otherId}`),
    blockedByOther: d.blocks.has(`${otherId}:${viewerId}`),
  };
}
