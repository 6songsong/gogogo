import { request } from './client';

export type AiSettings = {
  configured: boolean;
  baseUrl: string | null;
  model: string | null;
  keyPreview: string | null;
  updatedAt: string | null;
};

export type AiSettingsInput = {
  baseUrl: string;
  model: string;
  apiKey: string;
};

export function fetchAiSettings(): Promise<{ settings: AiSettings }> {
  return request<{ settings: AiSettings }>('/ai/settings');
}

export function saveAiSettings(input: AiSettingsInput): Promise<{ settings: AiSettings }> {
  return request<{ settings: AiSettings }>('/ai/settings', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function deleteAiSettings(): Promise<{ settings: AiSettings }> {
  return request<{ settings: AiSettings }>('/ai/settings', { method: 'DELETE' });
}

export function testAiSettings(input: {
  baseUrl: string;
  model?: string;
  apiKey?: string;
}): Promise<{ success: boolean; models: number }> {
  return request<{ success: boolean; models: number }>('/ai/settings/test', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
