import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../lib/errors.js';
import { parseBody } from '../lib/validate.js';
import { buildNutritionPlan, dietGoals } from '../services/nutrition.js';
import {
  addEntry,
  createCustomFood,
  deleteCustomFood,
  deleteEntry,
  getDayLog,
  listFoods,
  mealKeys,
  updateEntry,
} from '../services/foodLog.js';
import { authRequired } from '../middleware/auth.js';
import { buildRecommendation } from '../services/recommend.js';

const router = Router();

const querySchema = z.object({
  goal: z.enum(dietGoals, { message: '饮食目标不正确' }).optional(),
});

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;

  const time = new Date(`${value}T00:00:00Z`).getTime();

  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

const dateField = z.string().refine(isValidDate, '日期格式不正确');

const dayQuerySchema = z.object({
  date: dateField,
  goal: z.enum(dietGoals, { message: '饮食目标不正确' }).optional(),
});

const foodQuerySchema = z.object({
  q: z.string().trim().max(20, '搜索关键词过长').optional(),
});

const customFoodSchema = z.object({
  name: z.string().trim().min(1, '请填写食物名称').max(20, '食物名称最多 20 字'),
  kcal: z.number().min(0, '热量不能为负').max(900, '每 100 克热量过高'),
  protein: z.number().min(0).max(100).default(0),
  carbs: z.number().min(0).max(100).default(0),
  fat: z.number().min(0).max(100).default(0),
});

const entrySchema = z.object({
  date: dateField,
  meal: z.enum(mealKeys, { message: '餐次不正确' }),
  foodId: z.number().int().positive(),
  grams: z.number().min(1, '份量至少 1 克').max(5000, '份量最多 5000 克'),
});

const patchEntrySchema = z
  .object({
    grams: z.number().min(1, '份量至少 1 克').max(5000, '份量最多 5000 克').optional(),
    meal: z.enum(mealKeys, { message: '餐次不正确' }).optional(),
  })
  .refine((value) => value.grams !== undefined || value.meal !== undefined, {
    message: '没有需要修改的内容',
  });

router.use(authRequired);

function requireUserId(req: { user?: { id: number } }): number {
  if (!req.user) {
    throw new AppError(401, 'AUTH_REQUIRED', '请先登录');
  }

  return req.user.id;
}

router.get('/plan', (req, res) => {
  const userId = requireUserId(req);
  const parsed = querySchema.safeParse(req.query);

  if (!parsed.success) {
    throw new AppError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? '参数不正确');
  }

  const plan = buildNutritionPlan(userId, parsed.data.goal);

  res.json({ ok: true, data: { plan }, error: null });
});

router.get('/foods', (req, res) => {
  const userId = requireUserId(req);
  const parsed = foodQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    throw new AppError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? '参数不正确');
  }

  res.json({ ok: true, data: { foods: listFoods(userId, parsed.data.q ?? '') }, error: null });
});

router.post('/foods', (req, res) => {
  const userId = requireUserId(req);
  const body = parseBody(customFoodSchema, req.body);
  const food = createCustomFood(userId, body);

  res.status(201).json({ ok: true, data: { food }, error: null });
});

router.delete('/foods/:id', (req, res) => {
  const userId = requireUserId(req);
  const foodId = Number(req.params.id);

  if (!Number.isInteger(foodId) || foodId <= 0) {
    throw new AppError(404, 'NOT_FOUND', '食物不存在或不可删除');
  }

  deleteCustomFood(userId, foodId);
  res.json({ ok: true, data: { success: true }, error: null });
});

router.get('/day', (req, res) => {
  const userId = requireUserId(req);
  const parsed = dayQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    throw new AppError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? '参数不正确');
  }

  const log = getDayLog(userId, parsed.data.date, parsed.data.goal);

  res.json({ ok: true, data: { log }, error: null });
});

router.get('/recommendations', (req, res) => {
  const userId = requireUserId(req);
  const parsed = dayQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    throw new AppError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message ?? '参数不正确');
  }

  const recommendation = buildRecommendation(userId, parsed.data.date, parsed.data.goal);

  res.json({ ok: true, data: { recommendation }, error: null });
});

router.post('/entries', (req, res) => {
  const userId = requireUserId(req);
  const body = parseBody(entrySchema, req.body);
  const entry = addEntry(userId, body);

  res.status(201).json({ ok: true, data: { entry }, error: null });
});

router.patch('/entries/:id', (req, res) => {
  const userId = requireUserId(req);
  const entryId = Number(req.params.id);

  if (!Number.isInteger(entryId) || entryId <= 0) {
    throw new AppError(404, 'NOT_FOUND', '记录不存在或已删除');
  }

  const body = parseBody(patchEntrySchema, req.body);
  const entry = updateEntry(userId, entryId, body);

  res.json({ ok: true, data: { entry }, error: null });
});

router.delete('/entries/:id', (req, res) => {
  const userId = requireUserId(req);
  const entryId = Number(req.params.id);

  if (!Number.isInteger(entryId) || entryId <= 0) {
    throw new AppError(404, 'NOT_FOUND', '记录不存在或已删除');
  }

  deleteEntry(userId, entryId);
  res.json({ ok: true, data: { success: true }, error: null });
});

export default router;
