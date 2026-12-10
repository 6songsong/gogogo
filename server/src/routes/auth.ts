import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/index.js';
import { AppError } from '../lib/errors.js';
import { parseBody } from '../lib/validate.js';
import { authRequired, clearAuthCookie, setAuthCookie, signToken } from '../middleware/auth.js';
import { getProfile } from '../services/profile.js';
import { toPublicUser, type PublicUserRow } from '../types.js';

const router = Router();

const credentialsSchema = z.object({
  nickname: z.string().trim().min(2, '昵称至少 2 个字符').max(20, '昵称最多 20 个字符'),
  password: z.string().min(6, '密码至少 6 位').max(64, '密码最多 64 位'),
});

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, '请输入当前密码').max(64, '密码最多 64 位'),
  newPassword: z.string().min(6, '新密码至少 6 位').max(64, '新密码最多 64 位'),
});

const USER_COLUMNS = 'id, nickname, avatar, role, member_level, created_at';

type UserRowWithPassword = PublicUserRow & { password_hash: string };

function findUserById(id: number): PublicUserRow | undefined {
  return db.prepare(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`).get(id) as
    | PublicUserRow
    | undefined;
}

router.post('/register', (req, res) => {
  const { nickname, password } = parseBody(credentialsSchema, req.body);

  const exists = db.prepare('SELECT id FROM users WHERE nickname = ?').get(nickname);

  if (exists) {
    throw new AppError(409, 'VALIDATION_ERROR', '该昵称已被使用');
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const createdAt = new Date().toISOString();

  let userId: number;

  try {
    const info = db
      .prepare(
        `INSERT INTO users (nickname, password_hash, avatar, role, is_guest, created_at)
         VALUES (?, ?, NULL, 'user', 0, ?)`,
      )
      .run(nickname, passwordHash, createdAt);
    userId = Number(info.lastInsertRowid);
  } catch {
    throw new AppError(409, 'VALIDATION_ERROR', '该昵称已被使用');
  }

  setAuthCookie(res, signToken(userId));

  const user = findUserById(userId);

  if (!user) {
    throw new AppError(500, 'INTERNAL_ERROR', '注册失败，请重试');
  }

  res.status(201).json({ ok: true, data: { user: toPublicUser(user) }, error: null });
});

router.post('/login', (req, res) => {
  const { nickname, password } = parseBody(credentialsSchema, req.body);

  const row = db
    .prepare(`SELECT ${USER_COLUMNS}, password_hash FROM users WHERE nickname = ?`)
    .get(nickname) as UserRowWithPassword | undefined;

  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    throw new AppError(401, 'INVALID_CREDENTIALS', '昵称或密码不正确');
  }

  setAuthCookie(res, signToken(row.id));
  res.json({ ok: true, data: { user: toPublicUser(row) }, error: null });
});

router.post('/password', authRequired, (req, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError(401, 'AUTH_REQUIRED', '请先登录');
  }

  const { currentPassword, newPassword } = parseBody(passwordChangeSchema, req.body);

  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId) as
    | { password_hash: string }
    | undefined;

  if (!row) {
    clearAuthCookie(res);
    throw new AppError(401, 'AUTH_REQUIRED', '登录已失效，请重新登录');
  }

  if (!bcrypt.compareSync(currentPassword, row.password_hash)) {
    throw new AppError(400, 'INVALID_PASSWORD', '当前密码不正确');
  }

  if (currentPassword === newPassword) {
    throw new AppError(400, 'VALIDATION_ERROR', '新密码不能与当前密码相同');
  }

  const passwordHash = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, userId);

  res.json({ ok: true, data: { success: true }, error: null });
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true, data: { success: true }, error: null });
});

router.get('/me', authRequired, (req, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError(401, 'AUTH_REQUIRED', '请先登录');
  }

  const user = findUserById(userId);

  if (!user) {
    clearAuthCookie(res);
    throw new AppError(401, 'AUTH_REQUIRED', '登录已失效，请重新登录');
  }

  const memberRooms = db
    .prepare(
      `SELECT r.id, r.slug, r.name
       FROM member_access m
       JOIN chat_rooms r ON r.id = m.room_id
       WHERE m.user_id = ?`,
    )
    .all(userId) as Array<{ id: number; slug: string; name: string }>;

  res.json({
    ok: true,
    data: {
      user: toPublicUser(user),
      profile: getProfile(userId),
      memberRooms,
    },
    error: null,
  });
});

export default router;
