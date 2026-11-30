import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Match, Standing, Team } from '../types/football';
import { StandingsTable } from './StandingsTable';

function makeTeam(id: number, shortName: string, tla: string): Team {
  return { id, name: `${shortName} FC`, shortName, tla, crestUrl: null };
}

describe('StandingsTable', () => {
  const arsenal = makeTeam(1, 'Arsenal', 'ARS');
  const liverpool = makeTeam(2, 'Liverpool', 'LIV');

  const standings: Standing[] = [
    {
      position: 1,
      team: arsenal,
      playedGames: 14,
      won: 10,
      draw: 3,
      lost: 1,
      points: 33,
      goalsFor: 30,
      goalsAgainst: 11,
      goalDifference: 19,
      form: 'WWDWW',
      zoneCode: 'PRIMARY_QUALIFICATION',
      zoneLabel: 'Champions League',
      updatedAt: '2026-11-30T15:00:00Z',
    },
    {
      position: 2,
      team: liverpool,
      playedGames: 14,
      won: 10,
      draw: 2,
      lost: 2,
      points: 32,
      goalsFor: 28,
      goalsAgainst: 13,
      goalDifference: 15,
      form: 'WLWWW',
      zoneCode: 'PRIMARY_QUALIFICATION',
      zoneLabel: 'Champions League',
      updatedAt: '2026-11-30T15:00:00Z',
    },
  ];

  const liveMatch: Match = {
    id: 99,
    competitionCode: 'PL',
    competitionName: 'Premier League',
    matchday: 15,
    status: 'IN_PLAY',
    minute: 75,
    homeTeam: liverpool,
    awayTeam: arsenal,
    homeScore: 2,
    awayScore: 1,
    halfTimeHomeScore: 1,
    halfTimeAwayScore: 1,
    utcDate: '2026-11-30T15:00:00Z',
    lastSyncedAt: '2026-11-30T16:20:00Z',
    statistics: [],
  };

  it('defaults to live projected mode, switches to official mode and opens Match Center from live score chip', async () => {
    const user = userEvent.setup();
    const onSelectLiveMatch = vi.fn();

    render(
      <StandingsTable
        standings={standings}
        matches={[liveMatch]}
        competitionName="Premier League"
        onSelectLiveMatch={onSelectLiveMatch}
      />
    );

    // En modo En vivo, Liverpool (32 + 3 = 35) supera a Arsenal (33)
    expect(screen.getByRole('button', { name: /En vivo/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('35')).toBeInTheDocument();
    expect(screen.getByText('▲1')).toBeInTheDocument();

    // Clic en el chip de marcador en vivo abre MatchCenterModal con ese partido
    const liveChip = screen.getByRole('button', { name: /2-1/i });
    await user.click(liveChip);
    expect(onSelectLiveMatch).toHaveBeenCalledWith(liveMatch);

    // Cambiar a Oficial restaura puntos originales (33 y 32)
    await user.click(screen.getByRole('button', { name: /Oficial/i }));
    expect(screen.getByRole('button', { name: /Oficial/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('32')).toBeInTheDocument();
    expect(screen.queryByText('▲1')).not.toBeInTheDocument();
  });
});
