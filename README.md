# SookbakSookbak (숙박숙박)

숙명여대 학생들을 위한 자취방·하숙 매물 앱입니다. 에브리타임 숙명여대 게시판의 자취/하숙 글을 직방·다방처럼 지도 기반 앱으로 옮기는 것을 목표로 합니다.

## 주요 기능 (계획)

- 지도 기반 매물 검색
- 필터 (보증금/월세, 거리, 방 형태 등)
- 매물 등록
- 양도 / 룸메이트 구하기 탭
- 채팅
- 리뷰
- 학교 이메일(@sookmyung.ac.kr) 인증

## 상태

웹앱 MVP 구현 중입니다 (Next.js + TypeScript + Supabase). 데이터·사진은 Supabase(Postgres·Storage)에 저장합니다. 스키마는 `supabase/migrations`, 데모 데이터는 `supabase/seed.sql`에 있습니다.

## 실행

```bash
npm install
npm run dev   # http://localhost:3000
```

- `.env.local`에 `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`(Supabase 대시보드 > Project Settings > API Keys의 secret 키)를 넣어야 앱이 데이터를 읽고 씁니다.
- `.env.local`에 `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`을 넣으면 숙명 구글 계정(@sookmyung.ac.kr) 로그인이 실제로 동작합니다. 비어 있으면 로그인 화면에 데모 계정이 나옵니다. 키 발급 방법은 `.env.example`을 보세요.
- `npm run build`는 에이전트 작업 중에는 돌리지 않습니다 (AGENTS.md).
