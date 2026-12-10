import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/index.js';
import { AppError } from '../lib/errors.js';
import { parseBody } from '../lib/validate.js';
import { authRequired } from '../middleware/auth.js';
import { planBelongsToUser } from '../services/plans.js';
import { getOverview } from '../services/stats.js';

const router = Router();

const createSchema = z.object({
  planId: z.number().int().positive().nullish(),
  dayIndex: z.number().int().min(1).max(7).nullish(),
  durationSec: z.number().int().min(0).max(6 * 60 * 60).nullish(),
  note: z.string().trim().max(200, '备注最多 200 字').nullish(),
});

type CheckinRow = {
  id: number;
  user_id: number;
  plan_id: number | null;
  day_index: number | null;
  duration_sec: number | null;
  note: string | null;
  completed_at: string;
};

function toCheckin(row: CheckinRow) {
  return {
    id: row.id,
    planId: row.plan_id,
    dayIndex: row.day_index,
    durationSec: row.duration_sec,
    note: row.note,
    completedAt: row.completed_at,
  };
}

function requireUserId(req: { user?: { id: number } }): number {
  if (!req.user) {
    throw new AppError(401, 'AUTH_REQUIRED', '请先登录');
  }

  return req.user.id;
}

router.use(authRequired);

router.get('/', (req, res) => {
  const userId = requireUserId(req);
  const rawLimit = Number(req.query.limit);
  const limit = Number.isInteger(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 20;
  const before = Number(req.query.before);

  const rows = Number.isInteger(before) && before > 0
    ? (db
        .prepare(
          `SELECT * FROM checkins
           WHERE user_id = ? AND id < ?
           ORDER BY id DESC LIMIT ?`,
        )
        .all(userId, before, limit + 1) as CheckinRow[])
    : (db
        .prepare('SELECT * FROM checkins WHERE user_id = ? ORDER BY id DESC LIMIT ?')
        .all(userId, limit + 1) as CheckinRow[]);

  const hasMore = rows.length > limit;
  const items = (hasMore ? rows.slice(0, limit) : rows).map(toCheckin);

  res.json({
    ok: true,
    data: { items, hasMore, nextBefore: hasMore ? items[items.length - 1]?.id ?? null : null },
    error: null,
  });
});

router.post('/', (req, res) => {
  const userId = requireUserId(req);
  const body = parseBody(createSchema, req.body);

  if (body.planId && !planBelongsToUser(userId, body.planId)) {
    throw new AppError(404, 'NOT_FOUND', '计划不存在或已删除');
  }

  const completedAt = new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO checkins (user_id, plan_id, day_index, duration_sec, note, completed_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(
      userId,
      body.planId ?? null,
      body.dayIndex ?? null,
      body.durationSec ?? null,
      body.note ?? null,
      completedAt,
    );

  const row = db
    .prepare('SELECT * FROM checkins WHERE id = ?')
    .get(Number(info.lastInsertRowid)) as CheckinRow;

  res.status(201).json({
    ok: true,
    data: { checkin: toCheckin(row), overview: getOverview(userId) },
    error: null,
  });
});

export default router;
