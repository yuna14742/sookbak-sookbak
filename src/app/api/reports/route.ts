import { NextResponse } from "next/server";
import { fail, handle, requireUser } from "@/lib/server/auth";
import { getPost, getRoom, insertReport, reportCount, updatePost } from "@/lib/server/repo";
import { REPORT_REASONS } from "@/lib/constants";

// 신고 3건이 쌓이면 글을 자동으로 숨기고 관리자가 검토한다 (PRD 7.9)
export const POST = handle(async (req: Request) => {
  const g = await requireUser("browse");
  if ("error" in g) return g.error;
  const { postId, roomId, reason, detail } = (await req.json()) as { postId?: string; roomId?: string; reason: string; detail?: string };
  if (!(REPORT_REASONS as readonly string[]).includes(reason)) return fail(400, "INVALID_REASON", "신고 사유를 골라 주세요");
  let targetUserId: string | undefined;
  if (postId) {
    const p = await getPost(postId);
    if (!p) return fail(404, "NOT_FOUND", "글을 찾을 수 없어요");
    targetUserId = p.authorId;
  } else if (roomId) {
    const r = await getRoom(roomId);
    if (!r || (r.buyerId !== g.user.id && r.sellerId !== g.user.id)) return fail(404, "NOT_FOUND", "채팅방을 찾을 수 없어요");
    targetUserId = r.buyerId === g.user.id ? r.sellerId : r.buyerId;
  } else return fail(400, "NO_TARGET", "신고 대상이 없어요");
  const r = await insertReport({ reporterId: g.user.id, postId, roomId, targetUserId, reason, detail });
  if (r === "DUPLICATE") return fail(409, "ALREADY_REPORTED", "이미 신고한 글이에요");
  if (postId && (await reportCount(postId)) >= 3) await updatePost(postId, { hidden: true });
  return NextResponse.json({ ok: true }, { status: 201 });
});
