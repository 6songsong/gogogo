import { rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';

const serverDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const projectRoot = resolve(serverDir, '..');

config({ path: resolve(projectRoot, '.env') });

const dbPath = resolve(projectRoot, process.env.DB_PATH ?? 'server/data/app.db');

for (const suffix of ['', '-shm', '-wal']) {
  rmSync(`${dbPath}${suffix}`, { force: true });
}

console.log(`[db] 已删除 ${dbPath}，下次启动会自动重建并写入种子数据`);
