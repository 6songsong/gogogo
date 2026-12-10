import { db } from '../db/index.js';
import type { Profile, ProfileRow } from '../types.js';

export function getProfile(userId: number): Profile | null {
  const row = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(userId) as
    | ProfileRow
    | undefined;

  if (!row) {
    return null;
  }

  return {
    gender: row.gender,
    age: row.age,
    heightCm: row.height_cm,
    goal: row.goal,
    level: row.level,
    daysPerWeek: row.days_per_week,
    equipment: row.equipment,
    sessionMinutes: row.session_min,
    injuries: row.injuries,
    updatedAt: row.updated_at,
  };
}

export function upsertProfile(userId: number, profile: Omit<Profile, 'updatedAt'>): Profile {
  db.prepare(
    `INSERT INTO profiles
       (user_id, gender, age, height_cm, goal, level, days_per_week, equipment, session_min, injuries, updated_at)
     VALUES
       (@userId, @gender, @age, @heightCm, @goal, @level, @daysPerWeek, @equipment, @sessionMinutes, @injuries, @updatedAt)
     ON CONFLICT(user_id) DO UPDATE SET
       gender = excluded.gender,
       age = excluded.age,
       height_cm = excluded.height_cm,
       goal = excluded.goal,
       level = excluded.level,
       days_per_week = excluded.days_per_week,
       equipment = excluded.equipment,
       session_min = excluded.session_min,
       injuries = excluded.injuries,
       updated_at = excluded.updated_at`,
  ).run({
    userId,
    gender: profile.gender,
    age: profile.age,
    heightCm: profile.heightCm,
    goal: profile.goal,
    level: profile.level,
    daysPerWeek: profile.daysPerWeek,
    equipment: profile.equipment,
    sessionMinutes: profile.sessionMinutes,
    injuries: profile.injuries,
    updatedAt: new Date().toISOString(),
  });

  const saved = getProfile(userId);

  if (!saved) {
    throw new Error('档案保存失败');
  }

  return saved;
}
