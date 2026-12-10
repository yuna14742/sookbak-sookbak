import { categoryLabel, landmarkLabel, MEALS, NOT_NEAR, ONE_ROOM_TYPES } from "./constants";
import type { SaleFields, WantFields } from "./types";

/** 만원 단위 금액. 1억 이상은 "1억2000"처럼 붙여 쓴다 (PRD 8.3) */
export function man(n: number): string {
  if (n < 10000) return String(n);
  const eok = Math.floor(n / 10000);
  const rest = n % 10000;
  return `${eok}억${rest ? rest : ""}`;
}

export function priceText(s: SaleFields): string {
  switch (s.priceType) {
    case "MONTHLY":
      return s.category === "BOARDING" ? `하숙 월 ${man(s.rent ?? 0)}` : `월세 ${man(s.deposit ?? 0)}/${man(s.rent ?? 0)}`;
    case "JEONSE":
      return `전세 ${man(s.jeonse ?? 0)}`;
    case "WEEKLY":
      return `주 ${man(s.rent ?? 0)}`;
    case "STAY_NIGHT":
      return `1박 ${man(s.stayPrice ?? 0)}`;
    case "STAY_WEEK":
      return `1주 ${man(s.stayPrice ?? 0)}`;
  }
}

export const maintenanceText = (m: number | null) => (m == null || m === 0 ? "관리비 없음" : `관리비 ${man(m)}만`);

/** 월 예상 비용 = 월세 + 관리비 (전세는 관리비만). 주·박 단위는 계산하지 않는다 */
export function monthlyCost(s: SaleFields): number | null {
  const m = s.maintenance ?? 0;
  if (s.priceType === "MONTHLY") return (s.rent ?? 0) + m;
  if (s.priceType === "JEONSE") return m;
  return null;
}

export function categoryLine(s: SaleFields): string {
  const parts: string[] = [categoryLabel(s.category)];
  if (s.category === "ONE_ROOM" && s.roomType) parts.push(ONE_ROOM_TYPES.find((t) => t.code === s.roomType)?.label ?? "");
  if (s.category === "TWO_ROOM" && s.rooms) parts.push(`방 ${s.rooms}개`);
  if (s.category === "BOARDING") parts.push(s.meals && s.meals !== "NONE" ? "식사 포함" : "식사 없음");
  if (s.category === "SHARE_HOUSE" && s.roomKind) parts.push(s.roomKind);
  if (s.priceType === "STAY_NIGHT") parts.push("1박");
  if (s.priceType === "STAY_WEEK") parts.push("1주");
  return parts.filter(Boolean).join(" · ");
}

export const mealsLabel = (c?: string) => MEALS.find((m) => m.code === c)?.label ?? "";

export function locationText(neighborhood: string, landmark: string): string {
  if (!landmark || landmark === NOT_NEAR) return neighborhood;
  return `${neighborhood} · ${landmarkLabel(landmark)} 근처`;
}

export function dateText(d: string): string {
  const [, m, day] = d.split("-").map(Number);
  return `${m}월 ${day}일`;
}

export function moveInText(s: { moveIn: string; periodStart?: string; periodEnd?: string }): string {
  if (s.periodStart && s.periodEnd) return `${dateText(s.periodStart)}~${dateText(s.periodEnd)}`;
  if (s.moveIn === "NOW") return "즉시 입주";
  return `${dateText(s.moveIn)}부터`;
}

export function floorText(s: SaleFields): string {
  return `${s.floor < 0 ? `반지하` : `${s.floor}층`}`;
}

export const pyeong = (m2: number) => (Math.round((m2 / 3.3058) * 10) / 10).toFixed(1);

export function budgetText(w: WantFields): string {
  const parts: string[] = [];
  if (w.maxDeposit != null) parts.push(`보증금 ${man(w.maxDeposit)} 이하`);
  if (w.maxMonthly != null) parts.push(`월 ${man(w.maxMonthly)} 이하`);
  return parts.join(" · ");
}

export function wantPlaceText(w: WantFields): string {
  return [...w.categories.map(categoryLabel), ...w.neighborhoods, ...w.landmarks.map(landmarkLabel)].join(" · ");
}

export function timeAgo(t: number, now = Date.now()): string {
  const s = Math.floor((now - t) / 1000);
  if (s < 60) return "방금 전";
  if (s < 3600) return `${Math.floor(s / 60)}분 전`;
  if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}일 전`;
  const d = new Date(t);
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
}

export function clockText(t: number): string {
  const d = new Date(t);
  const h = d.getHours();
  return `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`;
}
