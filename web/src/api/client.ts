export type ApiErrorPayload = { code: string; message: string };

type Envelope<T> = { ok: boolean; data: T; error: ApiErrorPayload | null };

export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
  }
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);

  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`/api${path}`, { ...init, headers, credentials: 'include' }).catch(() => {
    throw new ApiRequestError(0, 'NETWORK_ERROR', '网络连接失败，请检查网络后重试');
  });

  let envelope: Envelope<T> | null = null;

  try {
    envelope = (await res.json()) as Envelope<T>;
  } catch {
    envelope = null;
  }

  if (!res.ok || !envelope || !envelope.ok) {
    const error = envelope?.error ?? {
      code: 'NETWORK_ERROR',
      message: '网络异常，请稍后重试',
    };
    throw new ApiRequestError(res.status, error.code, error.message);
  }

  return envelope.data;
}
