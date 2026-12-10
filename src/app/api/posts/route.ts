import { NextResponse } from "next/server";
import { currentUser, fail, handle, levelOf, requireUser } from "@/lib/server/auth";
import { parseListQuery, queryPosts, toPublicMany } from "@/lib/server/posts";
import { insertPost, newId, postsByAuthor, storePhotos } from "@/lib/server/repo";
import { validateSale, validateWant, type SaleInput, type WantInput } from "@/lib/validate";
import { SALE_LIMIT } from "@/lib/constants";
import type { Post } from "@/lib/types";

const PAGE = 20;

// 목록은 누구나. 검색·필터·정렬은 로그인한 숙대생만 적용한다 (API 설계서 4.2)
export const GET = handle(async (req: Request) => {
  const sp = new URL(req.url).searchParams;
  const user = await currentUser();
  const allow = levelOf(user) !== "GUEST";
  const all = await queryPosts(parseListQuery(sp), user?.id, allow);
  const offset = Number(sp.get("cursor") ?? 0);
  const page = await toPublicMany(all.slice(offset, offset + PAGE), user?.id);
  return NextResponse.json({ posts: page, total: all.length, nextCursor: offset + PAGE < all.length ? String(offset + PAGE) : null, filtersApplied: allow });
});

export const POST = handle(async (req: Request) => {
  const g = await requireUser("member");
  if ("error" in g) return g.error;
  const input = (await req.json()) as ({ type: "SALE" } & SaleInput) | ({ type: "WANT" } & WantInput);
  const mine = await postsByAuthor(g.user.id);
  const id = newId(input.type === "SALE" ? "p" : "w");
  let post: Post;
  if (input.type === "SALE") {
    const errors = validateSale(input);
    if (Object.keys(errors).length) return NextResponse.json({ code: "VALIDATION", message: "빠진 항목이 있어요", errors }, { status: 400 });
    if (mine.filter((p) => p.type === "SALE" && p.status !== "DONE").length >= SALE_LIMIT)
      return fail(409, "SALE_LIMIT", `공개 중인 판매 글은 ${SALE_LIMIT}건까지 올릴 수 있어요. 거래완료로 바꾸거나 지운 뒤 올려 주세요`);
    const photos = await storePhotos(input.photos, `posts/${id}`);
    post = { id, type: "SALE", authorId: g.user.id, status: "AVAILABLE", title: input.title.trim(), body: input.body, photos, sale: input.sale, privateAddress: input.privateAddress, createdAt: 0, updatedAt: 0, views: 0 };
  } else {
    const errors = validateWant(input);
    if (Object.keys(errors).length) return NextResponse.json({ code: "VALIDATION", message: "빠진 항목이 있어요", errors }, { status: 400 });
    if (mine.some((p) => p.type === "WANT" && p.status === "SEEKING")) return fail(409, "WANT_LIMIT", "구하는 중인 구함 글은 1건까지 올릴 수 있어요");
    const photos = await storePhotos(input.photos, `posts/${id}`);
    post = { id, type: "WANT", authorId: g.user.id, status: "SEEKING", title: input.title.trim(), body: input.body, photos, want: input.want, createdAt: 0, updatedAt: 0, views: 0 };
  }
  await insertPost(post);
  return NextResponse.json({ id }, { status: 201 });
});
