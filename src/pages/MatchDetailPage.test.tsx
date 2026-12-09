import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastViewport } from '../components/layout/ToastViewport';
import { AuthProvider } from '../context/AuthContext';
import { PreferencesProvider } from '../context/PreferencesContext';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import { ROUTES } from '../routes/paths';
import { ApiError, footballApi } from '../services/api';
import type { Match, MatchDetail, Standing } from '../types/football';
import { MatchDetailPage } from './MatchDetailPage';

const finishedMatch: Match = {
  id: 501,
  competitionCode: 'PL',
  competitionName: 'Premier League',
  matchday: 15,
  status: 'FINISHED',
  minute: 90,
  homeTeam: { id: 1, name: 'Arsenal FC', shortName: 'Arsenal', tla: 'ARS', crestUrl: null },
  awayTeam: { id: 2, name: 'Chelsea FC', shortName: 'Chelsea', tla: 'CHE', crestUrl: null },
  homeScore: 2,
  awayScore: 1,
  halfTimeHomeScore: 1,
  halfTimeAwayScore: 0,
  utcDate: '2026-12-09T16:30:00Z',
  lastSyncedAt: '2026-12-09T18:30:00Z',
  statistics: [],
};

const standingsRows: Standing[] = [
  {
    position: 1,
    team: finishedMatch.homeTeam,
    playedGames: 15,
    won: 11,
    draw: 2,
    lost: 2,
    points: 35,
    goalsFor: 32,
    goalsAgainst: 13,
    goalDifference: 19,
    form: 'WWWDW',
    zoneCode: 'PRIMARY_QUALIFICATION',
    zoneLabel: 'Champions League',
    updatedAt: '2026-12-09T18:30:00Z',
  },
  {
    position: 4,
    team: finishedMatch.awayTeam,
    playedGames: 15,
    won: 8,
    draw: 3,
    lost: 4,
    points: 27,
    goalsFor: 25,
    goalsAgainst: 18,
    goalDifference: 7,
    form: 'WLWDL',
    zoneCode: 'PRIMARY_QUALIFICATION',
    zoneLabel: 'Champions League',
    updatedAt: '2026-12-09T18:30:00Z',
  },
];

const finishedDetailWithHighlight: MatchDetail = {
  match: finishedMatch,
  venueInfo: { venueName: 'Emirates Stadium', attendance: 60100, referee: 'M. Oliver' },
  statCategories: [
    {
      code: 'ATTACK',
      label: 'Ataque',
      metrics: [
        {
          key: 'possessionPct',
          label: 'Posesión',
          homeDisplay: '56%',
          awayDisplay: '44%',
          homePct: 56,
        },
      ],
    },
  ],
  events: [],
  lineups: [],
  recentForm: [],
  fetchedAt: '2026-12-09T18:30:00Z',
  broadcast: {
    region: 'CL',
    regionLabel: 'Chile',
    channels: [{ name: 'ESPN', type: 'TV', detail: null }],
    note: null,
    isOverride: false,
  },
  highlights: {
    matchId: 501,
    available: true,
    status: 'RESOLVED',
    youtubeVideoId: 'vid12345678',
    embedUrl: 'https://www.youtube-nocookie.com/embed/vid12345678?rel=0',
    watchUrl: 'https://www.youtube.com/watch?v=vid12345678',
    title: 'Arsenal 2-1 Chelsea | Resumen Oficial',
    channelName: 'ESPN',
    thumbnailUrl: 'https://i.ytimg.com/vi/vid12345678/hqdefault.jpg',
    embeddable: true,
    source: 'YOUTUBE_API',
    searchFallbackUrl: 'https://www.youtube.com/results?search_query=Arsenal+Chelsea',
    resolvedAt: '2026-12-09T18:31:00Z',
  },
};

function renderMatchRoute(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ThemeProvider initialTheme="light">
        <AuthProvider initialState={{ status: 'anonymous', user: null }}>
          <PreferencesProvider>
            <ToastProvider>
              <Routes>
                <Route path={ROUTES.MATCH_PATTERN} element={<MatchDetailPage />} />
                <Route path={ROUTES.MATCH_SLUG_PATTERN} element={<MatchDetailPage />} />
                <Route path={ROUTES.LEAGUE_PATTERN} element={<div>Vista Liga</div>} />
                <Route path={ROUTES.HOME} element={<div>Inicio</div>} />
              </Routes>
              <ToastViewport />
            </ToastProvider>
          </PreferencesProvider>
        </AuthProvider>
      </ThemeProvider>
    </MemoryRouter>
  );
}

describe('MatchDetailPage (/partido/:id/:slug)', () => {
  const originalShare = navigator.share;
  const originalClipboard = navigator.clipboard;

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      writable: true,
      value: originalShare,
    });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      writable: true,
      value: originalClipboard,
    });
  });

  it('loads match directly from URL, prioritizes active YouTube Resumen first, and copies share link with toast', async () => {
    vi.spyOn(footballApi, 'getMatchById').mockResolvedValue(finishedMatch);
    vi.spyOn(footballApi, 'getMatchDetails').mockResolvedValue(finishedDetailWithHighlight);
    vi.spyOn(footballApi, 'getStandings').mockResolvedValue(standingsRows);

    const user = userEvent.setup();
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      writable: true,
      value: undefined,
    });
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      writable: true,
      value: { writeText },
    });

    renderMatchRoute('/partido/501');

    expect(await screen.findByText('Arsenal 2-1 Chelsea | Resumen Oficial')).toBeInTheDocument();

    const tabs = screen.getAllByRole('tab');
    expect(tabs[0]).toHaveTextContent('Resumen');
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Posición en tabla')).toBeInTheDocument();
    expect(screen.queryByText(/Dónde ver en Chile/i)).not.toBeInTheDocument();

    const shareButtons = screen.getAllByRole('button', { name: 'Compartir partido' });
    await user.click(shareButtons[0]);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(expect.stringContaining('/partido/501/arsenal-vs-chelsea'));
    });
    expect(await screen.findByText('Enlace listo para compartir')).toBeInTheDocument();
  });

  it('renders friendly 404 card when match ID does not exist', async () => {
    vi.spyOn(footballApi, 'getMatchById').mockRejectedValue(
      new ApiError('Not Found', { status: 404 })
    );

    renderMatchRoute('/partido/999999/inexistente');

    expect(await screen.findByRole('heading', { name: 'Partido no encontrado' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a marcadores en vivo' })).toBeInTheDocument();
  });
});
