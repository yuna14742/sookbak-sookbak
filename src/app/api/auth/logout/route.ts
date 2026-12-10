import { NextResponse } from "next/server";
import { SID, handle, sid } from "@/lib/server/auth";
import { deleteSession } from "@/lib/server/repo";

export const POST = handle(async () => {
  const s = await sid();
  if (s) await deleteSession(s);
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SID);
  return res;
});
