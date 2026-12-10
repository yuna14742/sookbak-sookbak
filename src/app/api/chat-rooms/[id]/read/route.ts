import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { fail, requireUser } from "@/lib/server/auth";

export async function PATCH(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireUser("browse");
  if ("error" in g) return g.error;
  const r = db().rooms.get((await params).id);
  if (!r || (r.buyerId !== g.user.id && r.sellerId !== g.user.id)) return fail(404, "NOT_FOUND", "채팅방을 찾을 수 없어요");
  r.lastReadAt[g.user.id] = Date.now();
  return NextResponse.json({ ok: true });
}
