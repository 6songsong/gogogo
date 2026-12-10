import { Router } from 'express';
import { getHomeSections } from '../services/settings.js';

const router = Router();

router.get('/layout', (_req, res) => {
  res.json({ ok: true, data: { homeSections: getHomeSections() }, error: null });
});

export default router;
