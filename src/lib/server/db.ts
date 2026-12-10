// 데모용 메모리 저장소. Supabase(SAD ADR-002)를 붙이기 전까지 API가 이 모듈만 쓴다.
// 개발 서버를 다시 켜면 처음 상태로 돌아간다.
import type { ChatMessage, ChatRoom, Post, SalePost, User, WantPost } from "../types";

export interface EmailCode {
  email: string;
  code: string;
  expiresAt: number;
  attempts: number;
  lockedUntil?: number;
}
export interface Report {
  id: string;
  reporterId: string;
  postId?: string;
  roomId?: string;
  targetUserId?: string;
  reason: string;
  detail?: string;
  createdAt: number;
}

interface Db {
  users: Map<string, User>;
  posts: Map<string, Post>;
  favorites: Set<string>; // `${userId}:${postId}`
  rooms: Map<string, ChatRoom>;
  messages: ChatMessage[];
  sessions: Map<string, string>; // sid → userId
  pending: Map<string, string>; // 가입 대기: sid → kakaoId
  emailCodes: Map<string, EmailCode>; // userId → code
  reports: Report[];
  blocks: Set<string>; // `${blocker}:${blocked}`
  seq: number;
}

const g = globalThis as unknown as { __sookbakDb?: Db };

export function db(): Db {
  if (!g.__sookbakDb) g.__sookbakDb = seed();
  return g.__sookbakDb;
}

export function newId(prefix: string): string {
  const d = db();
  d.seq += 1;
  return `${prefix}${d.seq.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

const H = 3600_000;
const D = 24 * H;

function seed(): Db {
  const now = Date.now();
  const users: User[] = [
    { id: "u1", kakaoId: "demo-1", nickname: "청파동집주인", createdAt: now - 240 * D, schoolEmail: "snow1@sookmyung.ac.kr", verifiedAt: now - 20 * D, reverifyBy: nextReverifyDeadline(now) },
    { id: "u2", kakaoId: "demo-2", nickname: "효창공원러버", createdAt: now - 90 * D, schoolEmail: "snow2@sookmyung.ac.kr", verifiedAt: now - 10 * D, reverifyBy: nextReverifyDeadline(now) },
    { id: "u3", kakaoId: "demo-3", nickname: "눈송이23", createdAt: now - 30 * D, schoolEmail: "snow3@sookmyung.ac.kr", verifiedAt: now - 5 * D, reverifyBy: nextReverifyDeadline(now) },
    // 재인증 기한을 놓친 회원 (권한 제한 상태를 보여 주기 위한 데모 계정)
    { id: "u4", kakaoId: "demo-4", nickname: "휴학중눈송이", createdAt: now - 400 * D, schoolEmail: "snow4@sookmyung.ac.kr", verifiedAt: now - 200 * D, reverifyBy: now - 3 * D },
  ];

  const base = { body: "", views: 0, updatedAt: 0 };
  const sale = (p: Omit<SalePost, "type" | "views" | "updatedAt" | "body"> & { body?: string }): SalePost => ({
    ...base,
    type: "SALE",
    ...p,
    body: p.body ?? "",
    updatedAt: p.createdAt,
    views: Math.floor(Math.random() * 150) + 5,
  });
  const want = (p: Omit<WantPost, "type" | "views" | "updatedAt" | "body"> & { body?: string }): WantPost => ({
    ...base,
    type: "WANT",
    ...p,
    body: p.body ?? "",
    updatedAt: p.createdAt,
    views: Math.floor(Math.random() * 60) + 3,
  });
  const ph = (...xs: string[]) => xs.map((x) => ({ url: `/demo/${x}.svg`, kind: x.startsWith("bath") ? ("BATH" as const) : ("ROOM" as const) }));
  const thisYear = new Date(now).getFullYear();
  const date = (m: number, d: number) => `${m < new Date(now).getMonth() + 1 ? thisYear + 1 : thisYear}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

  const posts: Post[] = [
    sale({
      id: "p1", authorId: "u1", status: "AVAILABLE", createdAt: now - 2 * H, title: "도서관 후문 3분 분리형 원룸, 12월 말 입주",
      photos: ph("room1", "room4", "bath1"), privateAddress: "서울 용산구 청파로47길 00",
      body: "졸업하면서 방을 넘겨요. 남향이라 낮에 따뜻하고, 1층에 편의점이 있어요.\n통금 없고 집주인 분이 친절하세요. 방문 원하시면 채팅 주세요!",
      sale: { category: "ONE_ROOM", roomType: "SEPARATE", priceType: "MONTHLY", deposit: 500, rent: 45, maintenance: 5, maintenanceItems: ["수도", "인터넷"], negotiable: true, neighborhood: "청파동", landmark: "LIB_BACK", floor: 3, totalFloors: 5, area: 20, bathrooms: 1, moveIn: date(12, 20), contractEnd: date(8, 31), options: ["에어컨", "세탁기", "냉장고", "침대", "와이파이"], building: ["현관 보안"], womenOnly: true, ownerConsent: "YES" },
    }),
    sale({
      id: "p2", authorId: "u2", status: "RESERVED", createdAt: now - 5 * H, title: "효창동 하숙, 조식·석식 포함 1인실",
      photos: ph("room2", "bath2"), privateAddress: "서울 용산구 효창원로 00",
      body: "하숙집 빈방 하나 소개해요. 아침·저녁 식사가 나오고, 밤 12시 통금이 있어요.",
      sale: { category: "BOARDING", priceType: "MONTHLY", deposit: 0, rent: 65, maintenance: null, maintenanceItems: [], negotiable: false, neighborhood: "효창동", landmark: "STN_HYOCHANG", floor: 2, totalFloors: 3, area: 12, moveIn: "NOW", meals: "BOTH", roomKind: "1인실", options: ["침대", "책상", "옷장", "와이파이"], building: [], womenOnly: true },
    }),
    sale({
      id: "p3", authorId: "u3", status: "AVAILABLE", createdAt: now - 26 * H, title: "겨울방학 두 달 단기임대 (1~2월)",
      photos: ph("room3", "bath3"), privateAddress: "서울 용산구 청파로 00",
      body: "교환학생 가는 동안 방이 비어요. 계절학기 듣는 분께 딱이에요. 집주인 동의 받았어요.",
      sale: { category: "SHORT_LEASE", priceType: "MONTHLY", deposit: 50, rent: 40, maintenance: 3, maintenanceItems: ["수도", "전기", "인터넷"], negotiable: true, neighborhood: "청파동", landmark: "GATE_1", floor: 4, totalFloors: 4, area: 17, moveIn: date(1, 2), periodStart: date(1, 2), periodEnd: date(2, 28), options: ["에어컨", "냉장고", "침대", "책상"], building: [], womenOnly: false, ownerConsent: "YES" },
    }),
    sale({
      id: "p4", authorId: "u1", status: "AVAILABLE", createdAt: now - 2 * D, priceDroppedAt: now - 1 * D, title: "숙대입구역 오피스텔 전세, 엘리베이터 있음",
      photos: ph("room5", "room6", "bath1"), privateAddress: "서울 용산구 한강대로 00",
      body: "역에서 가깝고 관리가 잘 되는 건물이에요. 전세 보증보험 가입 가능 여부는 직접 확인해 주세요.",
      sale: { category: "OFFICETEL", priceType: "JEONSE", jeonse: 15000, maintenance: 8, maintenanceItems: ["수도", "인터넷", "청소"], negotiable: false, neighborhood: "남영동", landmark: "STN_SOOKDAE", floor: 7, totalFloors: 12, area: 23, bathrooms: 1, moveIn: date(2, 15), options: ["에어컨", "세탁기", "냉장고", "인덕션"], building: ["엘리베이터", "주차", "현관 보안"], womenOnly: false },
    }),
    sale({
      id: "p5", authorId: "u2", status: "AVAILABLE", createdAt: now - 3 * D, title: "쉐어하우스 1인실 한 자리 (4인 하우스)",
      photos: ph("room4", "bath2"), privateAddress: "서울 용산구 청파로 00",
      body: "숙대생 셋이 살고 있어요. 거실·주방 함께 쓰고, 청소 당번은 주 1회예요.",
      sale: { category: "SHARE_HOUSE", priceType: "MONTHLY", deposit: 100, rent: 38, maintenance: 4, maintenanceItems: ["수도", "전기", "가스", "인터넷"], negotiable: false, neighborhood: "청파동", landmark: "BACK_1", floor: 2, totalFloors: 3, area: 10, moveIn: "NOW", roomKind: "1인실", recruit: 1, residents: 3, options: ["침대", "책상", "옷장", "와이파이", "세탁기"], building: [], womenOnly: true },
    }),
    sale({
      id: "p6", authorId: "u3", status: "AVAILABLE", createdAt: now - 4 * D, title: "시험기간 단기숙박, 1박부터 가능",
      photos: ph("room6", "bath3"), privateAddress: "서울 용산구 효창동 00",
      body: "방학 동안 비는 방을 며칠 단위로 빌려 드려요. 수건·침구 제공해요.",
      sale: { category: "SHORT_STAY", priceType: "STAY_NIGHT", stayPrice: 3, maintenance: null, maintenanceItems: [], negotiable: false, neighborhood: "효창동", landmark: "CAMPUS_2", floor: 3, totalFloors: 4, area: 15, moveIn: date(12, 22), periodStart: date(12, 22), periodEnd: date(1, 10), options: ["에어컨", "침대", "와이파이"], building: [], womenOnly: true },
    }),
    sale({
      id: "p7", authorId: "u1", status: "DONE", createdAt: now - 6 * D, title: "남영역 투룸, 룸메이트와 살기 좋아요",
      photos: ph("room2", "room3", "bath1"), privateAddress: "서울 용산구 남영동 00",
      sale: { category: "TWO_ROOM", rooms: 2, priceType: "MONTHLY", deposit: 1000, rent: 70, maintenance: 7, maintenanceItems: ["수도"], negotiable: false, neighborhood: "남영동", landmark: "STN_NAMYEONG", floor: 2, totalFloors: 4, area: 33, bathrooms: 1, moveIn: date(3, 1), options: ["에어컨", "세탁기", "냉장고"], building: ["주차"], womenOnly: false },
    }),
    sale({
      id: "p8", authorId: "u2", status: "AVAILABLE", createdAt: now - 7 * D, title: "신수동 복층 원룸 양도 (계약 승계)",
      photos: ph("room1", "bath2"), privateAddress: "서울 마포구 신수동 00",
      body: "학교에서 조금 멀지만 넓고 조용해요. 계약 승계 원해요.",
      sale: { category: "ONE_ROOM", roomType: "DUPLEX", priceType: "MONTHLY", deposit: 1000, rent: 55, maintenance: 6, maintenanceItems: ["인터넷", "TV"], negotiable: true, neighborhood: "기타", landmark: "NOT_NEAR", floor: 5, totalFloors: 5, area: 26, bathrooms: 1, moveIn: date(1, 15), options: ["에어컨", "세탁기", "냉장고", "침대"], building: ["엘리베이터"], womenOnly: false, ownerConsent: "UNKNOWN" },
    }),
    want({
      id: "w1", authorId: "u3", status: "SEEKING", createdAt: now - 3 * H, title: "3월부터 1년, 1캠 근처 원룸 구해요",
      photos: [], body: "조용한 방이면 좋겠어요. 여성전용 건물 선호해요.",
      want: { categories: ["ONE_ROOM", "OFFICETEL"], landmarks: ["GATE_1", "BACK_1"], neighborhoods: ["청파동"], maxDeposit: 500, maxMonthly: 60, moveIn: date(3, 1), period: "1년" },
    }),
    want({
      id: "w2", authorId: "u2", status: "SEEKING", createdAt: now - 30 * H, title: "계절학기 동안 단기임대 찾아요",
      photos: [], body: "1월 한 달만 살 곳이 필요해요.",
      want: { categories: ["SHORT_LEASE", "SHORT_STAY"], landmarks: ["STN_SOOKDAE"], neighborhoods: [], maxMonthly: 50, moveIn: date(1, 2), period: "1개월" },
    }),
    want({
      id: "w3", authorId: "u1", status: "FOUND", createdAt: now - 5 * D, title: "쉐어하우스 룸메이트 구해요",
      photos: [], want: { categories: ["SHARE_HOUSE"], landmarks: [], neighborhoods: ["효창동"], maxDeposit: 200, maxMonthly: 45, moveIn: "NOW" },
    }),
  ];

  const d: Db = {
    users: new Map(users.map((u) => [u.id, u])),
    posts: new Map(posts.map((p) => [p.id, p])),
    favorites: new Set(["u2:p1", "u3:p1", "u3:p4", "u1:p5", "u3:p5"]),
    rooms: new Map(),
    messages: [],
    sessions: new Map(),
    pending: new Map(),
    emailCodes: new Map(),
    reports: [],
    blocks: new Set(),
    seq: 100,
  };
  d.rooms.set("r1", { id: "r1", postId: "p1", buyerId: "u3", sellerId: "u1", createdAt: now - H, lastReadAt: { u1: now - 50 * 60_000, u3: now } });
  d.messages.push(
    { id: "m1", roomId: "r1", senderId: "u3", text: "안녕하세요! 혹시 이번 주말에 방 보러 가도 될까요?", createdAt: now - 55 * 60_000 },
    { id: "m2", roomId: "r1", senderId: "u1", text: "네 토요일 오후 2시 괜찮으세요?", createdAt: now - 50 * 60_000 },
    { id: "m3", roomId: "r1", senderId: "u3", text: "좋아요! 그때 뵐게요 :)", createdAt: now - 45 * 60_000 },
  );
  return d;
}

/** 학기마다(3월, 9월) 재인증. 인증 시점에서 다음 3월 말 또는 9월 말을 마감으로 둔다 (PRD 7.1) */
export function nextReverifyDeadline(from: number): number {
  const d = new Date(from + 30 * D);
  const y = d.getFullYear();
  const candidates = [new Date(y, 2, 31, 23, 59), new Date(y, 8, 30, 23, 59), new Date(y + 1, 2, 31, 23, 59)];
  return candidates.find((c) => c.getTime() > d.getTime())!.getTime();
}
