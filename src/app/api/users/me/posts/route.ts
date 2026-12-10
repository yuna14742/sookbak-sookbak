import { NextResponse } from "next/server";
import { handle, requireUser } from "@/lib/server/auth";
import { toPublicMany } from "@/lib/server/posts";
import { postsByAuthor } from "@/lib/server/repo";

export const GET = handle(async () => {
  const g = await requireUser("browse");
  if ("error" in g) return g.error;
  return NextResponse.json({ posts: await toPublicMany(await postsByAuthor(g.user.id), g.user.id) });
});
