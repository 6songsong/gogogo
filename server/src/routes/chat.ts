import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/index.js';
import { env } from '../env.js';
import { AppError } from '../lib/errors.js';
import { parseBody } from '../lib/validate.js';
import { authRequired } from '../middleware/auth.js';
import { getOnlineCount, hasRoomAccess, type ChatMessage } from '../sockets/chat.js';

const router = Router();

type RoomRow = {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  is_member_only: number;
};

type MessageRow = {
  id: number;
  room_id: number;
  user_id: number;
  nickname: string;
  content: string;
  created_at: string;
};

const joinSchema = z.object({
  inviteCode: z.string().trim().max(64).optional(),
});

function toRoom(row: RoomRow, userId: number) {
  const isMemberOnly = row.is_member_only === 1;

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    isMemberOnly,
    joined: isMemberOnly ? hasRoomAccess(userId, row.id) : true,
    onlineCount: getOnlineCount(row.id),
  };
}

function requireUserId(req: { user?: { id: number } }): number {
  if (!req.user) {
    throw new AppError(401, 'AUTH_REQUIRED', '请先登录');
  }

  return req.user.id;
}

function findRoomById(roomId: number): RoomRow | undefined {
  return db.prepare('SELECT * FROM chat_rooms WHERE id = ?').get(roomId) as RoomRow | undefined;
}

function findRoomBySlug(slug: string): RoomRow | undefined {
  return db.prepare('SELECT * FROM chat_rooms WHERE slug = ?').get(slug) as RoomRow | undefined;
}

function assertRoomAccess(userId: number, room: RoomRow): void {
  if (room.is_member_only === 1 && !hasRoomAccess(userId, room.id)) {
    throw new AppError(403, 'MEMBER_ONLY', '该群仅限会员进入，请先输入邀请码');
  }
}

router.use(authRequired);

router.get('/rooms', (req, res) => {
  const userId = requireUserId(req);
  const rows = db
    .prepare('SELECT * FROM chat_rooms ORDER BY is_member_only ASC, id ASC')
    .all() as RoomRow[];

  res.json({ ok: true, data: { rooms: rows.map((row) => toRoom(row, userId)) }, error: null });
});

router.get('/rooms/:roomId', (req, res) => {
  const userId = requireUserId(req);
  const roomId = Number(req.params.roomId);

  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new AppError(404, 'ROOM_NOT_FOUND', '房间不存在或已关闭');
  }

  const room = findRoomById(roomId);

  if (!room) {
    throw new AppError(404, 'ROOM_NOT_FOUND', '房间不存在或已关闭');
  }

  res.json({ ok: true, data: { room: toRoom(room, userId) }, error: null });
});

router.post('/rooms/:slug/join', (req, res) => {
  const userId = requireUserId(req);
  const room = findRoomBySlug(req.params.slug);

  if (!room) {
    throw new AppError(404, 'ROOM_NOT_FOUND', '房间不存在或已关闭');
  }

  if (room.is_member_only === 1 && !hasRoomAccess(userId, room.id)) {
    const body = parseBody(joinSchema, req.body ?? {});

    if (!body.inviteCode || body.inviteCode !== env.RUGBY_INVITE_CODE) {
      throw new AppError(403, 'INVITE_CODE_INVALID', '邀请码不正确，请向群主索取');
    }

    db.prepare(
      'INSERT OR IGNORE INTO member_access (user_id, room_id, joined_at) VALUES (?, ?, ?)',
    ).run(userId, room.id, new Date().toISOString());
  }

  res.json({ ok: true, data: { room: toRoom(room, userId) }, error: null });
});

router.get('/rooms/:roomId/messages', (req, res) => {
  const userId = requireUserId(req);
  const roomId = Number(req.params.roomId);

  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new AppError(404, 'ROOM_NOT_FOUND', '房间不存在或已关闭');
  }

  const room = findRoomById(roomId);

  if (!room) {
    throw new AppError(404, 'ROOM_NOT_FOUND', '房间不存在或已关闭');
  }

  assertRoomAccess(userId, room);

  const beforeRaw = req.query.before;
  const before = typeof beforeRaw === 'string' ? Number(beforeRaw) : undefined;
  const limitRaw = typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;
  const limit = Number.isInteger(limitRaw) ? Math.min(Math.max(limitRaw as number, 1), 50) : 30;

  let sql = `SELECT m.id, m.room_id, m.user_id, u.nickname, m.content, m.created_at
             FROM chat_messages m
             JOIN users u ON u.id = m.user_id
             WHERE m.room_id = ?`;
  const params: number[] = [roomId];

  if (Number.isInteger(before) && (before as number) > 0) {
    sql += ' AND m.id < ?';
    params.push(before as number);
  }

  sql += ' ORDER BY m.id DESC LIMIT ?';
  params.push(limit + 1);

  const rows = db.prepare(sql).all(...params) as MessageRow[];
  const hasMore = rows.length > limit;
  const messages: ChatMessage[] = rows
    .slice(0, limit)
    .reverse()
    .map((row) => ({
      id: row.id,
      roomId: row.room_id,
      userId: row.user_id,
      nickname: row.nickname,
      content: row.content,
      createdAt: row.created_at,
    }));

  res.json({ ok: true, data: { messages, hasMore }, error: null });
});

export default router;
