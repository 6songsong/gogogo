import type Database from 'better-sqlite3';

function hasColumn(db: Database.Database, table: string, column: string): boolean {
  const rows = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;

  return rows.some((row) => row.name === column);
}

/** 对已存在的旧库做增量迁移，保证重复执行安全。 */
export function migrate(db: Database.Database): void {
  if (!hasColumn(db, 'users', 'member_level')) {
    db.exec("ALTER TABLE users ADD COLUMN member_level TEXT NOT NULL DEFAULT 'free'");
  }

  if (!hasColumn(db, 'users', 'member_expires_at')) {
    db.exec('ALTER TABLE users ADD COLUMN member_expires_at TEXT');
  }

  if (!hasColumn(db, 'plans', 'share_token')) {
    db.exec('ALTER TABLE plans ADD COLUMN share_token TEXT');
  }

  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_plans_share ON plans(share_token)');
}
