import type { ErrorRequestHandler } from 'express';
import { AppError } from '../lib/errors.js';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.status).json({
      ok: false,
      data: null,
      error: { code: err.code, message: err.message },
    });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      ok: false,
      data: null,
      error: { code: 'VALIDATION_ERROR', message: '请求体不是合法的 JSON' },
    });
    return;
  }

  console.error('[server] 未处理异常', err);
  res.status(500).json({
    ok: false,
    data: null,
    error: { code: 'INTERNAL_ERROR', message: '服务器开小差了，请稍后再试' },
  });
};
