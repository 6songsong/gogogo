import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../lib/errors.js';
import { buildNutritionPlan, dietGoals } from '../services/nutrition.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();

const querySchema = z.object({
  goal: z.enum(dietGoals, { message: '饮食目标不正确' }).optional(),
});

router.use(authRequired);

router.get('/plan', (req, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError(401, 'AUTH_REQUIRED', '请先登录');
  }

  const parsed = querySchema.safeParse(req.query);

  if (!parsed.success) {
    throw new AppError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? '参数不正确');
  }

  const plan = buildNutritionPlan(userId, parsed.data.goal);

  res.json({ ok: true, data: { plan }, error: null });
});

export default router;
