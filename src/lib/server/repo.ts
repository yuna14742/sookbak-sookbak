import "server-only";
import { must, sb } from "./supabase";
import type { ChatMessage, ChatRoom, Photo, Post, User } from "../types";

// Supabase(Postgres) 읽기·쓰기. 화면 코드가 쓰는 타입(시각은 ms)으로 바꿔서 돌려준다.

export const newId = (prefix: string) => `${prefix}${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
const ms = (v: string | null | undefined) => (v ? Date.parse(v) : undefined);
const iso = (v: number | undefined) => (v == null ? null : new Date(v).toISOString());

/* ---------- users ---------- */
type UserRow = { id: string; google_sub: string | null; nickname: string; school_email: string | null; verified_at: string | null; reverify_by: string | null; created_at: string };
const toUser = (r: UserRow): User => ({
  id: r.id,
  googleSub: r.google_sub ?? undefined,
  nickname: r.nickname,
  schoolEmail: r.school_email ?? undefined,
  verifiedAt: ms(r.verified_at),
  reverifyBy: ms(r.reverify_by),
  createdAt: ms(r.created_at)!,
});

export async function getUser(id: string): Promise<User | null> {
  const r = must(await sb().from("users").select("*").eq("id", id).maybeSingle());
  return r ? toUser(r as UserRow) : null;
}
export async function getUsers(ids: string[]): Promise<Map<string, User>> {
  if (!ids.length) return new Map();
  const rows = must(await sb().from("users").select("*").in("id", [...new Set(ids)])) as UserRow[];
  return new Map(rows.map((r) => [r.id, toUser(r)]));
}
export async function findUserByGoogle(sub: string, email: string): Promise<User | null> {
  const r = must(await sb().from("users").select("*").or(`google_sub.eq."${sub}",school_email.eq."${email}"`).limit(1).maybeSingle());
  return r ? toUser(r as UserRow) : null;
}
export async function insertUser(u: User) {
  must(await sb().from("users").insert({ id: u.id, google_sub: u.googleSub ?? null, nickname: u.nickname, school_email: u.schoolEmail ?? null, verified_at: iso(u.verifiedAt), reverify_by: iso(u.reverifyBy) }));
}
export async function updateUser(id: string, p: Partial<Pick<User, "googleSub" | "nickname" | "schoolEmail" | "verifiedAt" | "reverifyBy">>) {
  const row: Record<string, unknown> = {};
  if ("googleSub" in p) row.google_sub = p.googleSub;
  if ("nickname" in p) row.nickname = p.nickname;
  if ("schoolEmail" in p) row.school_email = p.schoolEmail;
  if ("verifiedAt" in p) row.verified_at = iso(p.verifiedAt);
  if ("reverifyBy" in p) row.reverify_by = iso(p.reverifyBy);
  must(await sb().from("users").update(row).eq("id", id));
}
export async function nicknameTaken(nick: string, exceptId: string) {
  const r = must(await sb().from("users").select("id").eq("nickname", nick).neq("id", exceptId).limit(1));
  return (r ?? []).length > 0;
}

/* ---------- sessions ---------- */
export async function createSession(userId: string): Promise<string> {
  const id = crypto.randomUUID() + crypto.randomUUID().replace(/-/g, "");
  must(await sb().from("sessions").insert({ id, user_id: userId }));
  return id;
}
export async function sessionUserId(sid: string): Promise<string | null> {
  const r = must(await sb().from("sessions").select("user_id, last_seen_at").eq("id", sid).maybeSingle()) as { user_id: string; last_seen_at: string } | null;
  if (!r) return null;
  // 마지막 이용 후 30일 동안 로그인 유지 (PRD 7.1)
  if (Date.now() - Date.parse(r.last_seen_at) > 30 * 86400_000) {
    await deleteSession(sid);
    return null;
  }
  if (Date.now() - Date.parse(r.last_seen_at) > 3600_000) await sb().from("sessions").update({ last_seen_at: new Date().toISOString() }).eq("id", sid);
  return r.user_id;
}
export async function deleteSession(sid: string) {
  must(await sb().from("sessions").delete().eq("id", sid));
}

/* ---------- posts ---------- */
type PostRow = {
  id: string; type: "SALE" | "WANT"; author_id: string; status: string; title: string; body: string; photos: Photo[];
  sale: unknown; want: unknown; views: number; price_dropped_at: string | null; deleted: boolean; hidden: boolean;
  created_at: string; updated_at: string; post_private_locations?: { address: string } | null;
};
function toPost(r: PostRow): Post {
  const base = {
    id: r.id, authorId: r.author_id, title: r.title, body: r.body, photos: r.photos ?? [], views: r.views,
    priceDroppedAt: ms(r.price_dropped_at), deleted: r.deleted, hidden: r.hidden, createdAt: ms(r.created_at)!, updatedAt: ms(r.updated_at)!,
  };
  return r.type === "SALE"
    ? ({ ...base, type: "SALE", status: r.status, sale: r.sale, privateAddress: r.post_private_locations?.address ?? "" } as Post)
    : ({ ...base, type: "WANT", status: r.status, want: r.want } as Post);
}

export async function getPost(id: string, withAddress = false): Promise<Post | null> {
  const r = must(await sb().from("posts").select(withAddress ? "*, post_private_locations(address)" : "*").eq("id", id).maybeSingle());
  return r ? toPost(r as unknown as PostRow) : null;
}
/** 목록 후보: 지우거나 숨기지 않은 글 전부 (MVP 규모라 나머지 필터는 서버 코드에서 한다) */
export async function listPosts(type: "SALE" | "WANT"): Promise<Post[]> {
  const rows = must(await sb().from("posts").select("*").eq("type", type).eq("deleted", false).eq("hidden", false).order("created_at", { ascending: false }).limit(1000));
  return (rows as PostRow[]).map(toPost);
}
export async function postsByAuthor(authorId: string): Promise<Post[]> {
  const rows = must(await sb().from("posts").select("*").eq("author_id", authorId).eq("deleted", false).order("created_at", { ascending: false }));
  return (rows as PostRow[]).map(toPost);
}
export async function getPosts(ids: string[]): Promise<Map<string, Post>> {
  if (!ids.length) return new Map();
  const rows = must(await sb().from("posts").select("*").in("id", [...new Set(ids)])) as PostRow[];
  return new Map(rows.map((r) => [r.id, toPost(r)]));
}
export async function insertPost(p: Post) {
  must(await sb().from("posts").insert({
    id: p.id, type: p.type, author_id: p.authorId, status: p.status, title: p.title, body: p.body, photos: p.photos,
    sale: p.type === "SALE" ? p.sale : null, want: p.type === "WANT" ? p.want : null,
  }));
  if (p.type === "SALE") must(await sb().from("post_private_locations").insert({ post_id: p.id, address: p.privateAddress }));
}
export async function updatePost(id: string, p: Partial<{ title: string; body: string; photos: Photo[]; sale: unknown; want: unknown; status: string; priceDroppedAt: number; deleted: boolean; hidden: boolean; privateAddress: string }>) {
  const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const k of ["title", "body", "photos", "sale", "want", "status", "deleted", "hidden"] as const) if (k in p) row[k] = p[k];
  if (p.priceDroppedAt) row.price_dropped_at = iso(p.priceDroppedAt);
  must(await sb().from("posts").update(row).eq("id", id));
  if (p.privateAddress != null) must(await sb().from("post_private_locations").upsert({ post_id: id, address: p.privateAddress }));
}
export async function addView(id: string, views: number) {
  await sb().from("posts").update({ views: views + 1 }).eq("id", id);
}

/* ---------- 집계: 찜 수·채팅 수·내가 찜했는지 ---------- */
export async function postStats(postIds: string[], viewerId?: string) {
  const fav = new Map<string, number>();
  const chat = new Map<string, number>();
  const mine = new Set<string>();
  if (!postIds.length) return { fav, chat, mine };
  const [f, c] = await Promise.all([
    sb().from("favorites").select("post_id, user_id").in("post_id", postIds),
    sb().from("chat_rooms").select("post_id").in("post_id", postIds),
  ]);
  for (const r of must(f) as { post_id: string; user_id: string }[]) {
    fav.set(r.post_id, (fav.get(r.post_id) ?? 0) + 1);
    if (r.user_id === viewerId) mine.add(r.post_id);
  }
  for (const r of must(c) as { post_id: string }[]) chat.set(r.post_id, (chat.get(r.post_id) ?? 0) + 1);
  return { fav, chat, mine };
}
export async function postCounts(authorIds: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  if (!authorIds.length) return out;
  const rows = must(await sb().from("posts").select("author_id").in("author_id", [...new Set(authorIds)]).eq("deleted", false)) as { author_id: string }[];
  for (const r of rows) out.set(r.author_id, (out.get(r.author_id) ?? 0) + 1);
  return out;
}

/* ---------- favorites ---------- */
export async function setFavorite(userId: string, postId: string, on: boolean) {
  if (on) must(await sb().from("favorites").upsert({ user_id: userId, post_id: postId }, { ignoreDuplicates: true }));
  else must(await sb().from("favorites").delete().eq("user_id", userId).eq("post_id", postId));
}
export async function favoritePostIds(userId: string): Promise<string[]> {
  const rows = must(await sb().from("favorites").select("post_id").eq("user_id", userId).order("created_at", { ascending: false })) as { post_id: string }[];
  return rows.map((r) => r.post_id);
}

/* ---------- blocks ---------- */
/** viewer가 차단했거나 viewer를 차단한 사람들 */
export async function blockedWith(userId: string): Promise<{ iBlocked: Set<string>; blockedMe: Set<string> }> {
  const rows = must(await sb().from("blocks").select("blocker_id, blocked_id").or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`)) as { blocker_id: string; blocked_id: string }[];
  const iBlocked = new Set<string>(), blockedMe = new Set<string>();
  for (const r of rows) {
    if (r.blocker_id === userId) iBlocked.add(r.blocked_id);
    else blockedMe.add(r.blocker_id);
  }
  return { iBlocked, blockedMe };
}
export async function setBlock(blocker: string, blocked: string, on: boolean) {
  if (on) must(await sb().from("blocks").upsert({ blocker_id: blocker, blocked_id: blocked }, { ignoreDuplicates: true }));
  else must(await sb().from("blocks").delete().eq("blocker_id", blocker).eq("blocked_id", blocked));
}

/* ---------- chat ---------- */
type RoomRow = { id: string; post_id: string; buyer_id: string; seller_id: string; buyer_read_at: string | null; seller_read_at: string | null; created_at: string };
const toRoom = (r: RoomRow): ChatRoom => ({
  id: r.id, postId: r.post_id, buyerId: r.buyer_id, sellerId: r.seller_id, createdAt: ms(r.created_at)!,
  lastReadAt: { [r.buyer_id]: ms(r.buyer_read_at) ?? 0, [r.seller_id]: ms(r.seller_read_at) ?? 0 },
});
type MsgRow = { id: string; room_id: string; sender_id: string; text: string | null; photos: string[] | null; transfer_warning: boolean; created_at: string };
const toMsg = (r: MsgRow): ChatMessage => ({
  id: r.id, roomId: r.room_id, senderId: r.sender_id, text: r.text ?? undefined, photos: r.photos ?? undefined, transferWarning: r.transfer_warning, createdAt: ms(r.created_at)!,
});

export async function getRoom(id: string): Promise<ChatRoom | null> {
  const r = must(await sb().from("chat_rooms").select("*").eq("id", id).maybeSingle());
  return r ? toRoom(r as RoomRow) : null;
}
export async function findRoom(postId: string, buyerId: string): Promise<ChatRoom | null> {
  const r = must(await sb().from("chat_rooms").select("*").eq("post_id", postId).eq("buyer_id", buyerId).maybeSingle());
  return r ? toRoom(r as RoomRow) : null;
}
export async function insertRoom(r: ChatRoom) {
  must(await sb().from("chat_rooms").insert({ id: r.id, post_id: r.postId, buyer_id: r.buyerId, seller_id: r.sellerId }));
}
export async function roomsForUser(userId: string): Promise<ChatRoom[]> {
  const rows = must(await sb().from("chat_rooms").select("*").or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)) as RoomRow[];
  return rows.map(toRoom);
}
export async function markRead(room: ChatRoom, userId: string) {
  const col = room.buyerId === userId ? "buyer_read_at" : "seller_read_at";
  must(await sb().from("chat_rooms").update({ [col]: new Date().toISOString() }).eq("id", room.id));
}
export async function messages(roomIds: string[], afterMs = 0): Promise<ChatMessage[]> {
  if (!roomIds.length) return [];
  const rows = must(await sb().from("chat_messages").select("*").in("room_id", roomIds).gt("created_at", new Date(afterMs).toISOString()).order("created_at")) as MsgRow[];
  return rows.map(toMsg);
}
export async function insertMessage(m: Omit<ChatMessage, "createdAt">): Promise<ChatMessage> {
  const r = must(await sb().from("chat_messages").insert({ id: m.id, room_id: m.roomId, sender_id: m.senderId, text: m.text ?? null, photos: m.photos ?? null, transfer_warning: !!m.transferWarning }).select().single());
  return toMsg(r as MsgRow);
}

/* ---------- reports ---------- */
export async function insertReport(r: { reporterId: string; postId?: string; roomId?: string; targetUserId?: string; reason: string; detail?: string }) {
  const res = await sb().from("reports").insert({ id: newId("rp"), reporter_id: r.reporterId, post_id: r.postId ?? null, room_id: r.roomId ?? null, target_user_id: r.targetUserId ?? null, reason: r.reason, detail: r.detail ?? null });
  if (res.error?.code === "23505") return "DUPLICATE" as const;
  must(res);
  return "OK" as const;
}
export async function reportCount(postId: string): Promise<number> {
  const r = await sb().from("reports").select("id", { count: "exact", head: true }).eq("post_id", postId);
  return r.count ?? 0;
}

/* ---------- 사진: data URL이면 Storage에 올리고 공개 URL로 바꾼다 ---------- */
export async function storePhoto(url: string, folder: string): Promise<string> {
  const m = /^data:(image\/(jpeg|png|webp));base64,(.+)$/.exec(url);
  if (!m) {
    if (url.startsWith("/demo/") || url.includes("/storage/v1/object/public/photos/")) return url;
    throw new Error("지원하지 않는 사진 형식이에요");
  }
  const bytes = Buffer.from(m[3], "base64");
  if (bytes.length > 10 * 1024 * 1024) throw new Error("사진은 한 장에 10MB 이하만 올릴 수 있어요");
  const path = `${folder}/${crypto.randomUUID()}.${m[2] === "jpeg" ? "jpg" : m[2]}`;
  must(await sb().storage.from("photos").upload(path, bytes, { contentType: m[1] }));
  return sb().storage.from("photos").getPublicUrl(path).data.publicUrl;
}
export const storePhotos = (photos: Photo[], folder: string) =>
  Promise.all(photos.map(async (p) => ({ ...p, url: await storePhoto(p.url, folder) })));
