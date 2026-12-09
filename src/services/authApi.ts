import type {
  AdminUserRow,
  AuthHealthStatus,
  AuthTokenResponse,
  ChangePasswordPayload,
  LoginPayload,
  PageResponse,
  RegisterPayload,
  RecoveryCodesResponse,
  SessionInfo,
  TwoFactorActionPayload,
  TwoFactorEnableResponse,
  TwoFactorSetupResponse,
  TwoFactorStatus,
  TwoFactorVerifyPayload,
  UpdatePreferencesPayload,
  UpdateProfilePayload,
  UserProfile,
  UserRole,
} from '../types/auth';
import { ApiError } from './api';

export function getAuthApiBaseUrl(): string {
  return import.meta.env.VITE_AUTH_API_BASE_URL?.replace(/\/$/, '') || '';
}

export const AUTH_API_BASE_URL = getAuthApiBaseUrl();

export function isAuthServiceConfigured(): boolean {
  return getAuthApiBaseUrl().length > 0;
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

function assertAuthConfigured(): string {
  const baseUrl = getAuthApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError(
      'El servicio de cuentas (pichanguinha-auth) aún está en despliegue. Pronto podrás iniciar sesión.',
      { status: 503 }
    );
  }
  return baseUrl;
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
  const baseUrl = assertAuthConfigured();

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

    return fetch(`${baseUrl}${path}`, {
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
  logoutAll: async () => {
    try {
      if (isAuthServiceConfigured()) {
        await authFetchJson<void>('/v1/auth/logout-all', {
          method: 'POST',
          attachBearer: true,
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
  getProfile: () =>
    authFetchJson<UserProfile>('/v1/me/profile', {
      attachBearer: true,
    }),
  updateProfile: (payload: UpdateProfilePayload) =>
    authFetchJson<UserProfile>('/v1/me/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
      attachBearer: true,
    }),
  updatePreferences: (payload: UpdatePreferencesPayload) =>
    authFetchJson<UserProfile>('/v1/me/preferences', {
      method: 'PATCH',
      body: JSON.stringify(payload),
      attachBearer: true,
    }),
  changePassword: (payload: ChangePasswordPayload) =>
    authFetchJson<void>('/v1/me/password', {
      method: 'PUT',
      body: JSON.stringify(payload),
      attachBearer: true,
    }),
  listSessions: () =>
    authFetchJson<SessionInfo[]>('/v1/me/sessions', {
      attachBearer: true,
    }),
  revokeSession: (sessionId: string) =>
    authFetchJson<void>(`/v1/me/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
      attachBearer: true,
    }),
  getTwoFactorStatus: () =>
    authFetchJson<TwoFactorStatus>('/v1/me/2fa/status', {
      attachBearer: true,
    }),
  setupTwoFactor: () =>
    authFetchJson<TwoFactorSetupResponse>('/v1/me/2fa/setup', {
      method: 'POST',
      attachBearer: true,
    }),
  enableTwoFactor: (code: string) =>
    authFetchJson<TwoFactorEnableResponse>('/v1/me/2fa/enable', {
      method: 'POST',
      body: JSON.stringify({ code }),
      attachBearer: true,
    }),
  disableTwoFactor: (payload: TwoFactorActionPayload) =>
    authFetchJson<void>('/v1/me/2fa/disable', {
      method: 'POST',
      body: JSON.stringify(payload),
      attachBearer: true,
    }),
  regenerateRecoveryCodes: (payload: TwoFactorActionPayload) =>
    authFetchJson<RecoveryCodesResponse>('/v1/me/2fa/recovery-codes/regenerate', {
      method: 'POST',
      body: JSON.stringify(payload),
      attachBearer: true,
    }),
  listAdminUsers: (params?: { page?: number; size?: number; q?: string }) => {
    const query = new URLSearchParams();
    query.set('page', String(params?.page ?? 0));
    query.set('size', String(params?.size ?? 10));
    if (params?.q && params.q.trim().length > 0) {
      query.set('q', params.q.trim());
    }
    return authFetchJson<PageResponse<AdminUserRow>>(`/v1/admin/users?${query.toString()}`, {
      attachBearer: true,
    });
  },
  updateAdminUserRole: (userId: string, role: UserRole) =>
    authFetchJson<AdminUserRow>(`/v1/admin/users/${encodeURIComponent(userId)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
      attachBearer: true,
    }),
  updateAdminUserStatus: (userId: string, enabled: boolean) =>
    authFetchJson<AdminUserRow>(`/v1/admin/users/${encodeURIComponent(userId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled }),
      attachBearer: true,
    }),
};

/** Consulta no intrusiva del endpoint /v1/health de pichanguinha-auth. */
export async function getAuthHealth(signal?: AbortSignal): Promise<AuthHealthStatus | null> {
  if (!isAuthServiceConfigured()) {
    return null;
  }
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5_000);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    const res = await fetch(`${getAuthApiBaseUrl()}/v1/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!res.ok) {
      return null;
    }
    return (await res.json()) as AuthHealthStatus;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}
