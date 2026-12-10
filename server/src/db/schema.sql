CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  nickname      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  avatar        TEXT,
  role          TEXT NOT NULL DEFAULT 'user',
  member_level  TEXT NOT NULL DEFAULT 'free',
  member_expires_at TEXT,
  is_guest      INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS profiles (
  user_id       INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  gender        TEXT,
  age           INTEGER,
  height_cm     REAL,
  goal          TEXT,
  level         TEXT,
  days_per_week INTEGER,
  equipment     TEXT,
  session_min   INTEGER,
  injuries      TEXT,
  updated_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS body_records (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  weight_kg   REAL,
  body_fat    REAL,
  waist_cm    REAL,
  recorded_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_body_user_time ON body_records(user_id, recorded_at DESC);

CREATE TABLE IF NOT EXISTS plans (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type         TEXT NOT NULL,
  title        TEXT NOT NULL,
  goal         TEXT NOT NULL,
  level        TEXT NOT NULL,
  source       TEXT NOT NULL,
  content_json TEXT NOT NULL,
  share_token  TEXT,
  created_at   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_plans_user ON plans(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS checkins (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id      INTEGER REFERENCES plans(id) ON DELETE SET NULL,
  day_index    INTEGER,
  duration_sec INTEGER,
  note         TEXT,
  completed_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_checkins_user_time ON checkins(user_id, completed_at DESC);

CREATE TABLE IF NOT EXISTS favorites (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_type  TEXT NOT NULL,
  item_id    TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(user_id, item_type, item_id)
);

CREATE TABLE IF NOT EXISTS chat_rooms (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  slug           TEXT NOT NULL UNIQUE,
  name           TEXT NOT NULL,
  description    TEXT,
  is_member_only INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id    INTEGER NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content    TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_msg_room ON chat_messages(room_id, id DESC);

CREATE TABLE IF NOT EXISTS member_access (
  user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  room_id   INTEGER NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
  joined_at TEXT NOT NULL,
  PRIMARY KEY (user_id, room_id)
);

-- 用户自定义 AI 密钥（加密存储，仅本人可用）
CREATE TABLE IF NOT EXISTS user_ai_keys (
  user_id     INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  base_url    TEXT NOT NULL,
  model       TEXT NOT NULL,
  api_key_enc TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

-- 平台 AI 额度钱包
CREATE TABLE IF NOT EXISTS wallets (
  user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  tokens     INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

-- 额度流水
CREATE TABLE IF NOT EXISTS token_transactions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  delta         INTEGER NOT NULL,
  reason        TEXT NOT NULL,
  balance_after INTEGER NOT NULL,
  created_at    TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tx_user_time ON token_transactions(user_id, id DESC);

-- 兑换码
CREATE TABLE IF NOT EXISTS redeem_codes (
  code       TEXT PRIMARY KEY,
  tokens     INTEGER NOT NULL,
  note       TEXT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  used_by    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  used_at    TEXT,
  created_at TEXT NOT NULL
);

-- 站点配置（页面布置等）
CREATE TABLE IF NOT EXISTS site_settings (
  key        TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 食物库：user_id 为空表示内置公共食物，营养值均按每 100g 计
CREATE TABLE IF NOT EXISTS foods (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  kcal       REAL NOT NULL,
  protein    REAL NOT NULL DEFAULT 0,
  carbs      REAL NOT NULL DEFAULT 0,
  fat        REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_foods_builtin_name ON foods(name) WHERE user_id IS NULL;
CREATE INDEX IF NOT EXISTS idx_foods_user ON foods(user_id);

-- 每日饮食记录
CREATE TABLE IF NOT EXISTS food_entries (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  log_date   TEXT NOT NULL,
  meal       TEXT NOT NULL,
  food_id    INTEGER REFERENCES foods(id) ON DELETE SET NULL,
  food_name  TEXT NOT NULL,
  grams      REAL NOT NULL,
  kcal       REAL NOT NULL,
  protein    REAL NOT NULL DEFAULT 0,
  carbs      REAL NOT NULL DEFAULT 0,
  fat        REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_food_entries_user_date ON food_entries(user_id, log_date);
