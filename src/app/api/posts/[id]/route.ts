import { NextResponse } from "next/server";
import { fail, handle, requireUser } from "@/lib/server/auth";
import { blockedSet, isListed, toPublic } from "@/lib/server/posts";
import { addView, getPost, getUser, storePhotos, updatePost } from "@/lib/server/repo";
import { validateSale, validateWant, type SaleInput, type WantInput } from "@/lib/validate";
import { monthlyCost } from "@/lib/format";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const g = await requireUser("browse");
  if ("error" in g) return g.error;
  const p = await getPost((await params).id, true);
  const mine = p?.authorId === g.user.id;
  if (!p || p.deleted || (!mine && !isListed(p, (await getUser(p.authorId)) ?? undefined, await blockedSet(g.user.id))))
    return fail(404, "NOT_FOUND", "글이 지워졌거나 볼 수 없어요");
  if (!mine) await addView(p.id, p.views);
  const body: Record<string, unknown> = { post: await toPublic(p, g.user.id) };
  if (p.type === "SALE" && mine) body.privateAddress = p.privateAddress; // 수정 화면용, 본인만
  return NextResponse.json(body);
});

export const PATCH = handle(async (req: Request, { params }: Ctx) => {
  const g = await requireUser("member");
  if ("error" in g) return g.error;
  const p = await getPost((await params).id);
  if (!p || p.deleted) return fail(404, "NOT_FOUND", "글을 찾을 수 없어요");
  if (p.authorId !== g.user.id) return fail(403, "FORBIDDEN", "내 글만 고칠 수 있어요");
  const input = await req.json();
  if (p.type === "SALE") {
    const i = input as SaleInput;
    const errors = validateSale(i);
    if (Object.keys(errors).length) return NextResponse.json({ code: "VALIDATION", message: "빠진 항목이 있어요", errors }, { status: 400 });
    const before = monthlyCost(p.sale) ?? p.sale.stayPrice ?? p.sale.jeonse ?? 0;
    const after = monthlyCost(i.sale) ?? i.sale.stayPrice ?? i.sale.jeonse ?? 0;
    const dropped = i.sale.priceType === p.sale.priceType && after < before; // "가격 인하" 3일
    await updatePost(p.id, { title: i.title.trim(), body: i.body, photos: await storePhotos(i.photos, `posts/${p.id}`), sale: i.sale, privateAddress: i.privateAddress, ...(dropped ? { priceDroppedAt: Date.now() } : {}) });
  } else {
    const i = input as WantInput;
    const errors = validateWant(i);
    if (Object.keys(errors).length) return NextResponse.json({ code: "VALIDATION", message: "빠진 항목이 있어요", errors }, { status: 400 });
    await updatePost(p.id, { title: i.title.trim(), body: i.body, photos: await storePhotos(i.photos, `posts/${p.id}`), want: i.want });
  }
  return NextResponse.json({ id: p.id });
});

export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  const g = await requireUser("browse");
  if ("error" in g) return g.error;
  const p = await getPost((await params).id);
  if (!p || p.deleted) return fail(404, "NOT_FOUND", "글을 찾을 수 없어요");
  if (p.authorId !== g.user.id) return fail(403, "FORBIDDEN", "내 글만 지울 수 있어요");
  await updatePost(p.id, { deleted: true });
  return NextResponse.json({ ok: true });
});
