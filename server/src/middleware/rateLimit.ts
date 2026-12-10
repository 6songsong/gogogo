import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../lib/errors.js';

const WINDOW_MS = 24 * 60 * 60 * 1000;
const USER_LIMIT = 10;
const MAX_CONCURRENT = 3;

const userHits = new Map<number, number[]>();
let activeRequests = 0;

/** AI 生成限流：单用户 24 小时 10 次，全局并发 3。 */
export function aiRateLimit(req: Request, res: Response, next: NextFunction): void {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError(401, 'AUTH_REQUIRED', '请先登录');
  }

  const now = Date.now();
  const hits = (userHits.get(userId) ?? []).filter((time) => now - time < WINDOW_MS);

  if (hits.length >= USER_LIMIT) {
    userHits.set(userId, hits);
    throw new AppError(
      429,
      'RATE_LIMITED',
      '智能生成次数已用完（24 小时内 10 次），可先用内置匹配生成计划',
    );
  }

  if (activeRequests >= MAX_CONCURRENT) {
    throw new AppError(429, 'RATE_LIMITED', '智能生成正在忙，请稍后再试，或改用内置匹配');
  }

  hits.push(now);
  userHits.set(userId, hits);
  activeRequests += 1;

  let released = false;
  const release = (): void => {
    if (released) return;
    released = true;
    activeRequests = Math.max(0, activeRequests - 1);
  };

  res.on('finish', release);
  res.on('close', release);
  next();
}

const COACH_WINDOW_MS = 24 * 60 * 60 * 1000;
const COACH_USER_LIMIT = 60;
const COACH_MAX_CONCURRENT = 3;

const coachHits = new Map<number, number[]>();
let coachActive = 0;

/** 新手教练限流：单用户 24 小时 60 次，全局并发 3。 */
export function coachRateLimit(req: Request, res: Response, next: NextFunction): void {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError(401, 'AUTH_REQUIRED', '请先登录');
  }

  const now = Date.now();
  const hits = (coachHits.get(userId) ?? []).filter((time) => now - time < COACH_WINDOW_MS);

  if (hits.length >= COACH_USER_LIMIT) {
    coachHits.set(userId, hits);
    throw new AppError(429, 'RATE_LIMITED', '今天问得有点多，24 小时后再来，或先看看器械教学');
  }

  if (coachActive >= COACH_MAX_CONCURRENT) {
    throw new AppError(429, 'RATE_LIMITED', '教练正在回答其他人的问题，请稍后再问');
  }

  hits.push(now);
  coachHits.set(userId, hits);
  coachActive += 1;

  let released = false;
  const release = (): void => {
    if (released) return;
    released = true;
    coachActive = Math.max(0, coachActive - 1);
  };

  res.on('finish', release);
  res.on('close', release);
  next();
}
