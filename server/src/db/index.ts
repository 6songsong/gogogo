import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { env, rootDir } from '../env.js';
import { migrate } from './migrate.js';
import { seed } from './seed.js';

const here = dirname(fileURLToPath(import.meta.url));
const dbFile = resolve(rootDir, env.DB_PATH);

mkdirSync(dirname(dbFile), { recursive: true });

export const db = new Database(dbFile);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(readFileSync(resolve(here, 'schema.sql'), 'utf8'));
migrate(db);
seed(db);

console.log(`[db] 已连接：${dbFile}`);
