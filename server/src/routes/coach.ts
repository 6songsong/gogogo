import { Router } from 'express';
import { z } from 'zod';
import { env } from '../env.js';
import { AppError, asyncHandler } from '../lib/errors.js';
import { parseBody } from '../lib/validate.js';
import { authRequired } from '../middleware/auth.js';
import { coachRateLimit } from '../middleware/rateLimit.js';
import { getAiCredential, type AiCredential } from '../services/aiKeys.js';
import { AI_COACH_COST, getWallet, spendTokens } from '../services/billing.js';
import { askCoach } from '../services/coach.js';

const router = Router();

const askSchema = z.object({
  question: z.string().trim().min(2, '问题至少 2 个字').max(500, '问题最多 500 字'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(1200, '单条历史内容过长'),
      }),
    )
    .max(8, '历史消息过多')
    .optional(),
});

function requireUserId(req: { user?: { id: number } }): number {
  if (!req.user) {
    throw new AppError(401, 'AUTH_REQUIRED', '请先登录');
  }

  return req.user.id;
}

/** 平台统一提供的接口密钥，未配置时返回 null。 */
function getPlatformCredential(): AiCredential | null {
  if (!env.AI_API_KEY) {
    return null;
  }

  return {
    baseUrl: env.AI_BASE_URL ?? 'https://api.deepseek.com/v1',
    apiKey: env.AI_API_KEY,
    model: env.AI_MODEL,
  };
}

router.use(authRequired);

router.get('/info', (req, res) => {
  const userId = requireUserId(req);
  const wallet = getWallet(userId);

  res.json({
    ok: true,
    data: {
      ownKey: Boolean(getAiCredential(userId)),
      platformAvailable: Boolean(getPlatformCredential()),
      coachCost: AI_COACH_COST,
      balance: wallet.tokens,
    },
    error: null,
  });
});

router.post(
  '/ask',
  coachRateLimit,
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const body = parseBody(askSchema, req.body);
    const ownCredential = getAiCredential(userId);

    let credential = ownCredential;
    let usingPlatform = false;

    if (!credential) {
      const platformCredential = getPlatformCredential();

      if (!platformCredential) {
        throw new AppError(
          400,
          'AI_KEY_REQUIRED',
          '平台智能服务未配置，请先在「智能设置」中填写自己的接口密钥',
        );
      }

      const wallet = getWallet(userId);

      if (wallet.tokens < AI_COACH_COST) {
        throw new AppError(
          402,
          'AI_QUOTA_EXCEEDED',
          `平台智能额度不足（每次提问消耗 ${AI_COACH_COST} 额度），请充值或在「智能设置」中填写自己的接口密钥`,
        );
      }

      credential = platformCredential;
      usingPlatform = true;
    }

    const answer = await askCoach(
      body.question,
      body.history ?? [],
      credential,
      usingPlatform ? 'platform' : 'own',
    );

    if (usingPlatform) {
      spendTokens(userId, AI_COACH_COST, '新手教练提问');
    }

    res.json({
      ok: true,
      data: {
        answer,
        billing: { usedPlatform: usingPlatform, cost: usingPlatform ? AI_COACH_COST : 0 },
      },
      error: null,
    });
  }),
);

export default router;
