import jwt from 'jsonwebtoken';
import type { Namespace, Server, Socket } from 'socket.io';
import { db } from '../db/index.js';
import { env } from '../env.js';
import { AUTH_COOKIE } from '../middleware/auth.js';

type ChatUser = { id: number; nickname: string };
type RoomRow = { id: number; is_member_only: number };

type MessageRow = {
  id: number;
  room_id: number;
  user_id: number;
  nickname: string;
  content: string;
  created_at: string;
};

export type ChatMessage = {
  id: number;
  roomId: number;
  userId: number;
  nickname: string;
  content: string;
  createdAt: string;
};

const roomKey = (roomId: number) => `room:${roomId}`;

let chatNamespace: Namespace | null = null;

function readCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;

  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    if (part.slice(0, index).trim() === name) {
      return decodeURIComponent(part.slice(index + 1).trim());
    }
  }

  return undefined;
}

function findRoom(roomId: number): RoomRow | undefined {
  return db.prepare('SELECT id, is_member_only FROM chat_rooms WHERE id = ?').get(roomId) as
    | RoomRow
    | undefined;
}

export function hasRoomAccess(userId: number, roomId: number): boolean {
  const row = db
    .prepare('SELECT 1 AS ok FROM member_access WHERE user_id = ? AND room_id = ?')
    .get(userId, roomId);

  return Boolean(row);
}

export function getOnlineCount(roomId: number): number {
  return chatNamespace?.adapter.rooms.get(roomKey(roomId))?.size ?? 0;
}

function broadcastPresence(nsp: Namespace, roomId: number): void {
  nsp.to(roomKey(roomId)).emit('presence', {
    roomId,
    onlineCount: getOnlineCount(roomId),
  });
}

function toChatMessage(row: MessageRow): ChatMessage {
  return {
    id: row.id,
    roomId: row.room_id,
    userId: row.user_id,
    nickname: row.nickname,
    content: row.content,
    createdAt: row.created_at,
  };
}

export function initChat(io: Server): void {
  const nsp = io.of('/chat');
  chatNamespace = nsp;

  nsp.use((socket, next) => {
    const token = readCookie(socket.handshake.headers.cookie, AUTH_COOKIE);

    if (!token) {
      next(new Error('AUTH_REQUIRED'));
      return;
    }

    try {
      const payload = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload;
      const userId = Number(payload.sub);

      if (!Number.isInteger(userId) || userId <= 0) {
        next(new Error('AUTH_REQUIRED'));
        return;
      }

      const user = db.prepare('SELECT id, nickname FROM users WHERE id = ?').get(userId) as
        | ChatUser
        | undefined;

      if (!user) {
        next(new Error('AUTH_REQUIRED'));
        return;
      }

      socket.data.user = user;
      socket.data.joinedRooms = new Set<number>();
      next();
    } catch {
      next(new Error('AUTH_REQUIRED'));
    }
  });

  nsp.on('connection', (socket: Socket) => {
    const user = socket.data.user as ChatUser;
    const joinedRooms = socket.data.joinedRooms as Set<number>;

    socket.on('room:join', (payload: unknown, ack?: (result: unknown) => void) => {
      const roomId = Number((payload as { roomId?: unknown } | null)?.roomId);

      if (!Number.isInteger(roomId) || roomId <= 0) {
        socket.emit('error', { code: 'VALIDATION_ERROR', message: '房间参数不正确' });
        ack?.({ ok: false, code: 'VALIDATION_ERROR', message: '房间参数不正确' });
        return;
      }

      const room = findRoom(roomId);

      if (!room) {
        socket.emit('error', { code: 'ROOM_NOT_FOUND', message: '房间不存在或已关闭' });
        ack?.({ ok: false, code: 'ROOM_NOT_FOUND', message: '房间不存在或已关闭' });
        return;
      }

      if (room.is_member_only === 1 && !hasRoomAccess(user.id, roomId)) {
        socket.emit('error', {
          code: 'MEMBER_ONLY',
          message: '该群仅限会员进入，请先输入邀请码',
        });
        ack?.({ ok: false, code: 'MEMBER_ONLY', message: '该群仅限会员进入，请先输入邀请码' });
        return;
      }

      void socket.join(roomKey(roomId));
      joinedRooms.add(roomId);
      broadcastPresence(nsp, roomId);
      ack?.({ ok: true });
    });

    socket.on('message:send', (payload: unknown, ack?: (result: unknown) => void) => {
      const data = payload as { roomId?: unknown; content?: unknown } | null;
      const roomId = Number(data?.roomId);
      const content = typeof data?.content === 'string' ? data.content.trim() : '';

      if (!Number.isInteger(roomId) || roomId <= 0 || !socket.rooms.has(roomKey(roomId))) {
        socket.emit('error', { code: 'NOT_IN_ROOM', message: '请先进入房间再发言' });
        ack?.({ ok: false, code: 'NOT_IN_ROOM', message: '请先进入房间再发言' });
        return;
      }

      if (content.length < 1 || content.length > 500) {
        socket.emit('error', { code: 'VALIDATION_ERROR', message: '消息长度需在 1-500 字之间' });
        ack?.({ ok: false, code: 'VALIDATION_ERROR', message: '消息长度需在 1-500 字之间' });
        return;
      }

      const createdAt = new Date().toISOString();
      const info = db
        .prepare(
          `INSERT INTO chat_messages (room_id, user_id, content, created_at)
           VALUES (?, ?, ?, ?)`,
        )
        .run(roomId, user.id, content, createdAt);

      const message: ChatMessage = {
        id: Number(info.lastInsertRowid),
        roomId,
        userId: user.id,
        nickname: user.nickname,
        content,
        createdAt,
      };

      nsp.to(roomKey(roomId)).emit('message:new', message);
      ack?.({ ok: true, message });
    });

    socket.on('typing', (payload: unknown) => {
      const data = payload as { roomId?: unknown; isTyping?: unknown } | null;
      const roomId = Number(data?.roomId);

      if (!Number.isInteger(roomId) || roomId <= 0 || !socket.rooms.has(roomKey(roomId))) {
        return;
      }

      socket.to(roomKey(roomId)).emit('typing', {
        roomId,
        userId: user.id,
        nickname: user.nickname,
        isTyping: data?.isTyping === true,
      });
    });

    socket.on('disconnect', () => {
      for (const roomId of joinedRooms) {
        broadcastPresence(nsp, roomId);
      }
      joinedRooms.clear();
    });
  });
}
