import type {
  Competition,
  CompetitionLeaders,
  HealthStatus,
  Match,
  MatchBroadcastInfo,
  MatchDetail,
  MatchHighlights,
  Standing,
  Team,
} from '../types/football';
import { getAccessToken, refreshSessionOnce } from './authApi';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || 'http://localhost:8080/api/v1';

const DEFAULT_TIMEOUT_MS = 12_000;

interface ProblemDetailPayload {
  title?: unknown;
  detail?: unknown;
  message?: unknown;
  error?: unknown;
  status?: unknown;
}

export class ApiError extends Error {
  readonly status: number | null;
  readonly title: string | null;
  readonly detail: string | null;
  readonly isTimeout: boolean;

  constructor(
    message: string,
    options?: {
      status?: number | null;
      title?: string | null;
      detail?: string | null;
      isTimeout?: boolean;
      cause?: unknown;
    }
  ) {
    super(message, options?.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = 'ApiError';
    this.status = options?.status ?? null;
    this.title = options?.title ?? null;
    this.detail = options?.detail ?? null;
    this.isTimeout = options?.isTimeout ?? false;
  }
}

export interface ApiRequestOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}

function asNonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

async function parseErrorResponse(response: Response): Promise<{
  title: string | null;
  detail: string | null;
}> {
  const contentType = response.headers.get('content-type') ?? '';
  const isJsonLike =
    contentType.includes('application/problem+json') ||
    contentType.includes('application/json') ||
    contentType.includes('+json');

  if (isJsonLike) {
    try {
      const body = (await response.json()) as ProblemDetailPayload;
      const title = asNonEmptyString(body.title) ?? asNonEmptyString(body.error);
      const detail = asNonEmptyString(body.detail) ?? asNonEmptyString(body.message);
      return { title, detail };
    } catch {
      return { title: null, detail: null };
    }
  }

  try {
    const text = (await response.text()).trim();
    if (text.length > 0 && text.length <= 240 && !text.startsWith('<')) {
      return { title: null, detail: text };
    }
  } catch {
    // Ignore unreadable response body
  }

  return { title: null, detail: null };
}

function formatHttpErrorMessage(
  status: number,
  statusText: string,
  title: string | null,
  detail: string | null
): string {
  if (detail && title && detail.toLowerCase() !== title.toLowerCase()) {
    return `${title} (${status}): ${detail}`;
  }
  if (detail) {
    return `Error ${status}: ${detail}`;
  }
  if (title) {
    return `${title} (${status})`;
  }
  const cleanStatusText = statusText.trim();
  return cleanStatusText ? `Error ${status}: ${cleanStatusText}` : `Error HTTP ${status}`;
}

export function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === 'AbortError') ||
    (err instanceof Error && err.name === 'AbortError')
  );
}

async function fetchJson<T>(
  path: string,
  init?: RequestInit & { timeoutMs?: number }
): Promise<T> {
  const {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    signal: externalSignal,
    headers,
    ...restInit
  } = init ?? {};

  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason);
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timeoutId =
    timeoutMs > 0
      ? window.setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, timeoutMs)
      : null;

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...restInit,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(headers ?? {}),
      },
    });

    if (!response.ok) {
      const { title, detail } = await parseErrorResponse(response);
      throw new ApiError(
        formatHttpErrorMessage(response.status, response.statusText, title, detail),
        {
          status: response.status,
          title,
          detail,
        }
      );
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (timedOut) {
      throw new ApiError(`Tiempo de espera agotado (${Math.round(timeoutMs / 1000)}s).`, {
        isTimeout: true,
        cause: err,
      });
    }
    if (externalSignal?.aborted || isAbortError(err)) {
      throw err;
    }
    throw new ApiError(
      err instanceof Error && err.message ? err.message : 'Error de red al consultar la API.',
      { cause: err }
    );
  } finally {
    if (timeoutId != null) {
      window.clearTimeout(timeoutId);
    }
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

async function fetchAuthCoreJson<T>(
  path: string,
  init?: RequestInit & { timeoutMs?: number }
): Promise<T> {
  const buildHeaders = (token: string | null): HeadersInit => ({
    ...(init?.headers ?? {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });

  try {
    return await fetchJson<T>(path, {
      ...init,
      headers: buildHeaders(getAccessToken()),
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      const refreshed = await refreshSessionOnce();
      if (refreshed?.accessToken) {
        return fetchJson<T>(path, {
          ...init,
          headers: buildHeaders(refreshed.accessToken),
        });
      }
    }
    throw err;
  }
}

export const footballApi = {
  getHealth: (options?: ApiRequestOptions) =>
    fetchJson<HealthStatus>('/health', options),
  getCompetitions: (options?: ApiRequestOptions) =>
    fetchJson<Competition[]>('/competitions', options),
  getMatchesByCompetition: (code: string, options?: ApiRequestOptions) =>
    fetchJson<Match[]>(`/competitions/${encodeURIComponent(code)}/matches`, options),
  getLiveMatches: (options?: ApiRequestOptions) =>
    fetchJson<Match[]>('/matches/live', options),
  getMatchById: (matchId: number, options?: ApiRequestOptions) =>
    fetchJson<Match>(`/matches/${matchId}`, options),
  getMatchDetails: (matchId: number, options?: ApiRequestOptions) =>
    fetchJson<MatchDetail>(`/matches/${matchId}/details`, options),
  getMatchMedia: (matchId: number, options?: ApiRequestOptions) =>
    fetchJson<MatchHighlights>(`/matches/${matchId}/media`, options),
  saveMatchMedia: (
    matchId: number,
    payload: { youtubeUrlOrId: string; title?: string | null; channelName?: string | null; embeddable?: boolean },
    options?: ApiRequestOptions
  ) =>
    fetchAuthCoreJson<MatchHighlights>(`/admin/matches/${matchId}/media`, {
      ...options,
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteMatchMedia: (matchId: number, options?: ApiRequestOptions) =>
    fetchAuthCoreJson<void>(`/admin/matches/${matchId}/media`, {
      ...options,
      method: 'DELETE',
    }),
  saveMatchBroadcast: (
    matchId: number,
    payload: {
      region: 'CL' | 'LATAM';
      channels: { name: string; type: string; detail?: string | null }[];
      note?: string | null;
    },
    options?: ApiRequestOptions
  ) =>
    fetchAuthCoreJson<MatchBroadcastInfo>(`/admin/matches/${matchId}/broadcast`, {
      ...options,
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  getStandings: (code: string, options?: ApiRequestOptions) =>
    fetchJson<Standing[]>(`/competitions/${encodeURIComponent(code)}/standings`, options),
  getCompetitionLeaders: (code: string, options?: ApiRequestOptions) =>
    fetchJson<CompetitionLeaders>(`/competitions/${encodeURIComponent(code)}/leaders`, options),
  searchTeams: (query = '', limit = 25, options?: ApiRequestOptions) => {
    const params = new URLSearchParams();
    if (query.trim().length > 0) {
      params.set('q', query.trim());
    }
    params.set('limit', String(limit));
    return fetchJson<Team[]>(`/teams?${params.toString()}`, options);
  },
  getFavoriteTeams: (options?: ApiRequestOptions) =>
    fetchAuthCoreJson<Team[]>('/me/favorites/teams', options),
  addFavoriteTeam: (teamId: number, options?: ApiRequestOptions) =>
    fetchAuthCoreJson<Team>(`/me/favorites/teams/${teamId}`, {
      ...options,
      method: 'PUT',
    }),
  removeFavoriteTeam: (teamId: number, options?: ApiRequestOptions) =>
    fetchAuthCoreJson<void>(`/me/favorites/teams/${teamId}`, {
      ...options,
      method: 'DELETE',
    }),
  getFavoriteMatches: (options?: ApiRequestOptions) =>
    fetchAuthCoreJson<Match[]>('/me/favorites/matches', options),
  triggerSimulatorTick: (apiKey: string, forceGoal = true, options?: ApiRequestOptions) =>
    fetchJson<{ matchesChanged: number; standingsChanged: number }>(
      `/admin/simulator/tick?forceGoal=${forceGoal}`,
      {
        ...options,
        method: 'POST',
        headers: {
          'X-API-Key': apiKey,
        },
      }
    ),
  triggerSimulatorTickWithAuth: (forceGoal = true, options?: ApiRequestOptions) =>
    fetchAuthCoreJson<{ matchesChanged: number; standingsChanged: number }>(
      `/admin/simulator/tick?forceGoal=${forceGoal}`,
      {
        ...options,
        method: 'POST',
      }
    ),
};
