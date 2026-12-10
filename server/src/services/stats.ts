import { db } from '../db/index.js';

export type Overview = {
  streak: number;
  weekCount: number;
  totalCount: number;
  todayCheckedIn: boolean;
  lastCheckinAt: string | null;
  latestWeight: number | null;
  weightChange: number | null;
  recentDays: Array<{ date: string; count: number }>;
};

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function shiftDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);

  return next;
}

export function getOverview(userId: number): Overview {
  const rows = db
    .prepare('SELECT completed_at FROM checkins WHERE user_id = ? ORDER BY completed_at DESC LIMIT 400')
    .all(userId) as Array<{ completed_at: string }>;

  const dayKeys = new Set<string>();
  let weekCount = 0;
  const totalCount = rows.length;

  const weekStart = new Date();
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));

  const recentDays: Array<{ date: string; count: number }> = [];
  const today = new Date();
  const counts = new Map<string, number>();

  for (const row of rows) {
    const date = new Date(row.completed_at);

    if (Number.isNaN(date.getTime())) {
      continue;
    }

    dayKeys.add(localDateKey(date));
    counts.set(localDateKey(date), (counts.get(localDateKey(date)) ?? 0) + 1);

    if (date >= weekStart) {
      weekCount += 1;
    }
  }

  for (let offset = 6; offset >= 0; offset -= 1) {
    const key = localDateKey(shiftDays(today, -offset));
    recentDays.push({ date: key, count: counts.get(key) ?? 0 });
  }

  const todayKey = localDateKey(today);
  const todayCheckedIn = dayKeys.has(todayKey);

  let streak = 0;
  let cursor = todayCheckedIn ? new Date(today) : shiftDays(today, -1);

  while (dayKeys.has(localDateKey(cursor))) {
    streak += 1;
    cursor = shiftDays(cursor, -1);
  }

  const latest = db
    .prepare(
      `SELECT weight_kg FROM body_records
       WHERE user_id = ? AND weight_kg IS NOT NULL
       ORDER BY recorded_at DESC LIMIT 1`,
    )
    .get(userId) as { weight_kg: number } | undefined;

  const earliest = db
    .prepare(
      `SELECT weight_kg FROM body_records
       WHERE user_id = ? AND weight_kg IS NOT NULL
       ORDER BY recorded_at ASC LIMIT 1`,
    )
    .get(userId) as { weight_kg: number } | undefined;

  const latestWeight = latest?.weight_kg ?? null;
  const weightChange =
    latestWeight !== null && earliest?.weight_kg != null
      ? Math.round((latestWeight - earliest.weight_kg) * 10) / 10
      : null;

  return {
    streak,
    weekCount,
    totalCount,
    todayCheckedIn,
    lastCheckinAt: rows[0]?.completed_at ?? null,
    latestWeight,
    weightChange,
    recentDays,
  };
}
