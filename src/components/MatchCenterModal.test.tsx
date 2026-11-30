import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { footballApi } from '../services/api';
import type { Match, MatchDetail } from '../types/football';
import { MatchCenterModal } from './MatchCenterModal';

const sampleMatch: Match = {
  id: 77,
  competitionCode: 'PL',
  competitionName: 'Premier League',
  matchday: 14,
  status: 'IN_PLAY',
  minute: 64,
  homeTeam: { id: 1, name: 'Arsenal FC', shortName: 'Arsenal', tla: 'ARS', crestUrl: null },
  awayTeam: { id: 2, name: 'Liverpool FC', shortName: 'Liverpool', tla: 'LIV', crestUrl: null },
  homeScore: 2,
  awayScore: 1,
  halfTimeHomeScore: 1,
  halfTimeAwayScore: 1,
  utcDate: '2026-11-30T15:00:00Z',
  lastSyncedAt: '2026-11-30T16:10:00Z',
  statistics: [],
};

const sampleDetail: MatchDetail = {
  match: sampleMatch,
  venueInfo: { venueName: 'Emirates Stadium', attendance: 60200, referee: 'M. Oliver' },
  statCategories: [
    {
      code: 'ATTACK',
      label: 'Ataque',
      metrics: [
        {
          key: 'possessionPct',
          label: 'Posesión',
          homeDisplay: '58%',
          awayDisplay: '42%',
          homePct: 58,
        },
      ],
    },
  ],
  events: [
    {
      type: 'GOAL',
      clock: "23'",
      period: 1,
      side: 'home',
      primaryPlayer: 'B. Saka',
      secondaryPlayer: 'M. Ødegaard',
      detail: 'Goal',
    },
  ],
  lineups: [],
  recentForm: [],
  fetchedAt: '2026-11-30T16:10:00Z',
};

describe('MatchCenterModal', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads match details, switches tabs cleanly and closes on Escape', async () => {
    // Asegura cierre inmediato en JSDOM sin esperar timer de animación
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    vi.spyOn(footballApi, 'getMatchDetails').mockResolvedValue(sampleDetail);
    const onClose = vi.fn();
    const user = userEvent.setup();

    render(<MatchCenterModal match={sampleMatch} standings={[]} onClose={onClose} />);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(await screen.findByText(/Emirates Stadium/)).toBeInTheDocument();
    expect(screen.getByText('Posesión')).toBeInTheDocument();

    // Cambiar a la pestaña Eventos
    await user.click(screen.getByRole('tab', { name: /Eventos/i }));
    expect(screen.getByText('B. Saka')).toBeInTheDocument();

    // Cerrar con Escape
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
