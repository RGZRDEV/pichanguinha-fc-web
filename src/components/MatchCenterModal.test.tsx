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

  it('silently refreshes details on score change and preserves active Eventos tab', async () => {
    const initialMatch: Match = {
      ...sampleMatch,
      id: 266,
      homeScore: 0,
      awayScore: 0,
      minute: 70,
    };
    const initialDetail: MatchDetail = {
      ...sampleDetail,
      match: initialMatch,
      events: [],
    };
    const goalMatch: Match = {
      ...initialMatch,
      homeScore: 1,
      minute: 74,
    };
    const updatedDetail: MatchDetail = {
      ...sampleDetail,
      match: goalMatch,
      events: [
        {
          type: 'GOAL',
          clock: "74'",
          period: 2,
          side: 'home',
          primaryPlayer: 'Julián Brea',
          secondaryPlayer: null,
          detail: 'Normal Goal',
        },
      ],
    };

    const getDetailsSpy = vi
      .spyOn(footballApi, 'getMatchDetails')
      .mockResolvedValueOnce(initialDetail)
      .mockResolvedValueOnce(updatedDetail);

    const user = userEvent.setup();
    const { rerender } = render(
      <MatchCenterModal match={initialMatch} standings={[]} onClose={vi.fn()} />
    );

    expect(await screen.findByText(/Emirates Stadium/)).toBeInTheDocument();

    const eventosTab = screen.getByRole('tab', { name: /Eventos/i });
    await user.click(eventosTab);
    expect(eventosTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText(/Aún no hay eventos registrados/i)).toBeInTheDocument();

    // SSE goal arrives -> score changes from 0-0 to 1-0
    rerender(<MatchCenterModal match={goalMatch} standings={[]} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(getDetailsSpy).toHaveBeenCalledTimes(2);
    });
    expect(await screen.findByText('Julián Brea')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Eventos/i })).toHaveAttribute('aria-selected', 'true');
  });

  it('renders MISSED_PENALTY distinctly from PENALTY_GOAL', async () => {
    const detailWithMissedPenalty: MatchDetail = {
      ...sampleDetail,
      events: [
        {
          type: 'MISSED_PENALTY',
          clock: "40'",
          period: 1,
          side: 'away',
          primaryPlayer: 'A. Vidal',
          secondaryPlayer: null,
          detail: 'Missed Penalty',
        },
      ],
    };
    vi.spyOn(footballApi, 'getMatchDetails').mockResolvedValueOnce(detailWithMissedPenalty);

    const user = userEvent.setup();
    render(<MatchCenterModal match={sampleMatch} standings={[]} onClose={vi.fn()} />);

    expect(await screen.findByText(/Emirates Stadium/)).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /Eventos/i }));

    expect(screen.getByText(/A\. Vidal \(Penal fallado\)/)).toBeInTheDocument();
    expect(screen.queryByText(/A\. Vidal \(P\)/)).not.toBeInTheDocument();
  });

  it('displays Chile broadcast info on upcoming match and lazily fetches YouTube highlights only for FINISHED matches', async () => {
    const upcomingMatch: Match = {
      ...sampleMatch,
      id: 88,
      competitionCode: 'CHI',
      competitionName: 'Primera División',
      status: 'SCHEDULED',
      minute: null,
      homeScore: null,
      awayScore: null,
    };
    const upcomingDetail: MatchDetail = {
      ...sampleDetail,
      match: upcomingMatch,
      statCategories: [],
      events: [],
      broadcast: {
        region: 'CL',
        regionLabel: 'Chile',
        channels: [
          { name: 'TNT Sports Premium', type: 'TV', detail: 'TV cable y satélite en Chile' },
          { name: 'Max / Estadio TNT', type: 'STREAMING', detail: 'Streaming oficial en Chile' },
        ],
        note: 'Derechos oficiales en Chile.',
        isOverride: false,
      },
    };
    vi.spyOn(footballApi, 'getMatchDetails').mockResolvedValueOnce(upcomingDetail);
    const mediaSpy = vi.spyOn(footballApi, 'getMatchMedia').mockResolvedValue({
      matchId: 89,
      available: true,
      status: 'RESOLVED',
      youtubeVideoId: 'dQw4w9WgXcQ',
      embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0',
      watchUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      title: 'Arsenal 2-1 Liverpool | Resumen',
      channelName: 'ESPN',
      thumbnailUrl: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
      embeddable: true,
      source: 'YOUTUBE_API',
      searchFallbackUrl: 'https://www.youtube.com/results?search_query=Arsenal',
      resolvedAt: '2026-12-09T02:00:00Z',
    });

    const user = userEvent.setup();
    const { rerender } = render(
      <MatchCenterModal match={upcomingMatch} standings={[]} onClose={vi.fn()} />
    );

    expect(await screen.findByText(/Dónde ver en Chile/)).toBeInTheDocument();
    expect(screen.getByText('TNT Sports Premium')).toBeInTheDocument();
    expect(screen.getByText('Max / Estadio TNT')).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Resumen/i })).not.toBeInTheDocument();
    expect(mediaSpy).not.toHaveBeenCalled();

    const finishedMatch: Match = { ...sampleMatch, id: 89, status: 'FINISHED', minute: 90 };
    vi.spyOn(footballApi, 'getMatchDetails').mockResolvedValueOnce({
      ...sampleDetail,
      match: finishedMatch,
    });
    rerender(<MatchCenterModal match={finishedMatch} standings={[]} onClose={vi.fn()} />);

    const highlightsTab = await screen.findByRole('tab', { name: /Resumen/i });
    expect(mediaSpy).not.toHaveBeenCalled();

    await user.click(highlightsTab);
    await waitFor(() => {
      expect(mediaSpy).toHaveBeenCalledWith(89, expect.any(Object));
    });
    expect(await screen.findByText('Arsenal 2-1 Liverpool | Resumen')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Abrir en YouTube/i })).toHaveAttribute(
      'href',
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
    );
  });

  it('places Resumen first and opens it automatically when detail.highlights has an active cached YouTube video', async () => {
    const finishedMatch: Match = {
      ...sampleMatch,
      id: 95,
      status: 'FINISHED',
      minute: 90,
      homeScore: 3,
      awayScore: 1,
    };
    const cachedDetail: MatchDetail = {
      ...sampleDetail,
      match: finishedMatch,
      highlights: {
        matchId: 95,
        available: true,
        status: 'RESOLVED',
        youtubeVideoId: 'abc987XYZ11',
        embedUrl: 'https://www.youtube-nocookie.com/embed/abc987XYZ11?rel=0',
        watchUrl: 'https://www.youtube.com/watch?v=abc987XYZ11',
        title: 'Arsenal 3-1 Liverpool | Resumen Extendido',
        channelName: 'ESPN Fans',
        thumbnailUrl: 'https://i.ytimg.com/vi/abc987XYZ11/hqdefault.jpg',
        embeddable: true,
        source: 'YOUTUBE_API',
        searchFallbackUrl: 'https://www.youtube.com/results?search_query=Arsenal',
        resolvedAt: '2026-12-09T11:00:00Z',
      },
    };

    vi.spyOn(footballApi, 'getMatchDetails').mockResolvedValueOnce(cachedDetail);
    const mediaSpy = vi.spyOn(footballApi, 'getMatchMedia');

    render(<MatchCenterModal match={finishedMatch} standings={[]} onClose={vi.fn()} />);

    expect(
      await screen.findByText('Arsenal 3-1 Liverpool | Resumen Extendido')
    ).toBeInTheDocument();
    expect(mediaSpy).not.toHaveBeenCalled();

    const tabs = screen.getAllByRole('tab');
    expect(tabs[0]).toHaveTextContent('Resumen');
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
  });
});
