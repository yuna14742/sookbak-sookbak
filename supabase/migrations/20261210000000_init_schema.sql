-- Supabase 프로젝트 sookbak-sookbak(ap-northeast-2)에 2026-12-10 적용한 스키마.
-- 모든 테이블은 RLS를 켜고 정책을 두지 않는다: 브라우저(공개 키)는 아무것도 못 읽고,
-- Next.js 서버(비밀 키, SUPABASE_SERVICE_ROLE_KEY)만 읽고 쓴다 (SAD ADR-002).
-- 아래 내용은 Supabase MCP로 적용한 init_schema 마이그레이션과 같다.

create table public.users (
  id text primary key,
  google_sub text unique,
  nickname text not null default '',
  school_email text unique,
  verified_at timestamptz,
  reverify_by timestamptz,
  created_at timestamptz not null default now()
);
create unique index users_nickname_uq on public.users (nickname) where nickname <> '';

create table public.sessions (
  id text primary key,
  user_id text not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index sessions_user_idx on public.sessions (user_id);

create table public.posts (
  id text primary key,
  type text not null check (type in ('SALE','WANT')),
  author_id text not null references public.users(id),
  status text not null check (status in ('AVAILABLE','RESERVED','DONE','SEEKING','FOUND')),
  title text not null check (char_length(title) between 1 and 40),
  body text not null default '' check (char_length(body) <= 2000),
  photos jsonb not null default '[]',
  sale jsonb,
  want jsonb,
  views int not null default 0,
  price_dropped_at timestamptz,
  deleted boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((type = 'SALE' and sale is not null) or (type = 'WANT' and want is not null))
);
create index posts_list_idx on public.posts (type, created_at desc) where not deleted and not hidden;
create index posts_author_idx on public.posts (author_id);

-- 정확한 주소는 따로 둔다 (ADR-005)
create table public.post_private_locations (
  post_id text primary key references public.posts(id) on delete cascade,
  address text not null
);

create table public.favorites (
  user_id text not null references public.users(id) on delete cascade,
  post_id text not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create index favorites_post_idx on public.favorites (post_id);

create table public.chat_rooms (
  id text primary key,
  post_id text not null references public.posts(id),
  buyer_id text not null references public.users(id),
  seller_id text not null references public.users(id),
  buyer_read_at timestamptz,
  seller_read_at timestamptz,
  created_at timestamptz not null default now(),
  unique (post_id, buyer_id)
);
create index chat_rooms_buyer_idx on public.chat_rooms (buyer_id);
create index chat_rooms_seller_idx on public.chat_rooms (seller_id);

create table public.chat_messages (
  id text primary key,
  room_id text not null references public.chat_rooms(id) on delete cascade,
  sender_id text not null references public.users(id),
  text text,
  photos jsonb,
  transfer_warning boolean not null default false,
  created_at timestamptz not null default clock_timestamp()
);
create index chat_messages_room_idx on public.chat_messages (room_id, created_at);

create table public.reports (
  id text primary key,
  reporter_id text not null references public.users(id),
  post_id text references public.posts(id),
  room_id text references public.chat_rooms(id),
  target_user_id text references public.users(id),
  reason text not null,
  detail text,
  created_at timestamptz not null default now()
);
create unique index reports_once_per_post on public.reports (reporter_id, post_id) where post_id is not null;

create table public.blocks (
  blocker_id text not null references public.users(id) on delete cascade,
  blocked_id text not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

alter table public.users enable row level security;
alter table public.sessions enable row level security;
alter table public.posts enable row level security;
alter table public.post_private_locations enable row level security;
alter table public.favorites enable row level security;
alter table public.chat_rooms enable row level security;
alter table public.chat_messages enable row level security;
alter table public.reports enable row level security;
alter table public.blocks enable row level security;

-- 사진 저장소 (공개 읽기, 쓰기는 서버만)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 10485760, array['image/jpeg','image/png','image/webp','image/svg+xml']);
