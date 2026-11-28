import type { Competition, HealthStatus, Match, Standing } from '../types/football';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || 'http://localhost:8080/api/v1';

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    throw new Error(`API error (${response.status}): ${response.statusText}`);
  }
  return (await response.json()) as T;
}

export const footballApi = {
  getHealth: () => fetchJson<HealthStatus>('/health'),
  getCompetitions: () => fetchJson<Competition[]>('/competitions'),
  getMatchesByCompetition: (code: string) =>
    fetchJson<Match[]>(`/competitions/${encodeURIComponent(code)}/matches`),
  getLiveMatches: () => fetchJson<Match[]>('/matches/live'),
  getStandings: (code: string) =>
    fetchJson<Standing[]>(`/competitions/${encodeURIComponent(code)}/standings`),
  triggerSimulatorTick: (apiKey: string, forceGoal = true) =>
    fetchJson<{ matchesChanged: number; standingsChanged: number }>(
      `/admin/simulator/tick?forceGoal=${forceGoal}`,
      {
        method: 'POST',
        headers: {
          'X-API-Key': apiKey,
        },
      }
    ),
};
