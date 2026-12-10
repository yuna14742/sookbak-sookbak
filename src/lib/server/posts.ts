import "server-only";
import { levelOf } from "./auth";
import { blockedWith, getUsers, listPosts, postCounts, postStats } from "./repo";
import type { Post, PublicPost, SalePost, User } from "../types";

const DAY = 24 * 3600_000;

/** 화면으로 보낼 글들. 정확한 주소는 빼고 찜·채팅 수와 작성자 정보를 붙인다 (ADR-005) */
export async function toPublicMany(posts: Post[], viewerId?: string): Promise<PublicPost[]> {
  const ids = posts.map((p) => p.id);
  const authorIds = posts.map((p) => p.authorId);
  const [stats, authors, counts] = await Promise.all([postStats(ids, viewerId), getUsers(authorIds), postCounts(authorIds)]);
  return posts.map((p) => {
    let rest: Omit<SalePost, "privateAddress"> | Post = p;
    if (p.type === "SALE") {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { privateAddress, ...r } = p;
      rest = r;
    }
    const a = authors.get(p.authorId)!;
    return {
      ...(rest as PublicPost),
      favoriteCount: stats.fav.get(p.id) ?? 0,
      chatCount: stats.chat.get(p.id) ?? 0,
      favorited: stats.mine.has(p.id),
      isMine: viewerId === p.authorId,
      author: { id: a.id, nickname: a.nickname, verified: !!a.verifiedAt, joinedAt: a.createdAt, postCount: counts.get(a.id) ?? 0 },
    };
  });
}
export const toPublic = async (p: Post, viewerId?: string) => (await toPublicMany([p], viewerId))[0];

/** 목록에 보여도 되는 글인지: 작성자 권한 제한·완료 30일·차단 제외 (삭제·숨김은 쿼리에서 뺌) */
export function isListed(p: Post, author: User | undefined, blocked: Set<string>): boolean {
  if (p.deleted || p.hidden) return false;
  if (!author || levelOf(author) !== "MEMBER") return false; // 재인증 기한이 지나면 비공개 (PRD 7.1)
  if ((p.status === "DONE" || p.status === "FOUND") && Date.now() - p.updatedAt > 30 * DAY) return false;
  return !blocked.has(p.authorId);
}

export async function blockedSet(viewerId?: string): Promise<Set<string>> {
  if (!viewerId) return new Set();
  const b = await blockedWith(viewerId);
  return new Set([...b.iBlocked, ...b.blockedMe]);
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

export async function queryPosts(q: ListQuery, viewerId?: string, allowFilters = false): Promise<Post[]> {
  const done = (p: Post) => p.status === "DONE" || p.status === "FOUND";
  const [all, blocked] = await Promise.all([listPosts(q.type), blockedSet(viewerId)]);
  const authors = await getUsers(all.map((p) => p.authorId));
  let list = all.filter((p) => isListed(p, authors.get(p.authorId), blocked));
  if (q.cat) list = list.filter((p) => (p.type === "SALE" ? p.sale.category === q.cat : p.want.categories.includes(q.cat as never)));

  if (allowFilters) {
    if (q.q) {
      const k = q.q.trim().toLowerCase();
      list = list.filter((p) => [p.title, p.body, p.type === "SALE" ? p.sale.neighborhood : p.want.neighborhoods.join(" ")].join(" ").toLowerCase().includes(k));
    }
    if (q.landmarks?.length)
      list = list.filter((p) => (p.type === "SALE" ? q.landmarks!.includes(p.sale.landmark) : p.want.landmarks.some((l) => q.landmarks!.includes(l))));
    if (q.nbs?.length)
      list = list.filter((p) => (p.type === "SALE" ? q.nbs!.includes(p.sale.neighborhood) : p.want.neighborhoods.some((n) => q.nbs!.includes(n))));
    if (q.available) list = list.filter((p) => !done(p));
    if (q.type === "SALE") {
      let out = list as SalePost[];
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
  const favs = sort === "fav" ? (await postStats(list.map((p) => p.id))).fav : new Map<string, number>();
  list.sort((a, b) => {
    // 거래완료 글은 목록 아래로 (PRD 7.2)
    if (done(a) !== done(b)) return done(a) ? 1 : -1;
    if (sort === "price") return comparablePrice(a) - comparablePrice(b);
    if (sort === "fav") return (favs.get(b.id) ?? 0) - (favs.get(a.id) ?? 0);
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
