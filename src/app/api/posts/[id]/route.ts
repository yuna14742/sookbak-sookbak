import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { fail, requireUser } from "@/lib/server/auth";
import { isListed, toPublic } from "@/lib/server/posts";
import { validateSale, validateWant, type SaleInput, type WantInput } from "@/lib/server/validate";
import { monthlyCost } from "@/lib/format";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const g = await requireUser("browse");
  if ("error" in g) return g.error;
  const p = db().posts.get((await params).id);
  if (!p || (!isListed(p, g.user.id) && p.authorId !== g.user.id)) return fail(404, "NOT_FOUND", "글이 지워졌거나 볼 수 없어요");
  if (p.authorId !== g.user.id) p.views += 1;
  const body: Record<string, unknown> = { post: toPublic(p, g.user.id) };
  if (p.type === "SALE" && p.authorId === g.user.id) body.privateAddress = p.privateAddress; // 수정 화면용, 본인만
  return NextResponse.json(body);
}

export async function PATCH(req: Request, { params }: Ctx) {
  const g = await requireUser("member");
  if ("error" in g) return g.error;
  const p = db().posts.get((await params).id);
  if (!p || p.deleted) return fail(404, "NOT_FOUND", "글을 찾을 수 없어요");
  if (p.authorId !== g.user.id) return fail(403, "FORBIDDEN", "내 글만 고칠 수 있어요");
  const input = await req.json();
  if (p.type === "SALE") {
    const i = input as SaleInput;
    const errors = validateSale(i);
    if (Object.keys(errors).length) return NextResponse.json({ code: "VALIDATION", message: "빠진 항목이 있어요", errors }, { status: 400 });
    const before = monthlyCost(p.sale) ?? p.sale.stayPrice ?? p.sale.jeonse ?? 0;
    const after = monthlyCost(i.sale) ?? i.sale.stayPrice ?? i.sale.jeonse ?? 0;
    if (i.sale.priceType === p.sale.priceType && after < before) p.priceDroppedAt = Date.now(); // "가격 인하" 3일
    Object.assign(p, { title: i.title.trim(), body: i.body, photos: i.photos, sale: i.sale, privateAddress: i.privateAddress });
  } else {
    const i = input as WantInput;
    const errors = validateWant(i);
    if (Object.keys(errors).length) return NextResponse.json({ code: "VALIDATION", message: "빠진 항목이 있어요", errors }, { status: 400 });
    Object.assign(p, { title: i.title.trim(), body: i.body, photos: i.photos, want: i.want });
  }
  p.updatedAt = Date.now();
  return NextResponse.json({ id: p.id });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const g = await requireUser("login");
  if ("error" in g) return g.error;
  const p = db().posts.get((await params).id);
  if (!p || p.deleted) return fail(404, "NOT_FOUND", "글을 찾을 수 없어요");
  if (p.authorId !== g.user.id) return fail(403, "FORBIDDEN", "내 글만 지울 수 있어요");
  p.deleted = true;
  return NextResponse.json({ ok: true });
}
