import { request } from './client';

export type BodyRecord = {
  id: number;
  weightKg: number | null;
  bodyFat: number | null;
  waistCm: number | null;
  recordedAt: string;
};

export function fetchBodyRecords(params: { from?: string; to?: string } = {}): Promise<{
  records: BodyRecord[];
}> {
  const query = new URLSearchParams();

  if (params.from) query.set('from', params.from);
  if (params.to) query.set('to', params.to);

  const suffix = query.toString() ? `?${query.toString()}` : '';

  return request<{ records: BodyRecord[] }>(`/body-records${suffix}`);
}

export function createBodyRecord(input: {
  weightKg?: number;
  bodyFat?: number;
  waistCm?: number;
  recordedAt?: string;
}): Promise<{ record: BodyRecord }> {
  return request<{ record: BodyRecord }>('/body-records', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function deleteBodyRecord(id: number): Promise<{ success: boolean }> {
  return request<{ success: boolean }>(`/body-records/${id}`, { method: 'DELETE' });
}
