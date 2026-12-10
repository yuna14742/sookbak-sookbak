import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { toPublic } from "@/lib/server/posts";

export async function GET() {
  const g = await requireUser("login");
  if ("error" in g) return g.error;
  const posts = [...db().posts.values()]
    .filter((p) => p.authorId === g.user.id && !p.deleted)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((p) => toPublic(p, g.user.id));
  return NextResponse.json({ posts });
}
