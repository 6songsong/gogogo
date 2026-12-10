import type Database from 'better-sqlite3';

export function seed(db: Database.Database): void {
  const now = new Date().toISOString();
  const insertRoom = db.prepare(
    `INSERT OR IGNORE INTO chat_rooms (slug, name, description, is_member_only, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  );

  insertRoom.run('public-fitness', '公共健身群', '聊训练、饮食和装备，互相监督打卡', 0, now);
  insertRoom.run('rugby-members', '橄榄球会员群', '橄榄球同好交流：规则、观赛与约球', 1, now);
}
