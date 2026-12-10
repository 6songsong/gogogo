import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const from = resolve(serverDir, 'src/db/schema.sql');
const to = resolve(serverDir, 'dist/db/schema.sql');

mkdirSync(dirname(to), { recursive: true });
copyFileSync(from, to);
console.log('[build] 已复制 schema.sql 到 dist/db/');
