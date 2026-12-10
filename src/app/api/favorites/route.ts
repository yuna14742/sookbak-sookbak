import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { toPublic } from "@/lib/server/posts";

// 찜한 순서(최근 찜 먼저). 지워진 글은 빼고, 거래완료 글은 화면에서 흐리게 보인다
export async function GET() {
  const g = await requireUser("browse");
  if ("error" in g) return g.error;
  const d = db();
  const ids = [...d.favorites].filter((f) => f.startsWith(`${g.user.id}:`)).map((f) => f.split(":")[1]).reverse();
  const posts = ids.map((id) => d.posts.get(id)).filter((p) => p && !p.deleted).map((p) => toPublic(p!, g.user.id));
  return NextResponse.json({ posts });
}
