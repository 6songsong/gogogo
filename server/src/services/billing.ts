import { randomInt } from 'node:crypto';
import { db } from '../db/index.js';
import { AppError } from '../lib/errors.js';

/** 每次使用平台 AI 生成计划消耗的额度。 */
export const AI_PLAN_COST = 5000;
/** 每次使用平台 AI 回答教练提问消耗的额度。 */
export const AI_COACH_COST = 500;
/** 新用户首次开通钱包的赠送额度。 */
export const SIGNUP_GIFT = 10000;

export const rechargePackages = [
  { id: 'starter', name: '体验包', price: 9.9, tokens: 50000 },
  { id: 'plus', name: '进阶包', price: 29.9, tokens: 200000 },
  { id: 'pro', name: '畅练包', price: 59.9, tokens: 500000 },
] as const;

export type RechargePackage = (typeof rechargePackages)[number];

export type Wallet = { tokens: number; updatedAt: string };

export type TokenTransaction = {
  id: number;
  delta: number;
  reason: string;
  balanceAfter: number;
  createdAt: string;
};

type WalletRow = { user_id: number; tokens: number; updated_at: string };

type TxRow = {
  id: number;
  delta: number;
  reason: string;
  balance_after: number;
  created_at: string;
};

type RedeemRow = {
  code: string;
  tokens: number;
  note: string | null;
  created_by: number | null;
  used_by: number | null;
  used_at: string | null;
  created_at: string;
};

function ensureWallet(userId: number): WalletRow {
  const now = new Date().toISOString();
  const info = db
    .prepare('INSERT OR IGNORE INTO wallets (user_id, tokens, updated_at) VALUES (?, ?, ?)')
    .run(userId, SIGNUP_GIFT, now);

  if (info.changes > 0) {
    db.prepare(
      `INSERT INTO token_transactions (user_id, delta, reason, balance_after, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(userId, SIGNUP_GIFT, '新人赠送额度', SIGNUP_GIFT, now);
  }

  return db.prepare('SELECT * FROM wallets WHERE user_id = ?').get(userId) as WalletRow;
}

function applyTokens(userId: number, delta: number, reason: string): number {
  const row = ensureWallet(userId);
  const balance = row.tokens + delta;

  if (balance < 0) {
    throw new AppError(
      402,
      'AI_QUOTA_EXCEEDED',
      '平台智能额度不足，请充值或在「智能设置」中填写自己的接口密钥',
    );
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE wallets SET tokens = ?, updated_at = ? WHERE user_id = ?').run(
    balance,
    now,
    userId,
  );
  db.prepare(
    `INSERT INTO token_transactions (user_id, delta, reason, balance_after, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(userId, delta, reason, balance, now);

  return balance;
}

export function getWallet(userId: number): Wallet {
  const row = ensureWallet(userId);

  return { tokens: row.tokens, updatedAt: row.updated_at };
}

export function listTransactions(userId: number, limit = 30): TokenTransaction[] {
  const rows = db
    .prepare('SELECT * FROM token_transactions WHERE user_id = ? ORDER BY id DESC LIMIT ?')
    .all(userId, limit) as TxRow[];

  return rows.map((row) => ({
    id: row.id,
    delta: row.delta,
    reason: row.reason,
    balanceAfter: row.balance_after,
    createdAt: row.created_at,
  }));
}

export function addTokens(userId: number, delta: number, reason: string): number {
  if (!Number.isInteger(delta) || delta === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', '额度调整数值不正确');
  }

  return applyTokens(userId, delta, reason);
}

export function spendTokens(userId: number, amount: number, reason: string): number {
  return applyTokens(userId, -Math.abs(amount), reason);
}

export function recharge(userId: number, packageId: string): { balance: number; package: RechargePackage } {
  const pkg = rechargePackages.find((item) => item.id === packageId);

  if (!pkg) {
    throw new AppError(400, 'VALIDATION_ERROR', '充值套餐不存在');
  }

  const balance = applyTokens(userId, pkg.tokens, `模拟充值 ¥${pkg.price} · ${pkg.name}`);

  return { balance, package: pkg };
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomCode(): string {
  const block = () =>
    Array.from({ length: 4 }, () => CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)]).join('');

  return `FIT-${block()}-${block()}`;
}

export function createRedeemCodes(
  createdBy: number,
  tokens: number,
  count: number,
  note: string,
): string[] {
  const now = new Date().toISOString();
  const insert = db.prepare(
    `INSERT OR IGNORE INTO redeem_codes (code, tokens, note, created_by, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  );
  const codes: string[] = [];

  for (let index = 0; index < count; index += 1) {
    let code = randomCode();
    let guard = 0;

    while (insert.run(code, tokens, note || null, createdBy, now).changes === 0 && guard < 5) {
      code = randomCode();
      guard += 1;
    }

    codes.push(code);
  }

  return codes;
}

export type RedeemCodeRow = {
  code: string;
  tokens: number;
  note: string | null;
  usedBy: string | null;
  usedAt: string | null;
  createdAt: string;
};

export function listRedeemCodes(limit = 50): RedeemCodeRow[] {
  const rows = db
    .prepare(
      `SELECT c.code, c.tokens, c.note, c.used_at, c.created_at, u.nickname AS used_by_name
       FROM redeem_codes c
       LEFT JOIN users u ON u.id = c.used_by
       ORDER BY c.created_at DESC, c.code ASC
       LIMIT ?`,
    )
    .all(limit) as Array<{
    code: string;
    tokens: number;
    note: string | null;
    used_at: string | null;
    created_at: string;
    used_by_name: string | null;
  }>;

  return rows.map((row) => ({
    code: row.code,
    tokens: row.tokens,
    note: row.note,
    usedBy: row.used_by_name,
    usedAt: row.used_at,
    createdAt: row.created_at,
  }));
}

export function redeemCode(userId: number, rawCode: string): { tokens: number; balance: number } {
  const code = rawCode.trim().toUpperCase();

  if (!code) {
    throw new AppError(400, 'VALIDATION_ERROR', '请输入兑换码');
  }

  const row = db.prepare('SELECT * FROM redeem_codes WHERE code = ?').get(code) as
    | RedeemRow
    | undefined;

  if (!row) {
    throw new AppError(404, 'NOT_FOUND', '兑换码不存在，请核对后重试');
  }

  if (row.used_by) {
    throw new AppError(400, 'VALIDATION_ERROR', '该兑换码已被使用');
  }

  const now = new Date().toISOString();
  const updated = db
    .prepare('UPDATE redeem_codes SET used_by = ?, used_at = ? WHERE code = ? AND used_by IS NULL')
    .run(userId, now, code);

  if (updated.changes === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', '该兑换码已被使用');
  }

  const balance = applyTokens(userId, row.tokens, `兑换码 ${code}`);

  return { tokens: row.tokens, balance };
}
