import { request } from './client';
import type { HomeSection } from './site';

export type AdminOverview = {
  users: number;
  admins: number;
  plans: number;
  aiPlans: number;
  checkins: number;
  messages: number;
  tokensIssued: number;
  unusedCodes: number;
};

export type AdminUser = {
  id: number;
  nickname: string;
  role: 'user' | 'admin';
  memberLevel: 'free' | 'pro' | 'vip';
  memberExpiresAt: string | null;
  tokens: number;
  planCount: number;
  createdAt: string;
};

export type AdminUserPatch = {
  role?: 'user' | 'admin';
  memberLevel?: 'free' | 'pro' | 'vip';
  memberExpiresAt?: string | null;
  tokensDelta?: number;
};

export type RedeemCode = {
  code: string;
  tokens: number;
  note: string | null;
  usedBy: string | null;
  usedAt: string | null;
  createdAt: string;
};

export function fetchAdminOverview(): Promise<AdminOverview> {
  return request<AdminOverview>('/admin/overview');
}

export function fetchAdminUsers(q = ''): Promise<{ users: AdminUser[] }> {
  const query = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';

  return request<{ users: AdminUser[] }>(`/admin/users${query}`);
}

export function patchAdminUser(id: number, patch: AdminUserPatch): Promise<{ user: AdminUser }> {
  return request<{ user: AdminUser }>(`/admin/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function fetchRedeemCodes(): Promise<{ codes: RedeemCode[] }> {
  return request<{ codes: RedeemCode[] }>('/admin/redeem-codes');
}

export function createRedeemCodes(input: {
  tokens: number;
  count: number;
  note?: string;
}): Promise<{ codes: Array<{ code: string; tokens: number }> }> {
  return request<{ codes: Array<{ code: string; tokens: number }> }>('/admin/redeem-codes', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function fetchAdminSettings(): Promise<{ homeSections: HomeSection[] }> {
  return request<{ homeSections: HomeSection[] }>('/admin/settings');
}

export function saveAdminSettings(input: {
  homeSections: HomeSection[];
}): Promise<{ homeSections: HomeSection[] }> {
  return request<{ homeSections: HomeSection[] }>('/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}
