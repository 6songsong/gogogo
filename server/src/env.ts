import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';
import { z } from 'zod';

const srcDir = dirname(fileURLToPath(import.meta.url));
export const rootDir = resolve(srcDir, '..', '..');

config({ path: resolve(rootDir, '.env') });

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET 至少需要 16 个字符'),
  SECRET_KEY: z.string().min(16).optional(),
  COOKIE_SECURE: z
    .string()
    .optional()
    .transform((value) => value === 'true'),
  DB_PATH: z.string().default('./server/data/app.db'),
  AI_BASE_URL: z.string().optional(),
  AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().default('deepseek-v4.1-flash'),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(45000),
  RUGBY_INVITE_CODE: z.string().default('RUGBY2026'),
  ADMIN_NICKNAME: z.string().default('admin'),
  ADMIN_PASSWORD: z.string().min(6).default('admin123456'),
  ADMIN_PASSWORD_RESET: z
    .string()
    .optional()
    .transform((value) => value === 'true'),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('[env] 环境变量校验失败：');
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.') || '(root)'}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;
