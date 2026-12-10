import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/index.js';
import { AppError } from '../lib/errors.js';
import { parseBody } from '../lib/validate.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();

const createSchema = z.object({
  weightKg: z
    .number()
    .min(30, '体重需在 30-300kg 之间')
    .max(300, '体重需在 30-300kg 之间')
    .nullish(),
  bodyFat: z
    .number()
    .min(3, '体脂率需在 3-60% 之间')
    .max(60, '体脂率需在 3-60% 之间')
    .nullish(),
  waistCm: z
    .number()
    .min(40, '腰围需在 40-200cm 之间')
    .max(200, '腰围需在 40-200cm 之间')
    .nullish(),
  recordedAt: z.string().trim().max(40).optional(),
});

type BodyRecordRow = {
  id: number;
  user_id: number;
  weight_kg: number | null;
  body_fat: number | null;
  waist_cm: number | null;
  recorded_at: string;
};

function toRecord(row: BodyRecordRow) {
  return {
    id: row.id,
    weightKg: row.weight_kg,
    bodyFat: row.body_fat,
    waistCm: row.waist_cm,
    recordedAt: row.recorded_at,
  };
}

function requireUserId(req: { user?: { id: number } }): number {
  if (!req.user) {
    throw new AppError(401, 'AUTH_REQUIRED', '请先登录');
  }

  return req.user.id;
}

function parseRecordedAt(value: string | undefined): string {
  if (!value) {
    return new Date().toISOString();
  }

  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value);

  if (Number.isNaN(date.getTime())) {
    throw new AppError(400, 'VALIDATION_ERROR', '记录时间格式不正确');
  }

  return date.toISOString();
}

router.use(authRequired);

router.get('/', (req, res) => {
  const userId = requireUserId(req);
  const from = typeof req.query.from === 'string' ? req.query.from : undefined;
  const to = typeof req.query.to === 'string' ? req.query.to : undefined;

  let sql = 'SELECT * FROM body_records WHERE user_id = ?';
  const params: Array<string | number> = [userId];

  if (from) {
    sql += ' AND recorded_at >= ?';
    params.push(from);
  }

  if (to) {
    sql += ' AND recorded_at <= ?';
    params.push(to);
  }

  sql += ' ORDER BY recorded_at ASC, id ASC LIMIT 365';

  const rows = db.prepare(sql).all(...params) as BodyRecordRow[];

  res.json({ ok: true, data: { records: rows.map(toRecord) }, error: null });
});

router.post('/', (req, res) => {
  const userId = requireUserId(req);
  const body = parseBody(createSchema, req.body);
  const weightKg = body.weightKg ?? null;
  const bodyFat = body.bodyFat ?? null;
  const waistCm = body.waistCm ?? null;

  if (weightKg === null && bodyFat === null && waistCm === null) {
    throw new AppError(400, 'VALIDATION_ERROR', '请至少填写体重、体脂率或腰围其中一项');
  }

  const recordedAt = parseRecordedAt(body.recordedAt);
  const info = db
    .prepare(
      `INSERT INTO body_records (user_id, weight_kg, body_fat, waist_cm, recorded_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(userId, weightKg, bodyFat, waistCm, recordedAt);

  const row = db
    .prepare('SELECT * FROM body_records WHERE id = ?')
    .get(Number(info.lastInsertRowid)) as BodyRecordRow;

  res.status(201).json({ ok: true, data: { record: toRecord(row) }, error: null });
});

router.delete('/:id', (req, res) => {
  const userId = requireUserId(req);
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(404, 'NOT_FOUND', '记录不存在或已删除');
  }

  const info = db
    .prepare('DELETE FROM body_records WHERE id = ? AND user_id = ?')
    .run(id, userId);

  if (info.changes === 0) {
    throw new AppError(404, 'NOT_FOUND', '记录不存在或已删除');
  }

  res.json({ ok: true, data: { success: true }, error: null });
});

export default router;
