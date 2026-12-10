import { NextResponse } from "next/server";
import { db, newId } from "@/lib/server/db";
import { fail, requireUser } from "@/lib/server/auth";
import { REPORT_REASONS } from "@/lib/constants";

// 신고 3건이 쌓이면 글을 자동으로 숨기고 관리자가 검토한다 (PRD 7.9)
export async function POST(req: Request) {
  const g = await requireUser("browse");
  if ("error" in g) return g.error;
  const d = db();
  const { postId, roomId, reason, detail } = (await req.json()) as { postId?: string; roomId?: string; reason: string; detail?: string };
  if (!(REPORT_REASONS as readonly string[]).includes(reason)) return fail(400, "INVALID_REASON", "신고 사유를 골라 주세요");
  let targetUserId: string | undefined;
  if (postId) {
    const p = d.posts.get(postId);
    if (!p) return fail(404, "NOT_FOUND", "글을 찾을 수 없어요");
    if (d.reports.some((r) => r.postId === postId && r.reporterId === g.user.id)) return fail(409, "ALREADY_REPORTED", "이미 신고한 글이에요");
    targetUserId = p.authorId;
  } else if (roomId) {
    const r = d.rooms.get(roomId);
    if (!r || (r.buyerId !== g.user.id && r.sellerId !== g.user.id)) return fail(404, "NOT_FOUND", "채팅방을 찾을 수 없어요");
    targetUserId = r.buyerId === g.user.id ? r.sellerId : r.buyerId;
  } else return fail(400, "NO_TARGET", "신고 대상이 없어요");
  d.reports.push({ id: newId("rp"), reporterId: g.user.id, postId, roomId, targetUserId, reason, detail, createdAt: Date.now() });
  if (postId && d.reports.filter((r) => r.postId === postId).length >= 3) d.posts.get(postId)!.hidden = true;
  return NextResponse.json({ ok: true }, { status: 201 });
}
