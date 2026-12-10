import { db } from "./db";
import { levelOf } from "./auth";
import type { Post, PublicPost, PublicUser, SalePost, User } from "../types";

const DAY = 24 * 3600_000;

export function publicUser(u: User): PublicUser {
  const postCount = [...db().posts.values()].filter((p) => p.authorId === u.id && !p.deleted).length;
  return { id: u.id, nickname: u.nickname, verified: !!u.verifiedAt, joinedAt: u.createdAt, postCount };
}

export function toPublic(p: Post, viewerId?: string): PublicPost {
  const d = db();
  let favoriteCount = 0;
  for (const f of d.favorites) if (f.endsWith(`:${p.id}`)) favoriteCount++;
  const chatCount = [...d.rooms.values()].filter((r) => r.postId === p.id).length;
  const author = d.users.get(p.authorId)!;
  // 정확한 주소는 응답에 넣지 않는다 (ADR-005)
  let rest: Omit<SalePost, "privateAddress"> | Post = p;
  if (p.type === "SALE") {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { privateAddress, ...r } = p;
    rest = r;
  }
  return {
    ...(rest as PublicPost),
    favoriteCount,
    chatCount,
    favorited: viewerId ? d.favorites.has(`${viewerId}:${p.id}`) : false,
    isMine: viewerId === p.authorId,
    author: publicUser(author),
  };
}

/** 목록에 보여도 되는 글인지: 삭제·숨김·작성자 권한 제한·완료 30일·차단 제외 */
export function isListed(p: Post, viewerId?: string): boolean {
  if (p.deleted || p.hidden) return false;
  const author = db().users.get(p.authorId);
  if (!author || levelOf(author) !== "MEMBER") return false; // 재인증 기한이 지나면 비공개 (PRD 7.1)
  if ((p.status === "DONE" || p.status === "FOUND") && Date.now() - p.updatedAt > 30 * DAY) return false;
  if (viewerId && (db().blocks.has(`${viewerId}:${p.authorId}`) || db().blocks.has(`${p.authorId}:${viewerId}`))) return false;
  return true;
}

export interface ListQuery {
  type: "SALE" | "WANT";
  cat?: string;
  sort?: "latest" | "price" | "fav";
  q?: string;
  landmarks?: string[];
  nbs?: string[];
  priceTypes?: string[];
  maxDeposit?: number;
  maxRent?: number;
  withMaintenance?: boolean;
  women?: boolean;
  available?: boolean;
  moveBy?: string;
}

function comparablePrice(p: Post): number {
  if (p.type !== "SALE") return p.want.maxMonthly ?? Infinity;
  const s = p.sale;
  if (s.priceType === "JEONSE") return 1e6 + (s.jeonse ?? 0);
  if (s.priceType === "STAY_NIGHT") return (s.stayPrice ?? 0) * 30;
  if (s.priceType === "STAY_WEEK") return (s.stayPrice ?? 0) * 4;
  if (s.priceType === "WEEKLY") return (s.rent ?? 0) * 4;
  return s.rent ?? 0;
}

export function queryPosts(q: ListQuery, viewerId?: string, allowFilters = false): Post[] {
  const done = (p: Post) => p.status === "DONE" || p.status === "FOUND";
  let list = [...db().posts.values()].filter((p) => p.type === q.type && isListed(p, viewerId));
  if (q.cat) list = list.filter((p) => (p.type === "SALE" ? p.sale.category === q.cat : p.want.categories.includes(q.cat as never)));

  if (allowFilters) {
    if (q.q) {
      const k = q.q.trim().toLowerCase();
      list = list.filter((p) => {
        const hay = [p.title, p.body, p.type === "SALE" ? p.sale.neighborhood : p.want.neighborhoods.join(" ")].join(" ").toLowerCase();
        return hay.includes(k);
      });
    }
    if (q.landmarks?.length)
      list = list.filter((p) => (p.type === "SALE" ? q.landmarks!.includes(p.sale.landmark) : p.want.landmarks.some((l) => q.landmarks!.includes(l))));
    if (q.nbs?.length)
      list = list.filter((p) => (p.type === "SALE" ? q.nbs!.includes(p.sale.neighborhood) : p.want.neighborhoods.some((n) => q.nbs!.includes(n))));
    if (q.available) list = list.filter((p) => !done(p));
    if (q.type === "SALE") {
      const sales = list as SalePost[];
      let out = sales;
      if (q.women) out = out.filter((p) => p.sale.womenOnly);
      if (q.priceTypes?.length) out = out.filter((p) => q.priceTypes!.includes(p.sale.priceType === "JEONSE" ? "JEONSE" : "MONTHLY"));
      if (q.maxDeposit != null) out = out.filter((p) => (p.sale.priceType === "JEONSE" ? (p.sale.jeonse ?? 0) : (p.sale.deposit ?? 0)) <= q.maxDeposit!);
      if (q.maxRent != null)
        out = out.filter((p) => {
          if (p.sale.priceType === "JEONSE") return true;
          const rent = p.sale.rent ?? p.sale.stayPrice ?? 0;
          return rent + (q.withMaintenance ? (p.sale.maintenance ?? 0) : 0) <= q.maxRent!;
        });
      if (q.moveBy) out = out.filter((p) => p.sale.moveIn === "NOW" || p.sale.moveIn <= q.moveBy!);
      list = out;
    }
  }

  const sort = allowFilters ? (q.sort ?? "latest") : "latest";
  const favCount = (p: Post) => [...db().favorites].filter((f) => f.endsWith(`:${p.id}`)).length;
  list.sort((a, b) => {
    // 거래완료 글은 목록 아래로 (PRD 7.2)
    if (done(a) !== done(b)) return done(a) ? 1 : -1;
    if (sort === "price") return comparablePrice(a) - comparablePrice(b);
    if (sort === "fav") return favCount(b) - favCount(a);
    return b.createdAt - a.createdAt;
  });
  return list;
}

export function parseListQuery(sp: URLSearchParams): ListQuery {
  const arr = (k: string) => (sp.get(k) ? sp.get(k)!.split(",").filter(Boolean) : undefined);
  const num = (k: string) => (sp.get(k) ? Number(sp.get(k)) : undefined);
  return {
    type: sp.get("type") === "WANT" ? "WANT" : "SALE",
    cat: sp.get("cat") || undefined,
    sort: (sp.get("sort") as ListQuery["sort"]) || undefined,
    q: sp.get("q") || undefined,
    landmarks: arr("lm"),
    nbs: arr("nb"),
    priceTypes: arr("pt"),
    maxDeposit: num("dep"),
    maxRent: num("rent"),
    withMaintenance: sp.get("mf") === "1",
    women: sp.get("women") === "1",
    available: sp.get("avail") === "1",
    moveBy: sp.get("moveBy") || undefined,
  };
}
