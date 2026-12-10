import { CATEGORIES, LANDMARKS, NEIGHBORHOODS, NOT_NEAR } from "../constants";
import type { Photo, SaleFields, WantFields } from "../types";

export interface SaleInput {
  title: string;
  body: string;
  photos: Photo[];
  sale: SaleFields;
  privateAddress: string;
  agreed: boolean;
}
export interface WantInput {
  title: string;
  body: string;
  photos: Photo[];
  want: WantFields;
}

/** 필드 이름 → 오류 문구. 화면과 서버가 같은 규칙을 쓴다 (PRD 7.4 수용 기준) */
export type Errors = Record<string, string>;

const isNum = (n: unknown, min = 0) => typeof n === "number" && Number.isFinite(n) && n >= min;
const catCodes = CATEGORIES.map((c) => c.code) as string[];

export function validateSale(i: SaleInput): Errors {
  const e: Errors = {};
  const s = i.sale;
  if (i.photos.length < 2 || i.photos.length > 10) e.photos = "사진은 2장 이상 10장 이하로 올려 주세요";
  else if (!i.photos.some((p) => p.kind === "ROOM") || !i.photos.some((p) => p.kind === "BATH"))
    e.photos = "방 사진과 화장실 사진을 각각 1장 이상 올려 주세요";
  if (!catCodes.includes(s.category)) e.category = "분류를 골라 주세요";
  if (s.category === "ONE_ROOM" && !s.roomType) e.roomType = "원룸 구조를 골라 주세요";
  if (s.category === "BOARDING" && !s.meals) e.meals = "식사 제공 여부를 골라 주세요";
  if ((s.category === "SHORT_LEASE" || s.category === "SHORT_STAY") && (!s.periodStart || !s.periodEnd))
    e.period = "기간(시작일~종료일)을 넣어 주세요";
  else if (s.periodStart && s.periodEnd && s.periodStart > s.periodEnd) e.period = "종료일이 시작일보다 빨라요";

  switch (s.priceType) {
    case "MONTHLY":
    case "WEEKLY":
      if (!isNum(s.rent, 1)) e.rent = s.category === "BOARDING" ? "하숙비를 넣어 주세요" : "월세를 넣어 주세요";
      if (["ONE_ROOM", "TWO_ROOM", "OFFICETEL", "SHARE_HOUSE", "SHORT_LEASE"].includes(s.category) && !isNum(s.deposit))
        e.deposit = "보증금을 넣어 주세요 (없으면 0)";
      break;
    case "JEONSE":
      if (!isNum(s.jeonse, 1)) e.jeonse = "전세금을 넣어 주세요";
      break;
    case "STAY_NIGHT":
    case "STAY_WEEK":
      if (!isNum(s.stayPrice, 1)) e.stayPrice = "숙박비를 넣어 주세요";
      break;
    default:
      e.priceType = "거래 방식을 골라 주세요";
  }
  if (s.maintenance !== null && !isNum(s.maintenance)) e.maintenance = "관리비를 넣거나 '관리비 없음'을 켜 주세요";
  if (!i.privateAddress.trim()) e.address = "주소를 넣어 주세요";
  if (!(NEIGHBORHOODS as readonly string[]).includes(s.neighborhood)) e.neighborhood = "동네를 골라 주세요";
  if (!s.landmark || (s.landmark !== NOT_NEAR && !LANDMARKS.some((l) => l.code === s.landmark))) e.landmark = "숙대 기준 위치를 골라 주세요";
  if (!Number.isInteger(s.floor) || !Number.isInteger(s.totalFloors) || s.totalFloors < 1) e.floor = "층과 전체 층을 넣어 주세요";
  else if (s.floor > s.totalFloors) e.floor = "해당 층이 전체 층보다 높아요";
  if (!isNum(s.area, 1)) e.area = "전용면적을 넣어 주세요";
  if (!i.title.trim()) e.title = "제목을 넣어 주세요";
  else if (i.title.length > 40) e.title = "제목은 40자 이내로 써 주세요";
  if (i.body.length > 2000) e.body = "글은 2,000자 이내로 써 주세요";
  if (!s.moveIn) e.moveIn = "입주 가능일을 넣거나 '즉시'를 골라 주세요";
  if (!i.agreed) e.agreed = "안내에 동의해 주세요";
  return e;
}

export function validateWant(i: WantInput): Errors {
  const e: Errors = {};
  const w = i.want;
  if (!w.categories.length) e.categories = "원하는 분류를 하나 이상 골라 주세요";
  if (!w.landmarks.length && !w.neighborhoods.length) e.place = "희망 위치를 하나 이상 골라 주세요";
  if (w.maxDeposit == null && w.maxMonthly == null) e.budget = "보증금이나 월 비용 상한을 넣어 주세요";
  if (!w.moveIn) e.moveIn = "입주 희망일을 넣거나 '즉시'를 골라 주세요";
  if (!i.title.trim()) e.title = "제목을 넣어 주세요";
  else if (i.title.length > 40) e.title = "제목은 40자 이내로 써 주세요";
  if (i.photos.length > 10) e.photos = "사진은 10장까지 올릴 수 있어요";
  if (i.body.length > 2000) e.body = "글은 2,000자 이내로 써 주세요";
  return e;
}
