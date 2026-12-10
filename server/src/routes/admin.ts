import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/index.js';
import { AppError } from '../lib/errors.js';
import { parseBody } from '../lib/validate.js';
import { adminRequired } from '../middleware/admin.js';
import { authRequired } from '../middleware/auth.js';
import { addTokens, createRedeemCodes, listRedeemCodes } from '../services/billing.js';
import { getHomeSections, homeSectionIds, saveHomeSections } from '../services/settings.js';

const router = Router();

const memberLevels = ['free', 'pro', 'vip'] as const;

const patchUserSchema = z.object({
  role: z.enum(['user', 'admin']).optional(),
  memberLevel: z.enum(memberLevels).optional(),
  memberExpiresAt: z.string().trim().max(40).nullable().optional(),
  tokensDelta: z.number().int().min(-1_000_000).max(1_000_000).optional(),
});

const createCodesSchema = z.object({
  tokens: z.number().int().min(1000, '单个兑换码至少 1000 额度').max(1_000_000),
  count: z.number().int().min(1).max(20),
  note: z.string().trim().max(60).optional(),
});

const settingsSchema = z.object({
  homeSections: z
    .array(z.object({ id: z.enum(homeSectionIds), visible: z.boolean() }))
    .min(1)
    .max(20),
});

type AdminUserRow = {
  id: number;
  nickname: string;
  role: string;
  member_level: string;
  member_expires_at: string | null;
  created_at: string;
  tokens: number;
  plan_count: number;
};

router.use(authRequired, adminRequired);

router.get('/overview', (_req, res) => {
  const count = (sql: string): number => (db.prepare(sql).get() as { c: number }).c;

  const tokensIssued = (
    db.prepare('SELECT COALESCE(SUM(delta), 0) AS c FROM token_transactions WHERE delta > 0').get() as {
      c: number;
    }
  ).c;

  res.json({
    ok: true,
    data: {
      users: count('SELECT COUNT(*) AS c FROM users'),
      admins: count("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'"),
      plans: count('SELECT COUNT(*) AS c FROM plans'),
      aiPlans: count("SELECT COUNT(*) AS c FROM plans WHERE source = 'ai'"),
      checkins: count('SELECT COUNT(*) AS c FROM checkins'),
      messages: count('SELECT COUNT(*) AS c FROM chat_messages'),
      tokensIssued,
      unusedCodes: count('SELECT COUNT(*) AS c FROM redeem_codes WHERE used_by IS NULL'),
    },
    error: null,
  });
});

router.get('/users', (req, res) => {
  const keyword = String(req.query.q ?? '').trim();
  const like = `%${keyword}%`;
  const rows = db
    .prepare(
      `SELECT u.id, u.nickname, u.role, u.member_level, u.member_expires_at, u.created_at,
              COALESCE(w.tokens, 0) AS tokens,
              (SELECT COUNT(*) FROM plans p WHERE p.user_id = u.id) AS plan_count
       FROM users u
       LEFT JOIN wallets w ON w.user_id = u.id
       WHERE (? = '' OR u.nickname LIKE ?)
       ORDER BY u.id DESC
       LIMIT 100`,
    )
    .all(keyword, like) as AdminUserRow[];

  res.json({
    ok: true,
    data: {
      users: rows.map((row) => ({
        id: row.id,
        nickname: row.nickname,
        role: row.role,
        memberLevel: row.member_level,
        memberExpiresAt: row.member_expires_at,
        tokens: row.tokens,
        planCount: row.plan_count,
        createdAt: row.created_at,
      })),
    },
    error: null,
  });
});

router.patch('/users/:id', (req, res) => {
  const targetId = Number(req.params.id);
  const operatorId = req.user?.id;

  if (!Number.isInteger(targetId) || targetId <= 0) {
    throw new AppError(404, 'NOT_FOUND', '用户不存在');
  }

  const body = parseBody(patchUserSchema, req.body);
  const exists = db.prepare('SELECT id, role FROM users WHERE id = ?').get(targetId) as
    | { id: number; role: string }
    | undefined;

  if (!exists) {
    throw new AppError(404, 'NOT_FOUND', '用户不存在');
  }

  if (body.role === 'user' && targetId === operatorId) {
    throw new AppError(400, 'VALIDATION_ERROR', '不能取消自己的管理员权限');
  }

  if (body.memberExpiresAt !== undefined && body.memberExpiresAt !== null) {
    if (Number.isNaN(new Date(body.memberExpiresAt).getTime())) {
      throw new AppError(400, 'VALIDATION_ERROR', '会员到期时间格式不正确');
    }
  }

  if (body.role) {
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(body.role, targetId);
  }

  if (body.memberLevel) {
    db.prepare('UPDATE users SET member_level = ? WHERE id = ?').run(body.memberLevel, targetId);
  }

  if (body.memberExpiresAt !== undefined) {
    db.prepare('UPDATE users SET member_expires_at = ? WHERE id = ?').run(
      body.memberExpiresAt || null,
      targetId,
    );
  }

  if (body.tokensDelta) {
    addTokens(targetId, body.tokensDelta, `管理员调整额度`);
  }

  const row = db
    .prepare(
      `SELECT u.id, u.nickname, u.role, u.member_level, u.member_expires_at, u.created_at,
              COALESCE(w.tokens, 0) AS tokens,
              (SELECT COUNT(*) FROM plans p WHERE p.user_id = u.id) AS plan_count
       FROM users u LEFT JOIN wallets w ON w.user_id = u.id WHERE u.id = ?`,
    )
    .get(targetId) as AdminUserRow;

  res.json({
    ok: true,
    data: {
      user: {
        id: row.id,
        nickname: row.nickname,
        role: row.role,
        memberLevel: row.member_level,
        memberExpiresAt: row.member_expires_at,
        tokens: row.tokens,
        planCount: row.plan_count,
        createdAt: row.created_at,
      },
    },
    error: null,
  });
});

router.get('/redeem-codes', (_req, res) => {
  res.json({ ok: true, data: { codes: listRedeemCodes(100) }, error: null });
});

router.post('/redeem-codes', (req, res) => {
  const operatorId = req.user?.id;

  if (!operatorId) {
    throw new AppError(401, 'AUTH_REQUIRED', '请先登录');
  }

  const body = parseBody(createCodesSchema, req.body);
  const codes = createRedeemCodes(operatorId, body.tokens, body.count, body.note ?? '');

  res.status(201).json({
    ok: true,
    data: { codes: codes.map((code) => ({ code, tokens: body.tokens })) },
    error: null,
  });
});

router.get('/settings', (_req, res) => {
  res.json({ ok: true, data: { homeSections: getHomeSections() }, error: null });
});

router.put('/settings', (req, res) => {
  const body = parseBody(settingsSchema, req.body);

  res.json({ ok: true, data: { homeSections: saveHomeSections(body.homeSections) }, error: null });
});

export default router;
