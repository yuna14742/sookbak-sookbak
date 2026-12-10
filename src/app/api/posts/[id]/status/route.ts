import { NextResponse } from "next/server";
import { fail, handle, requireUser } from "@/lib/server/auth";
import { getPost, updatePost } from "@/lib/server/repo";

const SALE = ["AVAILABLE", "RESERVED", "DONE"];
const WANT = ["SEEKING", "FOUND"];

export const PATCH = handle(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const g = await requireUser("browse");
  if ("error" in g) return g.error;
  const p = await getPost((await params).id);
  if (!p || p.deleted) return fail(404, "NOT_FOUND", "글을 찾을 수 없어요");
  if (p.authorId !== g.user.id) return fail(403, "FORBIDDEN", "내 글만 바꿀 수 있어요");
  const { status } = (await req.json()) as { status: string };
  if (!(p.type === "SALE" ? SALE : WANT).includes(status)) return fail(400, "INVALID_STATUS", "바꿀 수 없는 상태예요");
  await updatePost(p.id, { status });
  return NextResponse.json({ status });
});
