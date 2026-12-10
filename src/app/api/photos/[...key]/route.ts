import { photos } from "@/lib/server/d1";

// R2에 올린 사진을 내려준다. 사진 키는 추측할 수 없는 UUID라 공개로 둔다.
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const obj = await photos().get(key.join("/"));
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, {
    headers: {
      "Content-Type": obj.httpMetadata?.contentType ?? "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
