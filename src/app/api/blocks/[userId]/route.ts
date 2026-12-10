import { NextResponse } from "next/server";
import { fail, handle, requireUser } from "@/lib/server/auth";
import { getUser, setBlock } from "@/lib/server/repo";

type Ctx = { params: Promise<{ userId: string }> };

const toggle = (on: boolean) =>
  handle(async (_req: Request, { params }: Ctx) => {
    const g = await requireUser("browse");
    if ("error" in g) return g.error;
    const target = (await params).userId;
    if (target === g.user.id || !(await getUser(target))) return fail(400, "INVALID_TARGET", "차단할 수 없는 사용자예요");
    await setBlock(g.user.id, target, on);
    return NextResponse.json({ blocked: on });
  });
export const POST = toggle(true);
export const DELETE = toggle(false);
