import type { NextFunction, Request, Response } from 'express';
import { db } from '../db/index.js';
import { AppError } from '../lib/errors.js';

export function adminRequired(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    throw new AppError(401, 'AUTH_REQUIRED', '请先登录');
  }

  const row = db.prepare('SELECT role FROM users WHERE id = ?').get(req.user.id) as
    | { role: string }
    | undefined;

  if (!row || row.role !== 'admin') {
    throw new AppError(403, 'FORBIDDEN', '需要管理员权限');
  }

  next();
}
