-- 숙박숙박 D1(SQLite) 스키마. 시각은 모두 UTC 밀리초(INTEGER), JSON은 TEXT, 참/거짓은 0/1.
-- D1은 Worker(서버)에서만 접근하므로 브라우저가 DB를 직접 읽을 길이 없다 (SAD ADR-002).

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  google_sub TEXT UNIQUE,
  nickname TEXT NOT NULL DEFAULT '',
  school_email TEXT UNIQUE,
  verified_at INTEGER,
  reverify_by INTEGER,
  created_at INTEGER NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 AS INTEGER))
);
CREATE UNIQUE INDEX users_nickname_uq ON users (nickname) WHERE nickname <> '';

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 AS INTEGER)),
  last_seen_at INTEGER NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 AS INTEGER))
);
CREATE INDEX sessions_user_idx ON sessions (user_id);

CREATE TABLE posts (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('SALE','WANT')),
  author_id TEXT NOT NULL REFERENCES users(id),
  status TEXT NOT NULL CHECK (status IN ('AVAILABLE','RESERVED','DONE','SEEKING','FOUND')),
  title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 40),
  body TEXT NOT NULL DEFAULT '' CHECK (length(body) <= 2000),
  photos TEXT NOT NULL DEFAULT '[]',
  sale TEXT,
  want TEXT,
  views INTEGER NOT NULL DEFAULT 0,
  price_dropped_at INTEGER,
  deleted INTEGER NOT NULL DEFAULT 0,
  hidden INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 AS INTEGER)),
  updated_at INTEGER NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 AS INTEGER)),
  CHECK ((type = 'SALE' AND sale IS NOT NULL) OR (type = 'WANT' AND want IS NOT NULL))
);
CREATE INDEX posts_list_idx ON posts (type, created_at DESC) WHERE deleted = 0 AND hidden = 0;
CREATE INDEX posts_author_idx ON posts (author_id);

-- 정확한 주소는 따로 둔다 (ADR-005)
CREATE TABLE post_private_locations (
  post_id TEXT PRIMARY KEY REFERENCES posts(id) ON DELETE CASCADE,
  address TEXT NOT NULL
);

CREATE TABLE favorites (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 AS INTEGER)),
  PRIMARY KEY (user_id, post_id)
);
CREATE INDEX favorites_post_idx ON favorites (post_id);

CREATE TABLE chat_rooms (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES posts(id),
  buyer_id TEXT NOT NULL REFERENCES users(id),
  seller_id TEXT NOT NULL REFERENCES users(id),
  buyer_read_at INTEGER,
  seller_read_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 AS INTEGER)),
  UNIQUE (post_id, buyer_id)
);
CREATE INDEX chat_rooms_buyer_idx ON chat_rooms (buyer_id);
CREATE INDEX chat_rooms_seller_idx ON chat_rooms (seller_id);

CREATE TABLE chat_messages (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id),
  text TEXT,
  photos TEXT,
  transfer_warning INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 AS INTEGER))
);
CREATE INDEX chat_messages_room_idx ON chat_messages (room_id, created_at);

CREATE TABLE reports (
  id TEXT PRIMARY KEY,
  reporter_id TEXT NOT NULL REFERENCES users(id),
  post_id TEXT REFERENCES posts(id),
  room_id TEXT REFERENCES chat_rooms(id),
  target_user_id TEXT REFERENCES users(id),
  reason TEXT NOT NULL,
  detail TEXT,
  created_at INTEGER NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 AS INTEGER))
);
CREATE UNIQUE INDEX reports_once_per_post ON reports (reporter_id, post_id) WHERE post_id IS NOT NULL;

CREATE TABLE blocks (
  blocker_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL DEFAULT (CAST((julianday('now') - 2440587.5) * 86400000 AS INTEGER)),
  PRIMARY KEY (blocker_id, blocked_id)
);
