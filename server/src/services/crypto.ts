import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { env } from '../env.js';

const KEY = scryptSync(env.SECRET_KEY ?? env.JWT_SECRET, 'fitlab-secret-v1', 32);

/** AES-256-GCM 加密，输出 iv.tag.cipher 的 base64 拼接。 */
export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);

  return `${iv.toString('base64')}.${cipher.getAuthTag().toString('base64')}.${encrypted.toString('base64')}`;
}

export function decryptSecret(payload: string): string {
  const [ivPart, tagPart, dataPart] = payload.split('.');

  if (!ivPart || !tagPart || !dataPart) {
    throw new Error('密钥数据损坏');
  }

  const decipher = createDecipheriv('aes-256-gcm', KEY, Buffer.from(ivPart, 'base64'));
  decipher.setAuthTag(Buffer.from(tagPart, 'base64'));

  return Buffer.concat([decipher.update(Buffer.from(dataPart, 'base64')), decipher.final()]).toString(
    'utf8',
  );
}
