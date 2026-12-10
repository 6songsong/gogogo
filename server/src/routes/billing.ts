import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../lib/errors.js';
import { parseBody } from '../lib/validate.js';
import { authRequired } from '../middleware/auth.js';
import {
  AI_COACH_COST,
  AI_PLAN_COST,
  getWallet,
  listTransactions,
  recharge,
  rechargePackages,
  redeemCode,
} from '../services/billing.js';

const router = Router();

const redeemSchema = z.object({
  code: z.string().trim().min(4, '请输入兑换码').max(40, '兑换码过长'),
});

const rechargeSchema = z.object({
  packageId: z.enum(rechargePackages.map((item) => item.id) as [string, ...string[]], {
    message: '充值套餐不正确',
  }),
});

function requireUserId(req: { user?: { id: number } }): number {
  if (!req.user) {
    throw new AppError(401, 'AUTH_REQUIRED', '请先登录');
  }

  return req.user.id;
}

router.use(authRequired);

router.get('/wallet', (req, res) => {
  const userId = requireUserId(req);
  const wallet = getWallet(userId);

  res.json({
    ok: true,
    data: {
      wallet,
      aiCost: AI_PLAN_COST,
      coachCost: AI_COACH_COST,
      packages: rechargePackages,
      transactions: listTransactions(userId, 20),
    },
    error: null,
  });
});

router.post('/redeem', (req, res) => {
  const userId = requireUserId(req);
  const body = parseBody(redeemSchema, req.body);
  const result = redeemCode(userId, body.code);

  res.json({
    ok: true,
    data: { ...result, wallet: getWallet(userId), transactions: listTransactions(userId, 20) },
    error: null,
  });
});

router.post('/recharge', (req, res) => {
  const userId = requireUserId(req);
  const body = parseBody(rechargeSchema, req.body);
  const result = recharge(userId, body.packageId);

  res.json({
    ok: true,
    data: {
      balance: result.balance,
      package: result.package,
      wallet: getWallet(userId),
      transactions: listTransactions(userId, 20),
    },
    error: null,
  });
});

export default router;
