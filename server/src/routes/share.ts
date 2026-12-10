import { Router } from 'express';
import { AppError } from '../lib/errors.js';
import { getPlanByShareToken } from '../services/plans.js';

const router = Router();

router.get('/plans/:token', (req, res) => {
  const token = String(req.params.token ?? '').trim();

  if (!token) {
    throw new AppError(404, 'NOT_FOUND', '分享链接无效或已失效');
  }

  const shared = getPlanByShareToken(token);

  if (!shared) {
    throw new AppError(404, 'NOT_FOUND', '分享链接无效或已失效');
  }

  res.json({
    ok: true,
    data: {
      plan: shared.plan,
      authorNickname: shared.authorNickname,
    },
    error: null,
  });
});

export default router;
