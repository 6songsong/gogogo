import { randomBytes } from 'node:crypto';
import { db } from '../db/index.js';
import type { BuiltPlan, PlanContent, PlanType } from './planSchema.js';

export type PlanRow = {
  id: number;
  user_id: number;
  type: string;
  title: string;
  goal: string;
  level: string;
  source: string;
  content_json: string;
  share_token: string | null;
  created_at: string;
};

export type PlanSummary = {
  id: number;
  type: PlanType;
  title: string;
  goal: string;
  level: string;
  source: 'builtin' | 'ai';
  summary: string;
  cycleWeeks: number;
  frequencyPerWeek: number;
  shareToken: string | null;
  createdAt: string;
};

export type StoredPlan = PlanSummary & { content: PlanContent };

function parseContent(json: string): PlanContent {
  return JSON.parse(json) as PlanContent;
}

function toSummary(row: PlanRow): PlanSummary {
  const content = parseContent(row.content_json);

  return {
    id: row.id,
    type: row.type as PlanType,
    title: row.title,
    goal: row.goal,
    level: row.level,
    source: row.source === 'ai' ? 'ai' : 'builtin',
    summary: content.summary,
    cycleWeeks: content.cycleWeeks,
    frequencyPerWeek: content.frequencyPerWeek,
    shareToken: row.share_token ?? null,
    createdAt: row.created_at,
  };
}

export function listPlans(userId: number): PlanSummary[] {
  const rows = db
    .prepare('SELECT * FROM plans WHERE user_id = ? ORDER BY created_at DESC, id DESC')
    .all(userId) as PlanRow[];

  return rows.map(toSummary);
}

export function getPlan(userId: number, id: number): StoredPlan | null {
  const row = db.prepare('SELECT * FROM plans WHERE id = ? AND user_id = ?').get(id, userId) as
    | PlanRow
    | undefined;

  if (!row) {
    return null;
  }

  return { ...toSummary(row), content: parseContent(row.content_json) };
}

export function getLatestPlan(userId: number): StoredPlan | null {
  const row = db
    .prepare('SELECT * FROM plans WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 1')
    .get(userId) as PlanRow | undefined;

  if (!row) {
    return null;
  }

  return { ...toSummary(row), content: parseContent(row.content_json) };
}

export function planBelongsToUser(userId: number, planId: number): boolean {
  const row = db.prepare('SELECT id FROM plans WHERE id = ? AND user_id = ?').get(planId, userId);

  return Boolean(row);
}

export function createPlan(userId: number, plan: BuiltPlan): StoredPlan {
  const createdAt = new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO plans (user_id, type, title, goal, level, source, content_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      userId,
      plan.type,
      plan.title,
      plan.goal,
      plan.level,
      plan.source,
      JSON.stringify(plan.content),
      createdAt,
    );

  const saved = getPlan(userId, Number(info.lastInsertRowid));

  if (!saved) {
    throw new Error('计划保存失败');
  }

  return saved;
}

export function deletePlan(userId: number, planId: number): boolean {
  const info = db.prepare('DELETE FROM plans WHERE id = ? AND user_id = ?').run(planId, userId);

  return info.changes > 0;
}

function newShareToken(): string {
  return randomBytes(9).toString('base64url');
}

export function ensureShareToken(userId: number, planId: number): string | null {
  const row = db
    .prepare('SELECT share_token FROM plans WHERE id = ? AND user_id = ?')
    .get(planId, userId) as { share_token: string | null } | undefined;

  if (!row) {
    return null;
  }

  if (row.share_token) {
    return row.share_token;
  }

  const token = newShareToken();
  db.prepare('UPDATE plans SET share_token = ? WHERE id = ? AND user_id = ?').run(
    token,
    planId,
    userId,
  );

  return token;
}

export function revokeShareToken(userId: number, planId: number): boolean {
  const info = db
    .prepare('UPDATE plans SET share_token = NULL WHERE id = ? AND user_id = ?')
    .run(planId, userId);

  return info.changes > 0;
}

export type SharedPlan = { plan: StoredPlan; authorNickname: string };

export function getPlanByShareToken(token: string): SharedPlan | null {
  const row = db
    .prepare(
      `SELECT p.*, u.nickname AS author_nickname
       FROM plans p JOIN users u ON u.id = p.user_id
       WHERE p.share_token = ?`,
    )
    .get(token) as (PlanRow & { author_nickname: string }) | undefined;

  if (!row) {
    return null;
  }

  return {
    plan: { ...toSummary(row), content: parseContent(row.content_json) },
    authorNickname: row.author_nickname,
  };
}
