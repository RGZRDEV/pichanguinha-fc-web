import { describe, expect, it } from 'vitest';
import type { Match, Standing, Team } from '../types/football';
import { buildProjectedStandingGroups } from './liveStandings';

function makeTeam(id: number, shortName: string, tla: string): Team {
  return { id, name: `${shortName} FC`, shortName, tla, crestUrl: null };
}

function makeStanding(overrides: Partial<Standing> & { position: number; team: Team }): Standing {
  return {
    playedGames: 10,
    won: 5,
    draw: 3,
    lost: 2,
    points: 18,
    goalsFor: 15,
    goalsAgainst: 10,
    goalDifference: 5,
    form: 'WWDLW',
    zoneCode: null,
    zoneLabel: null,
    updatedAt: '2026-11-30T15:00:00Z',
    ...overrides,
  };
}

function makeMatch(overrides: Partial<Match> & { id: number; homeTeam: Team; awayTeam: Team }): Match {
  return {
    competitionCode: 'PL',
    competitionName: 'Premier League',
    matchday: 11,
    status: 'IN_PLAY',
    minute: 68,
    homeScore: 2,
    awayScore: 0,
    halfTimeHomeScore: 1,
    halfTimeAwayScore: 0,
    utcDate: '2026-11-30T15:00:00Z',
    lastSyncedAt: '2026-11-30T16:15:00Z',
    statistics: [],
    ...overrides,
  };
}

describe('buildProjectedStandingGroups', () => {
  it('projects live points, rank delta and dynamically reassigns zone colors when overtaking', () => {
    const t1 = makeTeam(1, 'Leader', 'LDR');
    const t2 = makeTeam(2, 'Challenger', 'CHL');
    const t3 = makeTeam(3, 'Visitor', 'VIS');

    const standings: Standing[] = [
      makeStanding({
        position: 1,
        team: t1,
        points: 20,
        goalDifference: 8,
        zoneCode: 'PRIMARY_QUALIFICATION',
        zoneLabel: 'Champions League',
      }),
      makeStanding({
        position: 2,
        team: t2,
        points: 19,
        goalDifference: 6,
        zoneCode: 'SECONDARY_QUALIFICATION',
        zoneLabel: 'Europa League',
      }),
      makeStanding({
        position: 3,
        team: t3,
        points: 15,
        goalDifference: 1,
        zoneCode: 'RELEGATION',
        zoneLabel: 'Descenso',
      }),
    ];

    const liveMatch = makeMatch({
      id: 100,
      homeTeam: t2,
      awayTeam: t3,
      homeScore: 2,
      awayScore: 0,
      minute: 72,
    });

    const { groups, activeLiveMatchesCount } = buildProjectedStandingGroups(
      standings,
      [liveMatch],
      true
    );

    expect(activeLiveMatchesCount).toBe(1);
    expect(groups).toHaveLength(1);

    const [first, second, third] = groups[0].rows;
    expect(first.team.id).toBe(t2.id);
    expect(first.position).toBe(1);
    expect(first.officialPosition).toBe(2);
    expect(first.positionDelta).toBe(1);
    expect(first.points).toBe(22);
    expect(first.playedGames).toBe(11);
    expect(first.goalDifference).toBe(8);
    expect(first.zoneCode).toBe('PRIMARY_QUALIFICATION');

    expect(second.team.id).toBe(t1.id);
    expect(second.position).toBe(2);
    expect(second.positionDelta).toBe(-1);
    expect(second.zoneCode).toBe('SECONDARY_QUALIFICATION');

    expect(third.team.id).toBe(t3.id);
    expect(third.points).toBe(15);
    expect(third.lost).toBe(3);
    expect(third.liveMatch?.outcome).toBe('L');
  });

  it('preserves official table order when live projection is disabled while keeping live match context', () => {
    const t1 = makeTeam(1, 'Leader', 'LDR');
    const t2 = makeTeam(2, 'Challenger', 'CHL');
    const standings: Standing[] = [
      makeStanding({ position: 1, team: t1, points: 20 }),
      makeStanding({ position: 2, team: t2, points: 19 }),
    ];
    const liveMatch = makeMatch({ id: 200, homeTeam: t2, awayTeam: t1, homeScore: 3, awayScore: 0 });

    const { groups, activeLiveMatchesCount } = buildProjectedStandingGroups(
      standings,
      [liveMatch],
      false
    );

    expect(activeLiveMatchesCount).toBe(1);
    expect(groups[0].rows[0].team.id).toBe(t1.id);
    expect(groups[0].rows[0].points).toBe(20);
    expect(groups[0].rows[0].positionDelta).toBe(0);
    expect(groups[0].rows[1].liveMatch?.pointsDelta).toBe(3);
  });

  it('re-ranks multi-group standings independently without mixing conferences', () => {
    const east1 = makeTeam(1, 'Miami', 'MIA');
    const east2 = makeTeam(2, 'Columbus', 'CLB');
    const west1 = makeTeam(3, 'LAFC', 'LAF');

    const standings: Standing[] = [
      makeStanding({ position: 1, groupName: 'Conferencia Este', groupOrder: 0, team: east1, points: 20 }),
      makeStanding({ position: 2, groupName: 'Conferencia Este', groupOrder: 0, team: east2, points: 19 }),
      makeStanding({ position: 1, groupName: 'Conferencia Oeste', groupOrder: 1, team: west1, points: 18 }),
    ];
    const liveMatch = makeMatch({ id: 300, homeTeam: east2, awayTeam: west1, homeScore: 1, awayScore: 0 });

    const { groups } = buildProjectedStandingGroups(standings, [liveMatch], true);
    expect(groups).toHaveLength(2);
    expect(groups[0].name).toBe('Conferencia Este');
    expect(groups[0].rows[0].team.id).toBe(east2.id);
    expect(groups[1].name).toBe('Conferencia Oeste');
    expect(groups[1].rows[0].team.id).toBe(west1.id);
  });
});
