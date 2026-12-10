import { NextResponse } from "next/server";
import { db, newId } from "@/lib/server/db";
import { canBrowse, currentUser, fail, levelOf, requireUser } from "@/lib/server/auth";
import { parseListQuery, queryPosts, toPublic } from "@/lib/server/posts";
import { validateSale, validateWant, type SaleInput, type WantInput } from "@/lib/server/validate";
import { SALE_LIMIT } from "@/lib/constants";
import type { Post } from "@/lib/types";

const PAGE = 20;

// 목록은 누구나. 검색·필터·정렬은 인증 회원만 적용한다 (API 설계서 4.2)
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const user = await currentUser();
  const allow = canBrowse(levelOf(user));
  const all = queryPosts(parseListQuery(sp), user?.id, allow);
  const offset = Number(sp.get("cursor") ?? 0);
  const page = all.slice(offset, offset + PAGE).map((p) => toPublic(p, user?.id));
  return NextResponse.json({
    posts: page,
    total: all.length,
    nextCursor: offset + PAGE < all.length ? String(offset + PAGE) : null,
    filtersApplied: allow,
  });
}

export async function POST(req: Request) {
  const g = await requireUser("member");
  if ("error" in g) return g.error;
  const d = db();
  const input = (await req.json()) as ({ type: "SALE" } & SaleInput) | ({ type: "WANT" } & WantInput);
  const now = Date.now();
  const mine = [...d.posts.values()].filter((p) => p.authorId === g.user.id && !p.deleted);
  let post: Post;
  if (input.type === "SALE") {
    const errors = validateSale(input);
    if (Object.keys(errors).length) return NextResponse.json({ code: "VALIDATION", message: "빠진 항목이 있어요", errors }, { status: 400 });
    if (mine.filter((p) => p.type === "SALE" && p.status !== "DONE").length >= SALE_LIMIT)
      return fail(409, "SALE_LIMIT", `공개 중인 판매 글은 ${SALE_LIMIT}건까지 올릴 수 있어요. 거래완료로 바꾸거나 지운 뒤 올려 주세요`);
    post = { id: newId("p"), type: "SALE", authorId: g.user.id, status: "AVAILABLE", title: input.title.trim(), body: input.body, photos: input.photos, sale: input.sale, privateAddress: input.privateAddress, createdAt: now, updatedAt: now, views: 0 };
  } else {
    const errors = validateWant(input);
    if (Object.keys(errors).length) return NextResponse.json({ code: "VALIDATION", message: "빠진 항목이 있어요", errors }, { status: 400 });
    if (mine.some((p) => p.type === "WANT" && p.status === "SEEKING"))
      return fail(409, "WANT_LIMIT", "구하는 중인 구함 글은 1건까지 올릴 수 있어요");
    post = { id: newId("w"), type: "WANT", authorId: g.user.id, status: "SEEKING", title: input.title.trim(), body: input.body, photos: input.photos, want: input.want, createdAt: now, updatedAt: now, views: 0 };
  }
  d.posts.set(post.id, post);
  return NextResponse.json({ id: post.id }, { status: 201 });
}
