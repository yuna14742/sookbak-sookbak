import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { fail, requireUser } from "@/lib/server/auth";

const SALE = ["AVAILABLE", "RESERVED", "DONE"];
const WANT = ["SEEKING", "FOUND"];

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireUser("login");
  if ("error" in g) return g.error;
  const p = db().posts.get((await params).id);
  if (!p || p.deleted) return fail(404, "NOT_FOUND", "글을 찾을 수 없어요");
  if (p.authorId !== g.user.id) return fail(403, "FORBIDDEN", "내 글만 바꿀 수 있어요");
  const { status } = (await req.json()) as { status: string };
  if (!(p.type === "SALE" ? SALE : WANT).includes(status)) return fail(400, "INVALID_STATUS", "바꿀 수 없는 상태예요");
  (p as { status: string }).status = status;
  p.updatedAt = Date.now();
  return NextResponse.json({ status });
}
