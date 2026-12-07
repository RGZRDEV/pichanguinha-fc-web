import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserProfile } from '../types/auth';
import {
  authApi,
  clearAccessToken,
  getAccessToken,
  refreshSessionOnce,
  setAccessToken,
} from './authApi';

const sampleUser: UserProfile = {
  id: 'uuid-1',
  email: 'hincha@pichanguinha.cl',
  username: 'hincha_cl',
  displayName: 'Hincha CL',
  role: 'USER',
  preferredCompetitionCode: 'CHI',
  bio: null,
  totpEnabled: false,
  createdAt: '2026-12-06T00:00:00Z',
  lastLoginAt: null,
};

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('authApi silent refresh and concurrency queue', () => {
  beforeEach(() => {
    clearAccessToken();
    vi.stubEnv('VITE_AUTH_API_BASE_URL', 'http://localhost:8082/api');
  });

  afterEach(() => {
    clearAccessToken();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('coalesces concurrent refreshSessionOnce calls into a single /refresh request', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse(200, { accessToken: 'new-jwt-123', user: sampleUser }));

    const [res1, res2] = await Promise.all([refreshSessionOnce(), refreshSessionOnce()]);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('http://localhost:8082/api/v1/auth/refresh');
    expect(fetchSpy.mock.calls[0]?.[1]).toMatchObject({
      method: 'POST',
      credentials: 'include',
    });
    expect(res1?.accessToken).toBe('new-jwt-123');
    expect(res2?.accessToken).toBe('new-jwt-123');
    expect(getAccessToken()).toBe('new-jwt-123');
  });

  it('retries an authenticated request once after a 401 by refreshing silently', async () => {
    setAccessToken('expired-jwt');

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse(401, { title: 'Unauthorized', detail: 'Token expirado' }))
      .mockResolvedValueOnce(jsonResponse(200, { accessToken: 'fresh-jwt-456', user: sampleUser }))
      .mockResolvedValueOnce(jsonResponse(200, sampleUser));

    const profile = await authApi.getProfile();

    expect(profile.email).toBe('hincha@pichanguinha.cl');
    expect(fetchSpy).toHaveBeenCalledTimes(3);
    expect(fetchSpy.mock.calls[1]?.[0]).toBe('http://localhost:8082/api/v1/auth/refresh');
    const retryHeaders = fetchSpy.mock.calls[2]?.[1]?.headers as Headers;
    expect(retryHeaders.get('Authorization')).toBe('Bearer fresh-jwt-456');
  });
});
