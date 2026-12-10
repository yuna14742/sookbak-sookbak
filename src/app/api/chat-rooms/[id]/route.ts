import { NextResponse } from "next/server";
import { fail, handle, requireUser } from "@/lib/server/auth";
import { roomSummaries } from "@/lib/server/chat";
import { getRoom } from "@/lib/server/repo";

export const GET = handle(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const g = await requireUser("browse");
  if ("error" in g) return g.error;
  const r = await getRoom((await params).id);
  if (!r || (r.buyerId !== g.user.id && r.sellerId !== g.user.id)) return fail(404, "NOT_FOUND", "채팅방을 찾을 수 없어요");
  return NextResponse.json({ room: (await roomSummaries([r], g.user.id))[0] });
});
