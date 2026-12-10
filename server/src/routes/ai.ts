import { Router } from 'express';
import { z } from 'zod';
import { AppError, asyncHandler } from '../lib/errors.js';
import { parseBody } from '../lib/validate.js';
import { authRequired } from '../middleware/auth.js';
import {
  deleteAiCredential,
  getAiCredential,
  getAiKeyPublic,
  saveAiCredential,
} from '../services/aiKeys.js';
import { testAiCredential } from '../services/ai.js';

const router = Router();

const settingsSchema = z.object({
  baseUrl: z
    .string()
    .trim()
    .url('接口地址格式不正确')
    .max(200, '接口地址过长')
    .refine((value) => /^https?:\/\//i.test(value), '接口地址必须以 http:// 或 https:// 开头'),
  model: z.string().trim().min(1, '请填写模型名称').max(80, '模型名称过长'),
  apiKey: z.string().trim().min(8, '接口密钥至少 8 位').max(300, '接口密钥过长'),
});

function requireUserId(req: { user?: { id: number } }): number {
  if (!req.user) {
    throw new AppError(401, 'AUTH_REQUIRED', '请先登录');
  }

  return req.user.id;
}

router.use(authRequired);

router.get('/settings', (req, res) => {
  const userId = requireUserId(req);

  res.json({ ok: true, data: { settings: getAiKeyPublic(userId) }, error: null });
});

router.put('/settings', (req, res) => {
  const userId = requireUserId(req);
  const body = parseBody(settingsSchema, req.body);

  saveAiCredential(userId, {
    baseUrl: body.baseUrl.replace(/\/+$/, ''),
    model: body.model,
    apiKey: body.apiKey,
  });

  res.json({ ok: true, data: { settings: getAiKeyPublic(userId) }, error: null });
});

router.delete('/settings', (req, res) => {
  const userId = requireUserId(req);
  deleteAiCredential(userId);

  res.json({ ok: true, data: { settings: getAiKeyPublic(userId) }, error: null });
});

router.post(
  '/settings/test',
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const body = parseBody(settingsSchema.partial({ model: true, apiKey: true }), req.body);
    const saved = getAiCredential(userId);
    const credential = {
      baseUrl: (body.baseUrl ?? saved?.baseUrl ?? '').replace(/\/+$/, ''),
      model: body.model ?? saved?.model ?? '',
      apiKey: body.apiKey ?? saved?.apiKey ?? '',
    };

    if (!credential.baseUrl || !credential.apiKey) {
      throw new AppError(400, 'AI_KEY_REQUIRED', '请先填写接口地址与接口密钥');
    }

    const result = await testAiCredential(credential);

    res.json({ ok: true, data: { success: true, models: result.models }, error: null });
  }),
);

export default router;
