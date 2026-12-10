import type { z } from 'zod';
import { AppError } from './errors.js';

export function parseBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.output<S> {
  const result = schema.safeParse(body);

  if (!result.success) {
    const first = result.error.issues[0];
    throw new AppError(400, 'VALIDATION_ERROR', first?.message ?? '请求参数不正确');
  }

  return result.data;
}
