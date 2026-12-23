// Calls to the C# API (same origin: Vite proxies /api in development).
import type { ProgressData } from './store';

export interface Me {
  email: string;
  name?: string | null;
  picture?: string | null;
}
export interface AuthConfig {
  googleClientId: string;
  devLogin: boolean;
}
export interface ServerProgress {
  version: number;
  progress: ProgressData | null;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public body?: unknown,
  ) {
    super(`API ${status}`);
  }
}

// A request that hangs (server cold start, database unreachable) fails after this long
// instead of leaving "Синхронизация…" on screen forever.
const TIMEOUT_MS = 20_000;

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError(0);
  }
  const text = await res.text();
  const data = text ? JSON.parse(text) : undefined;
  if (!res.ok) throw new ApiError(res.status, data);
  return data as T;
}

export const api = {
  config: () => call<AuthConfig>('GET', '/api/auth/config'),
  me: () => call<Me>('GET', '/api/me'),
  googleLogin: (credential: string) => call<Me>('POST', '/api/auth/google', { credential }),
  devLogin: () => call<Me>('POST', '/api/auth/dev'),
  logout: () => call<void>('POST', '/api/auth/logout'),
  getProgress: () => call<ServerProgress>('GET', '/api/progress'),
  putProgress: (baseVersion: number, progress: ProgressData) =>
    call<ServerProgress>('PUT', '/api/progress', { baseVersion, progress }),
};
