import "server-only";
import { db, photos } from "./d1";
import type { ChatMessage, ChatRoom, Photo, Post, User } from "../types";

// Cloudflare D1(SQLite) 읽기·쓰기. 시각은 DB에도 ms로 저장하고, 화면 코드가 쓰는 타입으로 바꿔서 돌려준다.

export const newId = (prefix: string) => `${prefix}${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
const opt = (v: number | null | undefined) => (v == null ? undefined : v);
const marks = (n: number) => Array(n).fill("?").join(",");
const all = async <T>(sql: string, ...args: unknown[]) => (await db().prepare(sql).bind(...args).all<T>()).results;
const first = <T>(sql: string, ...args: unknown[]) => db().prepare(sql).bind(...args).first<T>();
const run = (sql: string, ...args: unknown[]) => db().prepare(sql).bind(...args).run();

/* ---------- users ---------- */
type UserRow = { id: string; google_sub: string | null; nickname: string; school_email: string | null; verified_at: number | null; reverify_by: number | null; created_at: number };
const toUser = (r: UserRow): User => ({
  id: r.id,
  googleSub: r.google_sub ?? undefined,
  nickname: r.nickname,
  schoolEmail: r.school_email ?? undefined,
  verifiedAt: opt(r.verified_at),
  reverifyBy: opt(r.reverify_by),
  createdAt: r.created_at,
});

export async function getUser(id: string): Promise<User | null> {
  const r = await first<UserRow>("SELECT * FROM users WHERE id = ?", id);
  return r ? toUser(r) : null;
}
export async function getUsers(ids: string[]): Promise<Map<string, User>> {
  const u = [...new Set(ids)];
  if (!u.length) return new Map();
  const rows = await all<UserRow>(`SELECT * FROM users WHERE id IN (${marks(u.length)})`, ...u);
  return new Map(rows.map((r) => [r.id, toUser(r)]));
}
export async function findUserByGoogle(sub: string, email: string): Promise<User | null> {
  const r = await first<UserRow>("SELECT * FROM users WHERE google_sub = ? OR school_email = ? LIMIT 1", sub, email);
  return r ? toUser(r) : null;
}
export async function insertUser(u: User) {
  await run(
    "INSERT INTO users (id, google_sub, nickname, school_email, verified_at, reverify_by) VALUES (?, ?, ?, ?, ?, ?)",
    u.id, u.googleSub ?? null, u.nickname, u.schoolEmail ?? null, u.verifiedAt ?? null, u.reverifyBy ?? null,
  );
}
export async function updateUser(id: string, p: Partial<Pick<User, "googleSub" | "nickname" | "schoolEmail" | "verifiedAt" | "reverifyBy">>) {
  const cols = { googleSub: "google_sub", nickname: "nickname", schoolEmail: "school_email", verifiedAt: "verified_at", reverifyBy: "reverify_by" } as const;
  const keys = (Object.keys(cols) as (keyof typeof cols)[]).filter((k) => k in p);
  if (!keys.length) return;
  await run(`UPDATE users SET ${keys.map((k) => `${cols[k]} = ?`).join(", ")} WHERE id = ?`, ...keys.map((k) => p[k] ?? null), id);
}
export async function nicknameTaken(nick: string, exceptId: string) {
  return !!(await first("SELECT 1 FROM users WHERE nickname = ? AND id <> ? LIMIT 1", nick, exceptId));
}

/* ---------- sessions ---------- */
export async function createSession(userId: string): Promise<string> {
  const id = crypto.randomUUID() + crypto.randomUUID().replace(/-/g, "");
  await run("INSERT INTO sessions (id, user_id) VALUES (?, ?)", id, userId);
  return id;
}
export async function sessionUserId(sid: string): Promise<string | null> {
  const r = await first<{ user_id: string; last_seen_at: number }>("SELECT user_id, last_seen_at FROM sessions WHERE id = ?", sid);
  if (!r) return null;
  // 마지막 이용 후 30일 동안 로그인 유지 (PRD 7.1)
  if (Date.now() - r.last_seen_at > 30 * 86400_000) {
    await deleteSession(sid);
    return null;
  }
  if (Date.now() - r.last_seen_at > 3600_000) await run("UPDATE sessions SET last_seen_at = ? WHERE id = ?", Date.now(), sid);
  return r.user_id;
}
export async function deleteSession(sid: string) {
  await run("DELETE FROM sessions WHERE id = ?", sid);
}

/* ---------- posts ---------- */
type PostRow = {
  id: string; type: "SALE" | "WANT"; author_id: string; status: string; title: string; body: string; photos: string;
  sale: string | null; want: string | null; views: number; price_dropped_at: number | null; deleted: number; hidden: number;
  created_at: number; updated_at: number; address?: string | null;
};
function toPost(r: PostRow): Post {
  const base = {
    id: r.id, authorId: r.author_id, title: r.title, body: r.body, photos: JSON.parse(r.photos || "[]") as Photo[], views: r.views,
    priceDroppedAt: opt(r.price_dropped_at), deleted: !!r.deleted, hidden: !!r.hidden, createdAt: r.created_at, updatedAt: r.updated_at,
  };
  return r.type === "SALE"
    ? ({ ...base, type: "SALE", status: r.status, sale: JSON.parse(r.sale!), privateAddress: r.address ?? "" } as Post)
    : ({ ...base, type: "WANT", status: r.status, want: JSON.parse(r.want!) } as Post);
}

export async function getPost(id: string, withAddress = false): Promise<Post | null> {
  const r = withAddress
    ? await first<PostRow>("SELECT p.*, l.address FROM posts p LEFT JOIN post_private_locations l ON l.post_id = p.id WHERE p.id = ?", id)
    : await first<PostRow>("SELECT * FROM posts WHERE id = ?", id);
  return r ? toPost(r) : null;
}
/** 목록 후보: 지우거나 숨기지 않은 글 전부 (MVP 규모라 나머지 필터는 서버 코드에서 한다) */
export async function listPosts(type: "SALE" | "WANT"): Promise<Post[]> {
  const rows = await all<PostRow>("SELECT * FROM posts WHERE type = ? AND deleted = 0 AND hidden = 0 ORDER BY created_at DESC LIMIT 1000", type);
  return rows.map(toPost);
}
export async function postsByAuthor(authorId: string): Promise<Post[]> {
  const rows = await all<PostRow>("SELECT * FROM posts WHERE author_id = ? AND deleted = 0 ORDER BY created_at DESC", authorId);
  return rows.map(toPost);
}
export async function getPosts(ids: string[]): Promise<Map<string, Post>> {
  const u = [...new Set(ids)];
  if (!u.length) return new Map();
  const rows = await all<PostRow>(`SELECT * FROM posts WHERE id IN (${marks(u.length)})`, ...u);
  return new Map(rows.map((r) => [r.id, toPost(r)]));
}
export async function insertPost(p: Post) {
  const stmts = [
    db().prepare("INSERT INTO posts (id, type, author_id, status, title, body, photos, sale, want) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(
      p.id, p.type, p.authorId, p.status, p.title, p.body, JSON.stringify(p.photos),
      p.type === "SALE" ? JSON.stringify(p.sale) : null, p.type === "WANT" ? JSON.stringify(p.want) : null,
    ),
  ];
  if (p.type === "SALE") stmts.push(db().prepare("INSERT INTO post_private_locations (post_id, address) VALUES (?, ?)").bind(p.id, p.privateAddress));
  await db().batch(stmts);
}
export async function updatePost(id: string, p: Partial<{ title: string; body: string; photos: Photo[]; sale: unknown; want: unknown; status: string; priceDroppedAt: number; deleted: boolean; hidden: boolean; privateAddress: string }>) {
  const set: string[] = ["updated_at = ?"];
  const args: unknown[] = [Date.now()];
  for (const k of ["title", "body", "status"] as const) if (k in p) { set.push(`${k} = ?`); args.push(p[k]); }
  for (const k of ["photos", "sale", "want"] as const) if (k in p) { set.push(`${k} = ?`); args.push(JSON.stringify(p[k])); }
  for (const k of ["deleted", "hidden"] as const) if (k in p) { set.push(`${k} = ?`); args.push(p[k] ? 1 : 0); }
  if (p.priceDroppedAt) { set.push("price_dropped_at = ?"); args.push(p.priceDroppedAt); }
  const stmts = [db().prepare(`UPDATE posts SET ${set.join(", ")} WHERE id = ?`).bind(...args, id)];
  if (p.privateAddress != null)
    stmts.push(db().prepare("INSERT INTO post_private_locations (post_id, address) VALUES (?, ?) ON CONFLICT (post_id) DO UPDATE SET address = excluded.address").bind(id, p.privateAddress));
  await db().batch(stmts);
}
export async function addView(id: string) {
  await run("UPDATE posts SET views = views + 1 WHERE id = ?", id);
}

/* ---------- 집계: 찜 수·채팅 수·내가 찜했는지 ---------- */
export async function postStats(postIds: string[], viewerId?: string) {
  const fav = new Map<string, number>();
  const chat = new Map<string, number>();
  const mine = new Set<string>();
  if (!postIds.length) return { fav, chat, mine };
  const [f, c] = await Promise.all([
    all<{ post_id: string; user_id: string }>(`SELECT post_id, user_id FROM favorites WHERE post_id IN (${marks(postIds.length)})`, ...postIds),
    all<{ post_id: string; n: number }>(`SELECT post_id, COUNT(*) AS n FROM chat_rooms WHERE post_id IN (${marks(postIds.length)}) GROUP BY post_id`, ...postIds),
  ]);
  for (const r of f) {
    fav.set(r.post_id, (fav.get(r.post_id) ?? 0) + 1);
    if (r.user_id === viewerId) mine.add(r.post_id);
  }
  for (const r of c) chat.set(r.post_id, r.n);
  return { fav, chat, mine };
}
export async function postCounts(authorIds: string[]): Promise<Map<string, number>> {
  const u = [...new Set(authorIds)];
  if (!u.length) return new Map();
  const rows = await all<{ author_id: string; n: number }>(`SELECT author_id, COUNT(*) AS n FROM posts WHERE deleted = 0 AND author_id IN (${marks(u.length)}) GROUP BY author_id`, ...u);
  return new Map(rows.map((r) => [r.author_id, r.n]));
}

/* ---------- favorites ---------- */
export async function setFavorite(userId: string, postId: string, on: boolean) {
  if (on) await run("INSERT OR IGNORE INTO favorites (user_id, post_id) VALUES (?, ?)", userId, postId);
  else await run("DELETE FROM favorites WHERE user_id = ? AND post_id = ?", userId, postId);
}
export async function favoritePostIds(userId: string): Promise<string[]> {
  const rows = await all<{ post_id: string }>("SELECT post_id FROM favorites WHERE user_id = ? ORDER BY created_at DESC", userId);
  return rows.map((r) => r.post_id);
}

/* ---------- blocks ---------- */
/** viewer가 차단했거나 viewer를 차단한 사람들 */
export async function blockedWith(userId: string): Promise<{ iBlocked: Set<string>; blockedMe: Set<string> }> {
  const rows = await all<{ blocker_id: string; blocked_id: string }>("SELECT blocker_id, blocked_id FROM blocks WHERE blocker_id = ? OR blocked_id = ?", userId, userId);
  const iBlocked = new Set<string>(), blockedMe = new Set<string>();
  for (const r of rows) {
    if (r.blocker_id === userId) iBlocked.add(r.blocked_id);
    else blockedMe.add(r.blocker_id);
  }
  return { iBlocked, blockedMe };
}
export async function setBlock(blocker: string, blocked: string, on: boolean) {
  if (on) await run("INSERT OR IGNORE INTO blocks (blocker_id, blocked_id) VALUES (?, ?)", blocker, blocked);
  else await run("DELETE FROM blocks WHERE blocker_id = ? AND blocked_id = ?", blocker, blocked);
}

/* ---------- chat ---------- */
type RoomRow = { id: string; post_id: string; buyer_id: string; seller_id: string; buyer_read_at: number | null; seller_read_at: number | null; created_at: number };
const toRoom = (r: RoomRow): ChatRoom => ({
  id: r.id, postId: r.post_id, buyerId: r.buyer_id, sellerId: r.seller_id, createdAt: r.created_at,
  lastReadAt: { [r.buyer_id]: r.buyer_read_at ?? 0, [r.seller_id]: r.seller_read_at ?? 0 },
});
type MsgRow = { id: string; room_id: string; sender_id: string; text: string | null; photos: string | null; transfer_warning: number; created_at: number };
const toMsg = (r: MsgRow): ChatMessage => ({
  id: r.id, roomId: r.room_id, senderId: r.sender_id, text: r.text ?? undefined, photos: r.photos ? JSON.parse(r.photos) : undefined,
  transferWarning: !!r.transfer_warning, createdAt: r.created_at,
});

export async function getRoom(id: string): Promise<ChatRoom | null> {
  const r = await first<RoomRow>("SELECT * FROM chat_rooms WHERE id = ?", id);
  return r ? toRoom(r) : null;
}
export async function findRoom(postId: string, buyerId: string): Promise<ChatRoom | null> {
  const r = await first<RoomRow>("SELECT * FROM chat_rooms WHERE post_id = ? AND buyer_id = ?", postId, buyerId);
  return r ? toRoom(r) : null;
}
export async function insertRoom(r: ChatRoom) {
  await run("INSERT INTO chat_rooms (id, post_id, buyer_id, seller_id) VALUES (?, ?, ?, ?)", r.id, r.postId, r.buyerId, r.sellerId);
}
export async function roomsForUser(userId: string): Promise<ChatRoom[]> {
  const rows = await all<RoomRow>("SELECT * FROM chat_rooms WHERE buyer_id = ? OR seller_id = ?", userId, userId);
  return rows.map(toRoom);
}
export async function markRead(room: ChatRoom, userId: string) {
  const col = room.buyerId === userId ? "buyer_read_at" : "seller_read_at";
  await run(`UPDATE chat_rooms SET ${col} = ? WHERE id = ?`, Date.now(), room.id);
}
export async function messages(roomIds: string[], afterMs = 0): Promise<ChatMessage[]> {
  if (!roomIds.length) return [];
  const rows = await all<MsgRow>(`SELECT * FROM chat_messages WHERE room_id IN (${marks(roomIds.length)}) AND created_at > ? ORDER BY created_at`, ...roomIds, afterMs);
  return rows.map(toMsg);
}
export async function insertMessage(m: Omit<ChatMessage, "createdAt">): Promise<ChatMessage> {
  const r = await first<MsgRow>(
    "INSERT INTO chat_messages (id, room_id, sender_id, text, photos, transfer_warning, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *",
    m.id, m.roomId, m.senderId, m.text ?? null, m.photos ? JSON.stringify(m.photos) : null, m.transferWarning ? 1 : 0, Date.now(),
  );
  return toMsg(r!);
}

/* ---------- reports ---------- */
export async function insertReport(r: { reporterId: string; postId?: string; roomId?: string; targetUserId?: string; reason: string; detail?: string }) {
  try {
    await run(
      "INSERT INTO reports (id, reporter_id, post_id, room_id, target_user_id, reason, detail) VALUES (?, ?, ?, ?, ?, ?, ?)",
      newId("rp"), r.reporterId, r.postId ?? null, r.roomId ?? null, r.targetUserId ?? null, r.reason, r.detail ?? null,
    );
  } catch (e) {
    if (String(e).includes("UNIQUE constraint failed")) return "DUPLICATE" as const;
    throw e;
  }
  return "OK" as const;
}
export async function reportCount(postId: string): Promise<number> {
  return (await first<{ n: number }>("SELECT COUNT(*) AS n FROM reports WHERE post_id = ?", postId))?.n ?? 0;
}

/* ---------- 사진: data URL이면 R2에 올리고 /api/photos/{key} 주소로 바꾼다 ---------- */
export const PHOTO_PREFIX = "/api/photos/";
export async function storePhoto(url: string, folder: string): Promise<string> {
  const m = /^data:(image\/(jpeg|png|webp));base64,(.+)$/.exec(url);
  if (!m) {
    if (url.startsWith("/demo/") || url.startsWith(PHOTO_PREFIX)) return url;
    throw new Error("지원하지 않는 사진 형식이에요");
  }
  const bytes = Buffer.from(m[3], "base64");
  if (bytes.length > 10 * 1024 * 1024) throw new Error("사진은 한 장에 10MB 이하만 올릴 수 있어요");
  const key = `${folder}/${crypto.randomUUID()}.${m[2] === "jpeg" ? "jpg" : m[2]}`;
  await photos().put(key, bytes, { httpMetadata: { contentType: m[1] } });
  return PHOTO_PREFIX + key;
}
export const storePhotos = (photos: Photo[], folder: string) =>
  Promise.all(photos.map(async (p) => ({ ...p, url: await storePhoto(p.url, folder) })));
