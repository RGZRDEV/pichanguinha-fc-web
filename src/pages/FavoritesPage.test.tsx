import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { footballApi } from '../services/api';
import type { UserProfile } from '../types/auth';
import type { Match, Team } from '../types/football';
import { FavoritesPage } from './FavoritesPage';

const sampleUser: UserProfile = {
  id: 'uuid-user-fav',
  email: 'hincha@pichanguinha.cl',
  username: 'hincha_cl',
  displayName: 'Hincha Favoritos',
  role: 'USER',
  preferredCompetitionCode: 'PL',
  bio: null,
  totpEnabled: false,
  createdAt: '2026-12-06T00:00:00Z',
  lastLoginAt: null,
};

const arsenal: Team = {
  id: 10,
  name: 'Arsenal FC',
  shortName: 'Arsenal',
  tla: 'ARS',
  crestUrl: null,
};

const coloColo: Team = {
  id: 22,
  name: 'CSD Colo-Colo',
  shortName: 'Colo-Colo',
  tla: 'COL',
  crestUrl: null,
};

const sampleMatch: Match = {
  id: 500,
  competitionCode: 'PL',
  competitionName: 'Premier League',
  matchday: 15,
  status: 'IN_PLAY',
  minute: 62,
  homeTeam: arsenal,
  awayTeam: {
    id: 11,
    name: 'Chelsea FC',
    shortName: 'Chelsea',
    tla: 'CHE',
    crestUrl: null,
  },
  homeScore: 2,
  awayScore: 1,
  halfTimeHomeScore: 1,
  halfTimeAwayScore: 0,
  utcDate: '2026-12-06T19:00:00Z',
  lastSyncedAt: '2026-12-06T20:02:00Z',
  statistics: [],
};

describe('FavoritesPage', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_AUTH_API_BASE_URL', 'http://localhost:8082/api');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('loads favorites & matches, searches clubs, follows and unfollows teams', async () => {
    vi.spyOn(footballApi, 'getFavoriteTeams').mockResolvedValue([arsenal]);
    vi.spyOn(footballApi, 'getFavoriteMatches').mockResolvedValue([sampleMatch]);
    const searchSpy = vi
      .spyOn(footballApi, 'searchTeams')
      .mockImplementation(async (query = '') => {
        if (query.toLowerCase().includes('colo')) {
          return [coloColo];
        }
        return [arsenal, coloColo];
      });
    const addSpy = vi.spyOn(footballApi, 'addFavoriteTeam').mockResolvedValue(coloColo);
    const removeSpy = vi.spyOn(footballApi, 'removeFavoriteTeam').mockResolvedValue();

    render(
      <MemoryRouter>
        <AuthProvider
          initialState={{
            status: 'authenticated',
            user: sampleUser,
            accessToken: 'jwt-test-token',
          }}
        >
          <FavoritesPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Clubes que sigues (1)')).toBeInTheDocument();
      expect(screen.getByText('Partidos de tus favoritos (1)')).toBeInTheDocument();
    });

    expect(screen.getAllByText('Chelsea').length).toBeGreaterThan(0);

    const user = userEvent.setup();
    const searchInput = screen.getByLabelText('Buscar equipo por nombre o sigla');
    await user.type(searchInput, 'Colo');

    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledWith('Colo', 24, expect.any(Object));
    });

    const followButton = await screen.findByRole('button', { name: '☆ Seguir' });
    await user.click(followButton);

    await waitFor(() => {
      expect(addSpy).toHaveBeenCalledWith(22);
      expect(screen.getByText('Clubes que sigues (2)')).toBeInTheDocument();
    });

    const removeArsenalBtn = screen.getByRole('button', {
      name: 'Quitar a Arsenal FC de favoritos',
    });
    await user.click(removeArsenalBtn);

    await waitFor(() => {
      expect(removeSpy).toHaveBeenCalledWith(10);
      expect(screen.getByText('Clubes que sigues (1)')).toBeInTheDocument();
    });
  });
});
