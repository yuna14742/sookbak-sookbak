import type { Category, Landmark } from "./constants";

export type AuthLevel = "GUEST" | "MEMBER" | "RESTRICTED";

export type PhotoKind = "ROOM" | "BATH" | "ETC";
export interface Photo {
  url: string;
  kind: PhotoKind;
}

export type SaleStatus = "AVAILABLE" | "RESERVED" | "DONE";
export type WantStatus = "SEEKING" | "FOUND";

/** 판매 글의 가격 방식 (PRD 8.1) */
export type PriceType = "MONTHLY" | "JEONSE" | "WEEKLY" | "STAY_NIGHT" | "STAY_WEEK";

export interface SaleFields {
  category: Category;
  roomType?: string; // 원룸 구조
  rooms?: number; // 투룸 방 수
  priceType: PriceType;
  deposit?: number; // 만원
  rent?: number; // 월세·하숙비·주 단위 금액
  jeonse?: number;
  stayPrice?: number;
  maintenance: number | null; // null = 관리비 없음
  maintenanceItems: string[];
  negotiable: boolean;
  neighborhood: string;
  landmark: Landmark;
  floor: number;
  totalFloors: number;
  area: number; // ㎡
  bathrooms?: number;
  moveIn: string | "NOW"; // YYYY-MM-DD
  contractEnd?: string;
  periodStart?: string;
  periodEnd?: string;
  meals?: string;
  roomKind?: string; // 1인실·2인실·다인실
  recruit?: number;
  residents?: number;
  options: string[];
  building: string[];
  womenOnly: boolean;
  ownerConsent?: "YES" | "NO" | "UNKNOWN";
}

export interface WantFields {
  categories: Category[];
  landmarks: string[];
  neighborhoods: string[];
  maxDeposit?: number;
  maxMonthly?: number;
  moveIn: string | "NOW";
  period?: string;
}

interface PostBase {
  id: string;
  authorId: string;
  title: string;
  body: string;
  photos: Photo[];
  createdAt: number;
  updatedAt: number;
  priceDroppedAt?: number;
  views: number;
  deleted?: boolean;
  hidden?: boolean; // 신고 3건 자동 숨김
}
export interface SalePost extends PostBase {
  type: "SALE";
  status: SaleStatus;
  sale: SaleFields;
  privateAddress: string; // 응답에 넣지 않는다 (ADR-005)
}
export interface WantPost extends PostBase {
  type: "WANT";
  status: WantStatus;
  want: WantFields;
}
export type Post = SalePost | WantPost;

/** 화면으로 내보내는 글 (비공개 주소 제외 + 집계값) */
export type PublicPost = (Omit<SalePost, "privateAddress"> | WantPost) & {
  favoriteCount: number;
  chatCount: number;
  favorited: boolean;
  isMine: boolean;
  author: PublicUser;
};

export interface User {
  id: string;
  googleSub?: string;
  nickname: string; // 빈 문자열 = 닉네임을 아직 안 정함
  createdAt: number;
  schoolEmail?: string;
  verifiedAt?: number;
  reverifyBy?: number; // 다음 재인증 마감
}
export interface PublicUser {
  id: string;
  nickname: string;
  verified: boolean;
  joinedAt: number;
  postCount: number;
}

export interface Me {
  id: string;
  nickname: string;
  level: AuthLevel;
  schoolEmailMasked?: string;
  reverifyBy?: number;
  unreadChats: number;
  needsNickname: boolean;
}

export interface ChatRoom {
  id: string;
  postId: string;
  buyerId: string; // 채팅을 연 사람
  sellerId: string; // 글 작성자
  createdAt: number;
  lastReadAt: Record<string, number>;
}
export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  text?: string;
  photos?: string[];
  createdAt: number;
  transferWarning?: boolean; // 송금 요청 단어 감지
}
