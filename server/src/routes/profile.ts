import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../lib/errors.js';
import { parseBody } from '../lib/validate.js';
import { authRequired } from '../middleware/auth.js';
import { getProfile, upsertProfile } from '../services/profile.js';

const router = Router();

const profileSchema = z.object({
  gender: z.enum(['male', 'female', 'other'], { message: '性别取值不正确' }).nullish(),
  age: z.number().int().min(10, '年龄需在 10-100 之间').max(100, '年龄需在 10-100 之间').nullish(),
  heightCm: z
    .number()
    .min(100, '身高需在 100-250cm 之间')
    .max(250, '身高需在 100-250cm 之间')
    .nullish(),
  goal: z
    .enum(['fat_loss', 'muscle_gain', 'shaping', 'strength', 'endurance'], {
      message: '训练目标取值不正确',
    })
    .nullish(),
  level: z.enum(['beginner', 'intermediate'], { message: '训练水平取值不正确' }).nullish(),
  daysPerWeek: z.number().int().min(1).max(7).nullish(),
  equipment: z.enum(['none', 'dumbbell', 'gym'], { message: '器械条件取值不正确' }).nullish(),
  sessionMinutes: z.number().int().min(15).max(180).nullish(),
  injuries: z.string().trim().max(200, '伤病描述最多 200 字').nullish(),
});

router.use(authRequired);

router.get('/', (req, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError(401, 'AUTH_REQUIRED', '请先登录');
  }

  res.json({ ok: true, data: { profile: getProfile(userId) }, error: null });
});

router.put('/', (req, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError(401, 'AUTH_REQUIRED', '请先登录');
  }

  const body = parseBody(profileSchema, req.body);
  const current = getProfile(userId);

  const profile = upsertProfile(userId, {
    gender: body.gender !== undefined ? body.gender : (current?.gender ?? null),
    age: body.age !== undefined ? body.age : (current?.age ?? null),
    heightCm: body.heightCm !== undefined ? body.heightCm : (current?.heightCm ?? null),
    goal: body.goal !== undefined ? body.goal : (current?.goal ?? null),
    level: body.level !== undefined ? body.level : (current?.level ?? null),
    daysPerWeek: body.daysPerWeek !== undefined ? body.daysPerWeek : (current?.daysPerWeek ?? null),
    equipment: body.equipment !== undefined ? body.equipment : (current?.equipment ?? null),
    sessionMinutes:
      body.sessionMinutes !== undefined ? body.sessionMinutes : (current?.sessionMinutes ?? null),
    injuries: body.injuries !== undefined ? body.injuries : (current?.injuries ?? null),
  });

  res.json({ ok: true, data: { profile }, error: null });
});

export default router;
