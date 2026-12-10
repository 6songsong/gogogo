import { Router } from 'express';
import { z } from 'zod';
import { env } from '../env.js';
import { AppError, asyncHandler } from '../lib/errors.js';
import { parseBody } from '../lib/validate.js';
import { authRequired } from '../middleware/auth.js';
import { aiRateLimit } from '../middleware/rateLimit.js';
import { generatePlanWithAi } from '../services/ai.js';
import { getAiCredential } from '../services/aiKeys.js';
import { AI_PLAN_COST, getWallet, spendTokens } from '../services/billing.js';
import { buildPlan } from '../services/planEngine.js';
import {
  equipmentAccessLevels,
  muscleGroups,
  planContentSchema,
  planGoals,
  planLevels,
  planTypes,
  type BuiltPlan,
  type PlanGoal,
  type PlanInput,
  type PlanType,
} from '../services/planSchema.js';
import {
  createPlan,
  deletePlan,
  ensureShareToken,
  getLatestPlan,
  getPlan,
  listPlans,
  revokeShareToken,
} from '../services/plans.js';
import { getProfile } from '../services/profile.js';

const router = Router();

const goalLabels: Record<PlanGoal, string> = {
  fat_loss: '减脂',
  muscle_gain: '增肌',
  shaping: '塑形',
  strength: '力量',
  endurance: '体能',
};

const typeLabels: Record<PlanType, string> = {
  '3month': '三月计划',
  '1month': '一月计划',
  '1week': '一周计划',
  '5day': '一周五练',
  '3day': '一周三练',
};

const planInputSchema = z.object({
  type: z.enum(planTypes, { message: '计划类型不正确' }),
  goal: z.enum(planGoals, { message: '训练目标不正确' }).default('fat_loss'),
  level: z.enum(planLevels, { message: '训练水平不正确' }).default('beginner'),
  daysPerWeek: z.number().int().min(1).max(7).default(3),
  sessionMinutes: z.number().int().min(15).max(180).default(60),
  equipment: z.enum(equipmentAccessLevels, { message: '器械条件不正确' }).default('none'),
  injuries: z.string().trim().max(200, '伤病描述最多 200 字').nullish(),
  focusMuscles: z.array(z.enum(muscleGroups, { message: '肌群不正确' })).max(6, '最多选择 6 个肌群').optional(),
});

const savePlanSchema = z.object({
  type: z.enum(planTypes, { message: '计划类型不正确' }),
  title: z.string().trim().min(1, '计划标题不能为空').max(60, '计划标题最多 60 字'),
  goal: z.enum(planGoals, { message: '训练目标不正确' }),
  level: z.enum(planLevels, { message: '训练水平不正确' }),
  source: z.enum(['builtin', 'ai'], { message: '计划来源不正确' }),
  content: planContentSchema,
});

function toPlanInput(body: z.infer<typeof planInputSchema>): PlanInput {
  return {
    type: body.type,
    goal: body.goal,
    level: body.level,
    daysPerWeek: body.daysPerWeek,
    sessionMinutes: body.sessionMinutes,
    equipment: body.equipment,
    injuries: body.injuries ?? undefined,
    focusMuscles: body.focusMuscles && body.focusMuscles.length > 0 ? body.focusMuscles : undefined,
  };
}

function requireUserId(req: { user?: { id: number } }): number {
  if (!req.user) {
    throw new AppError(401, 'AUTH_REQUIRED', '请先登录');
  }

  return req.user.id;
}

router.use(authRequired);

router.get('/', (req, res) => {
  const userId = requireUserId(req);
  res.json({ ok: true, data: { plans: listPlans(userId) }, error: null });
});

router.get('/active', (req, res) => {
  const userId = requireUserId(req);
  const plan = getLatestPlan(userId);

  if (!plan) {
    res.json({ ok: true, data: { active: null }, error: null });
    return;
  }

  const created = new Date(plan.createdAt);
  const weeksSince = Math.floor((Date.now() - created.getTime()) / (7 * 24 * 60 * 60 * 1000));
  const weekIndex = Math.min(Math.max(weeksSince + 1, 1), plan.content.cycleWeeks);
  const week =
    plan.content.weeks.find((item) => item.weekIndex === weekIndex) ?? plan.content.weeks[0];
  const weekday = ((new Date().getDay() + 6) % 7) + 1;
  const day = week?.days.find((item) => item.dayIndex === weekday) ?? null;

  res.json({
    ok: true,
    data: {
      active: {
        plan: {
          id: plan.id,
          type: plan.type,
          title: plan.title,
          goal: plan.goal,
          level: plan.level,
          source: plan.source,
          cycleWeeks: plan.cycleWeeks,
          frequencyPerWeek: plan.frequencyPerWeek,
          createdAt: plan.createdAt,
        },
        weekIndex,
        weekFocus: week?.focus ?? '',
        day,
      },
    },
    error: null,
  });
});

router.post('/match', (req, res) => {
  requireUserId(req);
  const input = toPlanInput(parseBody(planInputSchema, req.body));
  const plan = buildPlan(input);

  res.json({ ok: true, data: { plan }, error: null });
});

router.post(
  '/generate',
  aiRateLimit,
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const input = toPlanInput(parseBody(planInputSchema, req.body));
    const profile = getProfile(userId);

    const ownCredential = getAiCredential(userId);
    let usingPlatform = false;

    if (!ownCredential) {
      if (!env.AI_API_KEY) {
        throw new AppError(
          400,
          'AI_KEY_REQUIRED',
          '平台智能服务未配置，请先在「智能设置」中填写自己的接口密钥',
        );
      }

      const wallet = getWallet(userId);

      if (wallet.tokens < AI_PLAN_COST) {
        throw new AppError(
          402,
          'AI_QUOTA_EXCEEDED',
          `平台智能额度不足（每次消耗 ${AI_PLAN_COST} 额度），请充值或在「智能设置」中填写自己的接口密钥`,
        );
      }

      usingPlatform = true;
    }

    const content = await generatePlanWithAi(
      {
        ...input,
        gender: profile?.gender,
        age: profile?.age,
        heightCm: profile?.heightCm,
      },
      ownCredential,
    );

    if (usingPlatform) {
      spendTokens(userId, AI_PLAN_COST, '智能生成计划');
    }

    const plan: BuiltPlan = {
      type: input.type,
      title: `${goalLabels[input.goal]} · ${typeLabels[input.type]}`,
      goal: input.goal,
      level: input.level,
      source: 'ai',
      content,
    };

    res.json({
      ok: true,
      data: { plan, billing: { usedPlatform: usingPlatform, cost: usingPlatform ? AI_PLAN_COST : 0 } },
      error: null,
    });
  }),
);

router.get('/:id', (req, res) => {
  const userId = requireUserId(req);
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(404, 'NOT_FOUND', '计划不存在或已删除');
  }

  const plan = getPlan(userId, id);

  if (!plan) {
    throw new AppError(404, 'NOT_FOUND', '计划不存在或已删除');
  }

  res.json({ ok: true, data: { plan }, error: null });
});

router.post('/', (req, res) => {
  const userId = requireUserId(req);
  const body = parseBody(savePlanSchema, req.body);
  const plan = createPlan(userId, body);

  res.status(201).json({ ok: true, data: { plan }, error: null });
});

router.delete('/:id', (req, res) => {
  const userId = requireUserId(req);
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0 || !deletePlan(userId, id)) {
    throw new AppError(404, 'NOT_FOUND', '计划不存在或已删除');
  }

  res.json({ ok: true, data: { success: true }, error: null });
});

router.post('/:id/share', (req, res) => {
  const userId = requireUserId(req);
  const id = Number(req.params.id);
  const shareToken = Number.isInteger(id) && id > 0 ? ensureShareToken(userId, id) : null;

  if (!shareToken) {
    throw new AppError(404, 'NOT_FOUND', '计划不存在或已删除');
  }

  res.json({ ok: true, data: { shareToken }, error: null });
});

router.delete('/:id/share', (req, res) => {
  const userId = requireUserId(req);
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0 || !revokeShareToken(userId, id)) {
    throw new AppError(404, 'NOT_FOUND', '计划不存在或已删除');
  }

  res.json({ ok: true, data: { success: true }, error: null });
});

export default router;
