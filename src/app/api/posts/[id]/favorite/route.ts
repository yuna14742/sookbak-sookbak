import { NextResponse } from "next/server";
import { fail, handle, requireUser } from "@/lib/server/auth";
import { getPost, setFavorite } from "@/lib/server/repo";

type Ctx = { params: Promise<{ id: string }> };

const toggle = (on: boolean) =>
  handle(async (_req: Request, { params }: Ctx) => {
    const g = await requireUser("browse");
    if ("error" in g) return g.error;
    const id = (await params).id;
    if (!(await getPost(id))) return fail(404, "NOT_FOUND", "글을 찾을 수 없어요");
    await setFavorite(g.user.id, id, on);
    return NextResponse.json({ favorited: on });
  });
export const PUT = toggle(true);
export const DELETE = toggle(false);
