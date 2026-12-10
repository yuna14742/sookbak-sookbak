import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { SID, sid } from "@/lib/server/auth";

export async function POST() {
  const s = await sid();
  if (s) db().sessions.delete(s);
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SID);
  return res;
}
