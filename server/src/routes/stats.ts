import { Router } from 'express';
import { AppError } from '../lib/errors.js';
import { authRequired } from '../middleware/auth.js';
import { getOverview } from '../services/stats.js';

const router = Router();

router.use(authRequired);

router.get('/overview', (req, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError(401, 'AUTH_REQUIRED', '请先登录');
  }

  res.json({ ok: true, data: { overview: getOverview(userId) }, error: null });
});

export default router;
