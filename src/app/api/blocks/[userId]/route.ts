import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { fail, requireUser } from "@/lib/server/auth";

type Ctx = { params: Promise<{ userId: string }> };

async function setBlock(on: boolean, { params }: Ctx) {
  const g = await requireUser("browse");
  if ("error" in g) return g.error;
  const target = (await params).userId;
  if (target === g.user.id || !db().users.has(target)) return fail(400, "INVALID_TARGET", "차단할 수 없는 사용자예요");
  const key = `${g.user.id}:${target}`;
  if (on) db().blocks.add(key);
  else db().blocks.delete(key);
  return NextResponse.json({ blocked: on });
}
export const POST = (_: Request, ctx: Ctx) => setBlock(true, ctx);
export const DELETE = (_: Request, ctx: Ctx) => setBlock(false, ctx);
