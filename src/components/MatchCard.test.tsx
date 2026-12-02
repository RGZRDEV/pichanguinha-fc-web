import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Match } from '../types/football';
import { formatTimeOnly } from '../utils/matchSchedule';
import { MatchCard } from './MatchCard';

function buildMatch(kickoff: Date): Match {
  return {
    id: 501,
    competitionCode: 'PL',
    competitionName: 'Premier League',
    matchday: 14,
    status: 'TIMED',
    minute: null,
    homeTeam: { id: 1, name: 'Chelsea FC', shortName: 'Chelsea', tla: 'CHE', crestUrl: null },
    awayTeam: { id: 2, name: 'Arsenal FC', shortName: 'Arsenal', tla: 'ARS', crestUrl: null },
    homeScore: null,
    awayScore: null,
    halfTimeHomeScore: null,
    halfTimeAwayScore: null,
    utcDate: kickoff.toISOString(),
    lastSyncedAt: kickoff.toISOString(),
    statistics: [],
  };
}

describe('MatchCard relative kickoff badges', () => {
  it('renders "Próximo a iniciar" with imminent styling when match starts in 4 minutes', () => {
    const kickoff = new Date(2026, 11, 2, 20, 0, 0);
    const nowMs = new Date(2026, 11, 2, 19, 56, 0).getTime();

    render(<MatchCard match={buildMatch(kickoff)} nowMs={nowMs} isFlashing={false} />);

    const badge = screen.getByText('Próximo a iniciar');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveClass('status-badge', 'imminent');
    expect(badge).toHaveAttribute('title', `Hoy · ${formatTimeOnly(kickoff)}`);
  });

  it('renders "Hoy · HH:mm" with today styling for a match later the same day', () => {
    const kickoff = new Date(2026, 11, 2, 22, 0, 0);
    const nowMs = new Date(2026, 11, 2, 18, 0, 0).getTime();

    render(<MatchCard match={buildMatch(kickoff)} nowMs={nowMs} isFlashing={false} />);

    const badge = screen.getByText(`Hoy · ${formatTimeOnly(kickoff)}`);
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveClass('status-badge', 'today');
  });
});
