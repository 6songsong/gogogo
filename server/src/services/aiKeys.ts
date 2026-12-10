import { db } from '../db/index.js';
import { decryptSecret, encryptSecret } from './crypto.js';

export type AiCredential = { baseUrl: string; apiKey: string; model: string };

export type AiKeyPublic = {
  configured: boolean;
  baseUrl: string | null;
  model: string | null;
  keyPreview: string | null;
  updatedAt: string | null;
};

type AiKeyRow = {
  user_id: number;
  base_url: string;
  model: string;
  api_key_enc: string;
  updated_at: string;
};

export function getAiCredential(userId: number): AiCredential | null {
  const row = db.prepare('SELECT * FROM user_ai_keys WHERE user_id = ?').get(userId) as
    | AiKeyRow
    | undefined;

  if (!row) {
    return null;
  }

  try {
    return { baseUrl: row.base_url, model: row.model, apiKey: decryptSecret(row.api_key_enc) };
  } catch {
    return null;
  }
}

export function getAiKeyPublic(userId: number): AiKeyPublic {
  const row = db.prepare('SELECT * FROM user_ai_keys WHERE user_id = ?').get(userId) as
    | AiKeyRow
    | undefined;

  if (!row) {
    return { configured: false, baseUrl: null, model: null, keyPreview: null, updatedAt: null };
  }

  let keyPreview = '••••';

  try {
    const key = decryptSecret(row.api_key_enc);
    keyPreview = `••••${key.slice(-4)}`;
  } catch {
    // 密钥损坏时仍返回已配置状态，用户可重新填写
  }

  return {
    configured: true,
    baseUrl: row.base_url,
    model: row.model,
    keyPreview,
    updatedAt: row.updated_at,
  };
}

export function saveAiCredential(userId: number, credential: AiCredential): void {
  db.prepare(
    `INSERT INTO user_ai_keys (user_id, base_url, model, api_key_enc, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       base_url = excluded.base_url,
       model = excluded.model,
       api_key_enc = excluded.api_key_enc,
       updated_at = excluded.updated_at`,
  ).run(
    userId,
    credential.baseUrl,
    credential.model,
    encryptSecret(credential.apiKey),
    new Date().toISOString(),
  );
}

export function deleteAiCredential(userId: number): void {
  db.prepare('DELETE FROM user_ai_keys WHERE user_id = ?').run(userId);
}
