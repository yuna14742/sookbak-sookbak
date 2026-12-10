import { NextResponse } from "next/server";
import { handle, requireUser } from "@/lib/server/auth";
import { toPublicMany } from "@/lib/server/posts";
import { favoritePostIds, getPosts } from "@/lib/server/repo";

// 최근 찜 먼저. 지워진 글은 빼고, 거래완료 글은 화면에서 흐리게 보인다
export const GET = handle(async () => {
  const g = await requireUser("browse");
  if ("error" in g) return g.error;
  const ids = await favoritePostIds(g.user.id);
  const map = await getPosts(ids);
  const posts = ids.map((id) => map.get(id)).filter((p) => p && !p.deleted && !p.hidden);
  return NextResponse.json({ posts: await toPublicMany(posts as never, g.user.id) });
});
