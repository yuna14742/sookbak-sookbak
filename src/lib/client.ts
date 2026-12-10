"use client";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public errors?: Record<string, string>,
  ) {
    super(message);
  }
}

export async function api<T = unknown>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: init?.method ?? "GET",
    headers: init?.body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  // Workers 타입에서는 res.json()이 unknown이라 오류 응답 모양을 적어 둔다
  const data = (await res.json().catch(() => ({}))) as { code?: string; message?: string; errors?: Record<string, string> };
  if (!res.ok) throw new ApiError(res.status, data.code ?? "ERROR", data.message ?? "잠시 후 다시 시도해 주세요", data.errors);
  return data as T;
}

/** 사진을 긴 변 1280px JPEG로 줄여 data URL로 만든다. 서버가 받아서 R2에 올린다 */
export function resizeImage(file: File, max = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > 10 * 1024 * 1024) return reject(new Error("사진은 한 장에 10MB 이하만 올릴 수 있어요"));
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => reject(new Error("이 사진은 열 수 없어요"));
    img.src = URL.createObjectURL(file);
  });
}
