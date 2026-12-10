import { request } from './client';

export type Overview = {
  streak: number;
  weekCount: number;
  totalCount: number;
  todayCheckedIn: boolean;
  lastCheckinAt: string | null;
  latestWeight: number | null;
  weightChange: number | null;
  recentDays: Array<{ date: string; count: number }>;
};

export type Checkin = {
  id: number;
  planId: number | null;
  dayIndex: number | null;
  durationSec: number | null;
  note: string | null;
  completedAt: string;
};

export function fetchOverview(): Promise<{ overview: Overview }> {
  return request<{ overview: Overview }>('/stats/overview');
}

export function createCheckin(input: {
  planId?: number;
  dayIndex?: number;
  durationSec?: number;
  note?: string;
}): Promise<{ checkin: Checkin; overview: Overview }> {
  return request<{ checkin: Checkin; overview: Overview }>('/checkins', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function fetchCheckins(
  params: { limit?: number; before?: number } = {},
): Promise<{ items: Checkin[]; hasMore: boolean; nextBefore: number | null }> {
  const query = new URLSearchParams();

  if (params.limit) query.set('limit', String(params.limit));
  if (params.before) query.set('before', String(params.before));

  const suffix = query.toString() ? `?${query.toString()}` : '';

  return request<{ items: Checkin[]; hasMore: boolean; nextBefore: number | null }>(
    `/checkins${suffix}`,
  );
}
