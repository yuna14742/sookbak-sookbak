// 홈 목록의 필터 값 ↔ URL 쿼리. 뒤로 가기·새로고침·공유해도 그대로 보이게 URL에 담는다 (DESIGN.md Do)

export interface Filters {
  lm: string[]; // 숙대 기준 위치
  nb: string[]; // 동네
  pt: string[]; // 거래 방식 MONTHLY / JEONSE
  dep?: number; // 보증금(전세금) 상한
  rent?: number; // 월세 상한
  mf: boolean; // 관리비 포함해서 비교
  women: boolean;
  avail: boolean;
  moveBy?: string;
}

export const EMPTY: Filters = { lm: [], nb: [], pt: [], mf: false, women: false, avail: false };

export function readFilters(sp: URLSearchParams): Filters {
  const arr = (k: string) => (sp.get(k) ? sp.get(k)!.split(",").filter(Boolean) : []);
  const num = (k: string) => (sp.get(k) ? Number(sp.get(k)) : undefined);
  return {
    lm: arr("lm"),
    nb: arr("nb"),
    pt: arr("pt"),
    dep: num("dep"),
    rent: num("rent"),
    mf: sp.get("mf") === "1",
    women: sp.get("women") === "1",
    avail: sp.get("avail") === "1",
    moveBy: sp.get("moveBy") || undefined,
  };
}

export function writeFilters(sp: URLSearchParams, f: Filters): URLSearchParams {
  const out = new URLSearchParams(sp);
  const set = (k: string, v: string | undefined) => (v ? out.set(k, v) : out.delete(k));
  set("lm", f.lm.join(","));
  set("nb", f.nb.join(","));
  set("pt", f.pt.join(","));
  set("dep", f.dep != null ? String(f.dep) : undefined);
  set("rent", f.rent != null ? String(f.rent) : undefined);
  set("mf", f.mf ? "1" : undefined);
  set("women", f.women ? "1" : undefined);
  set("avail", f.avail ? "1" : undefined);
  set("moveBy", f.moveBy);
  return out;
}

export const activeCount = (f: Filters) =>
  f.lm.length + f.nb.length + f.pt.length + (f.dep != null ? 1 : 0) + (f.rent != null ? 1 : 0) + (f.women ? 1 : 0) + (f.avail ? 1 : 0) + (f.moveBy ? 1 : 0);
