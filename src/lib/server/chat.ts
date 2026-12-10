import "server-only";
import { blockedWith, getPosts, getUsers, messages } from "./repo";
import { priceText } from "../format";
import type { ChatRoom } from "../types";

/** 채팅 목록·채팅방 머리에 쓰는 요약 */
export async function roomSummaries(rooms: ChatRoom[], viewerId: string) {
  const otherOf = (r: ChatRoom) => (r.buyerId === viewerId ? r.sellerId : r.buyerId);
  const [posts, users, msgs, blocks] = await Promise.all([
    getPosts(rooms.map((r) => r.postId)),
    getUsers(rooms.map(otherOf)),
    messages(rooms.map((r) => r.id)),
    blockedWith(viewerId),
  ]);
  return rooms
    .map((r) => {
      const p = posts.get(r.postId)!;
      const other = users.get(otherOf(r))!;
      const mine = msgs.filter((m) => m.roomId === r.id);
      const last = mine[mine.length - 1];
      const seen = r.lastReadAt[viewerId] ?? 0;
      return {
        id: r.id,
        post: { id: p.id, type: p.type, title: p.title, status: p.status, thumb: p.photos[0]?.url ?? null, price: p.type === "SALE" ? priceText(p.sale) : null, deleted: !!p.deleted },
        isSeller: r.sellerId === viewerId,
        other: { id: other.id, nickname: other.nickname },
        lastMessage: last ? (last.text ?? "사진") : null,
        lastAt: last?.createdAt ?? r.createdAt,
        unread: mine.filter((m) => m.senderId !== viewerId && m.createdAt > seen).length,
        blocked: blocks.iBlocked.has(other.id),
        blockedByOther: blocks.blockedMe.has(other.id),
      };
    })
    .sort((a, b) => b.lastAt - a.lastAt);
}
