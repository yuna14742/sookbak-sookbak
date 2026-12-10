import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { fail, requireUser } from "@/lib/server/auth";

type Ctx = { params: Promise<{ id: string }> };

async function toggle(on: boolean, { params }: Ctx) {
  const g = await requireUser("browse");
  if ("error" in g) return g.error;
  const id = (await params).id;
  const d = db();
  if (!d.posts.get(id)) return fail(404, "NOT_FOUND", "글을 찾을 수 없어요");
  const key = `${g.user.id}:${id}`;
  if (on) d.favorites.add(key);
  else d.favorites.delete(key);
  return NextResponse.json({ favorited: on });
}
export const PUT = (_: Request, ctx: Ctx) => toggle(true, ctx);
export const DELETE = (_: Request, ctx: Ctx) => toggle(false, ctx);
