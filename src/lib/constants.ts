// 화면에서 쓰는 고정 목록. 나중에 app_settings(DB 설계서 6장)로 옮길 값들이다.

export const CATEGORIES = [
  { code: "ONE_ROOM", label: "원룸" },
  { code: "TWO_ROOM", label: "투룸" },
  { code: "OFFICETEL", label: "오피스텔" },
  { code: "SHARE_HOUSE", label: "쉐어하우스" },
  { code: "BOARDING", label: "하숙" },
  { code: "SHORT_LEASE", label: "단기임대" },
  { code: "SHORT_STAY", label: "단기숙박" },
] as const;
export type Category = (typeof CATEGORIES)[number]["code"];

export const LANDMARKS = [
  { code: "GATE_1", label: "1캠 정문" },
  { code: "BACK_1", label: "1캠 후문" },
  { code: "LIB_BACK", label: "도서관 후문" },
  { code: "CAMPUS_2", label: "2캠" },
  { code: "STN_SOOKDAE", label: "숙대입구역" },
  { code: "STN_HYOCHANG", label: "효창공원앞역" },
  { code: "STN_NAMYEONG", label: "남영역" },
] as const;
export const NOT_NEAR = "NOT_NEAR";
export type Landmark = (typeof LANDMARKS)[number]["code"] | typeof NOT_NEAR;

export const NEIGHBORHOODS = ["청파동", "효창동", "남영동", "용산동", "기타"] as const;

export const ONE_ROOM_TYPES = [
  { code: "OPEN", label: "오픈형" },
  { code: "SEPARATE", label: "분리형" },
  { code: "DUPLEX", label: "복층" },
] as const;

export const MAINTENANCE_ITEMS = ["수도", "전기", "가스", "인터넷", "TV", "청소"] as const;
export const OPTIONS = ["에어컨", "세탁기", "냉장고", "침대", "책상", "옷장", "와이파이", "전자레인지", "인덕션"] as const;
export const BUILDING = ["엘리베이터", "주차", "현관 보안", "반려동물 가능"] as const;
export const MEALS = [
  { code: "BREAKFAST", label: "조식" },
  { code: "DINNER", label: "석식" },
  { code: "BOTH", label: "조식·석식" },
  { code: "NONE", label: "식사 없음" },
] as const;

export const REPORT_REASONS = [
  "허위 매물",
  "이미 거래된 매물",
  "중개업자·광고",
  "부적절한 사진·내용",
  "사기 의심",
  "송금 요구",
  "욕설·괴롭힘",
  "기타",
] as const;

export const SALE_LIMIT = 3; // 공개 중 판매 글 최대 3건 (PRD 7.4)

export const categoryLabel = (c: string) => CATEGORIES.find((x) => x.code === c)?.label ?? c;
export const landmarkLabel = (c: string) => LANDMARKS.find((x) => x.code === c)?.label ?? "";
