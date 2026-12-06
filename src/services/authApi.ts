import type {
  AuthTokenResponse,
  LoginPayload,
  RegisterPayload,
  TwoFactorVerifyPayload,
} from '../types/auth';
import { ApiError } from './api';

export const AUTH_API_BASE_URL =
  import.meta.env.VITE_AUTH_API_BASE_URL?.replace(/\/$/, '') || '';

export function isAuthServiceConfigured(): boolean {
  return AUTH_API_BASE_URL.length > 0;
}

const AUTH_REQUEST_TIMEOUT_MS = 12_000;

let inMemoryAccessToken: string | null = null;
let refreshPromise: Promise<AuthTokenResponse | null> | null = null;

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token && token.trim().length > 0 ? token.trim() : null;
}

export function clearAccessToken(): void {
  inMemoryAccessToken = null;
}

function assertAuthConfigured(): void {
  if (!isAuthServiceConfigured()) {
    throw new ApiError(
      'El servicio de cuentas (pichanguinha-auth) aún está en despliegue. Pronto podrás iniciar sesión.',
      { status: 503 }
    );
  }
}

async function extractProblemMessage(response: Response): Promise<{
  title: string | null;
  detail: string | null;
}> {
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('json')) {
    try {
      const body = (await response.json()) as {
        title?: unknown;
        detail?: unknown;
        message?: unknown;
        error?: unknown;
      };
      const title =
        typeof body.title === 'string' && body.title.trim()
          ? body.title.trim()
          : typeof body.error === 'string' && body.error.trim()
          ? body.error.trim()
          : null;
      const detail =
        typeof body.detail === 'string' && body.detail.trim()
          ? body.detail.trim()
          : typeof body.message === 'string' && body.message.trim()
          ? body.message.trim()
          : null;
      return { title, detail };
    } catch {
      return { title: null, detail: null };
    }
  }
  return { title: null, detail: null };
}

async function authFetchJson<T>(
  path: string,
  init?: RequestInit & { attachBearer?: boolean; skipAutoRefresh?: boolean }
): Promise<T> {
  assertAuthConfigured();

  const { attachBearer = false, skipAutoRefresh = false, ...restInit } = init ?? {};
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), AUTH_REQUEST_TIMEOUT_MS);

  const executeRequest = async (bearerToken: string | null) => {
    const headers = new Headers(restInit.headers);
    headers.set('Accept', 'application/json');
    if (restInit.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (attachBearer && bearerToken) {
      headers.set('Authorization', `Bearer ${bearerToken}`);
    }

    return fetch(`${AUTH_API_BASE_URL}${path}`, {
      ...restInit,
      headers,
      credentials: 'include',
      signal: restInit.signal ?? controller.signal,
    });
  };

  try {
    let response = await executeRequest(inMemoryAccessToken);

    if (response.status === 401 && attachBearer && !skipAutoRefresh) {
      const refreshed = await refreshSessionOnce();
      if (refreshed?.accessToken) {
        response = await executeRequest(refreshed.accessToken);
      }
    }

    if (!response.ok) {
      const { title, detail } = await extractProblemMessage(response);
      const message =
        detail ?? title ?? `Error ${response.status} al comunicarse con el servicio de cuentas.`;
      throw new ApiError(message, {
        status: response.status,
        title,
        detail,
      });
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Tiempo de espera agotado al conectar con el servicio de cuentas.', {
        isTimeout: true,
        cause: err,
      });
    }
    throw new ApiError('No se pudo conectar con el servicio de autenticación.', { cause: err });
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/**
 * Ejecuta como máximo una petición `/refresh` simultánea aunque múltiples llamadas
 * concurrentes expiren por 401 al mismo tiempo (evita falsa detección de reuso de token).
 */
export async function refreshSessionOnce(): Promise<AuthTokenResponse | null> {
  if (!isAuthServiceConfigured()) {
    return null;
  }
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = authFetchJson<AuthTokenResponse>('/v1/auth/refresh', {
    method: 'POST',
    skipAutoRefresh: true,
  })
    .then((data) => {
      if (data?.accessToken) {
        setAccessToken(data.accessToken);
        return data;
      }
      clearAccessToken();
      return null;
    })
    .catch(() => {
      clearAccessToken();
      return null;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

export const authApi = {
  refresh: () => refreshSessionOnce(),
  login: async (payload: LoginPayload) => {
    const res = await authFetchJson<AuthTokenResponse>('/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAutoRefresh: true,
    });
    if (res.accessToken) {
      setAccessToken(res.accessToken);
    }
    return res;
  },
  verifyTwoFactor: async (payload: TwoFactorVerifyPayload) => {
    const res = await authFetchJson<AuthTokenResponse>('/v1/auth/2fa/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAutoRefresh: true,
    });
    if (res.accessToken) {
      setAccessToken(res.accessToken);
    }
    return res;
  },
  register: async (payload: RegisterPayload) => {
    const res = await authFetchJson<AuthTokenResponse>('/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAutoRefresh: true,
    });
    if (res.accessToken) {
      setAccessToken(res.accessToken);
    }
    return res;
  },
  logout: async () => {
    try {
      if (isAuthServiceConfigured()) {
        await authFetchJson<void>('/v1/auth/logout', {
          method: 'POST',
          skipAutoRefresh: true,
        });
      }
    } finally {
      clearAccessToken();
    }
  },
  forgotPassword: (email: string) =>
    authFetchJson<{ message?: string }>('/v1/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
      skipAutoRefresh: true,
    }),
  resetPassword: (token: string, newPassword: string) =>
    authFetchJson<{ message?: string }>('/v1/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
      skipAutoRefresh: true,
    }),
};
