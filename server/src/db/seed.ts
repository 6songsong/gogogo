import bcrypt from 'bcryptjs';
import type Database from 'better-sqlite3';
import { env } from '../env.js';

type BuiltinFood = { name: string; kcal: number; protein: number; carbs: number; fat: number };

// 营养值均为每 100g（熟重或可食部分）的参考值
const BUILTIN_FOODS: BuiltinFood[] = [
  // 主食
  { name: '米饭', kcal: 116, protein: 2.6, carbs: 25.9, fat: 0.3 },
  { name: '糙米饭', kcal: 111, protein: 2.6, carbs: 23, fat: 0.9 },
  { name: '馒头', kcal: 223, protein: 7, carbs: 47, fat: 1.1 },
  { name: '全麦面包', kcal: 246, protein: 8.8, carbs: 43, fat: 3.3 },
  { name: '燕麦片', kcal: 377, protein: 13.2, carbs: 66, fat: 6.7 },
  { name: '红薯', kcal: 86, protein: 1.6, carbs: 20, fat: 0.1 },
  { name: '玉米', kcal: 112, protein: 4, carbs: 22.8, fat: 1.2 },
  { name: '土豆', kcal: 77, protein: 2, carbs: 17, fat: 0.2 },
  // 蛋白质
  { name: '鸡胸肉', kcal: 133, protein: 24.6, carbs: 2.5, fat: 2.5 },
  { name: '鸡腿肉', kcal: 181, protein: 16, carbs: 0, fat: 13 },
  { name: '瘦牛肉', kcal: 106, protein: 20.2, carbs: 1.2, fat: 2.3 },
  { name: '猪里脊', kcal: 155, protein: 20.2, carbs: 0.7, fat: 7.9 },
  { name: '三文鱼', kcal: 139, protein: 17.2, carbs: 0, fat: 7.8 },
  { name: '虾', kcal: 93, protein: 18.6, carbs: 2.8, fat: 0.8 },
  { name: '鸡蛋', kcal: 144, protein: 13.3, carbs: 2.8, fat: 8.8 },
  { name: '蛋白', kcal: 60, protein: 11.6, carbs: 3.1, fat: 0.1 },
  { name: '牛奶', kcal: 54, protein: 3, carbs: 3.4, fat: 3.2 },
  { name: '无糖酸奶', kcal: 72, protein: 2.5, carbs: 9.3, fat: 2.7 },
  { name: '豆腐', kcal: 84, protein: 8.1, carbs: 4.2, fat: 3.7 },
  { name: '豆浆', kcal: 31, protein: 3, carbs: 1.2, fat: 1.6 },
  { name: '乳清蛋白粉', kcal: 400, protein: 80, carbs: 8, fat: 6 },
  // 蔬果
  { name: '西兰花', kcal: 36, protein: 4.1, carbs: 4.3, fat: 0.6 },
  { name: '生菜', kcal: 15, protein: 1.3, carbs: 2, fat: 0.3 },
  { name: '番茄', kcal: 20, protein: 0.9, carbs: 4, fat: 0.2 },
  { name: '黄瓜', kcal: 16, protein: 0.8, carbs: 2.9, fat: 0.2 },
  { name: '香蕉', kcal: 93, protein: 1.4, carbs: 22, fat: 0.2 },
  { name: '苹果', kcal: 53, protein: 0.4, carbs: 13.7, fat: 0.2 },
  { name: '蓝莓', kcal: 57, protein: 0.7, carbs: 14.5, fat: 0.3 },
  // 坚果与油脂
  { name: '花生', kcal: 574, protein: 24.8, carbs: 21.7, fat: 44.3 },
  { name: '杏仁', kcal: 579, protein: 21.2, carbs: 21.6, fat: 49.9 },
  { name: '橄榄油', kcal: 899, protein: 0, carbs: 0, fat: 99.9 },
];

export function seed(db: Database.Database): void {
  const now = new Date().toISOString();
  const insertRoom = db.prepare(
    `INSERT OR IGNORE INTO chat_rooms (slug, name, description, is_member_only, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  );

  insertRoom.run('public-fitness', '公共健身群', '聊训练、饮食和装备，互相监督打卡', 0, now);
  insertRoom.run('rugby-members', '橄榄球会员群', '橄榄球同好交流：规则、观赛与约球', 1, now);

  const insertFood = db.prepare(
    `INSERT OR IGNORE INTO foods (user_id, name, kcal, protein, carbs, fat, created_at)
     VALUES (NULL, ?, ?, ?, ?, ?, ?)`,
  );

  for (const food of BUILTIN_FOODS) {
    insertFood.run(food.name, food.kcal, food.protein, food.carbs, food.fat, now);
  }

  const admin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();

  if (!admin) {
    const passwordHash = bcrypt.hashSync(env.ADMIN_PASSWORD, 10);

    try {
      db.prepare(
        `INSERT INTO users (nickname, password_hash, avatar, role, member_level, is_guest, created_at)
         VALUES (?, ?, NULL, 'admin', 'vip', 0, ?)`,
      ).run(env.ADMIN_NICKNAME, passwordHash, now);
      console.log(`[db] 已创建管理员账号：${env.ADMIN_NICKNAME}`);
    } catch {
      console.warn(`[db] 管理员昵称 ${env.ADMIN_NICKNAME} 已被占用，未自动创建管理员`);
    }
  }

  if (env.ADMIN_PASSWORD_RESET) {
    const passwordHash = bcrypt.hashSync(env.ADMIN_PASSWORD, 10);
    const result = db
      .prepare("UPDATE users SET password_hash = ? WHERE role = 'admin'")
      .run(passwordHash);
    console.log(`[db] 已按重置开关更新管理员密码，影响 ${result.changes} 个账号`);
  }
}
