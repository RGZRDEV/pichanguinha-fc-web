import { describe, expect, it } from 'vitest';
import type { Match, Standing, Team } from '../types/football';
import {
  buildProjectedStandingGroups,
  providerIncludesLiveStandings,
} from './liveStandings';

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

  it('avoids double-counting when provider standings already include live matches (football-data-org) and derives pre-match official baseline', () => {
    expect(providerIncludesLiveStandings('football-data-org')).toBe(true);
    expect(providerIncludesLiveStandings('api-football')).toBe(false);
    expect(providerIncludesLiveStandings('espn-live')).toBe(false);
    expect(providerIncludesLiveStandings('simulated-live')).toBe(false);

    const arsenal = makeTeam(1, 'Arsenal', 'ARS');
    const manCity = makeTeam(2, 'Man City', 'MCI');
    const liverpool = makeTeam(3, 'Liverpool', 'LIV');
    const brighton = makeTeam(4, 'Brighton', 'BHA');
    const leeds = makeTeam(5, 'Leeds', 'LEE');

    // Escenario real de football-data.org: Man City ya refleja PJ=13, PTS=26 por ir ganando 1-0 a Leeds
    const standings: Standing[] = [
      makeStanding({
        position: 1,
        team: arsenal,
        playedGames: 12,
        won: 9,
        draw: 2,
        lost: 1,
        points: 29,
        goalsFor: 19,
        goalsAgainst: 9,
        goalDifference: 10,
        updatedAt: '2026-12-02T20:09:10Z',
      }),
      makeStanding({
        position: 2,
        team: manCity,
        playedGames: 13,
        won: 8,
        draw: 2,
        lost: 3,
        points: 26,
        goalsFor: 25,
        goalsAgainst: 16,
        goalDifference: 9,
        updatedAt: '2026-12-02T20:09:10Z',
      }),
      makeStanding({
        position: 3,
        team: liverpool,
        playedGames: 12,
        won: 7,
        draw: 3,
        lost: 2,
        points: 24,
        goalsFor: 20,
        goalsAgainst: 12,
        goalDifference: 8,
        updatedAt: '2026-12-02T20:09:10Z',
      }),
      makeStanding({
        position: 4,
        team: brighton,
        playedGames: 12,
        won: 7,
        draw: 1,
        lost: 4,
        points: 22,
        goalsFor: 26,
        goalsAgainst: 10,
        goalDifference: 16,
        updatedAt: '2026-12-02T20:09:10Z',
      }),
      makeStanding({
        position: 5,
        team: leeds,
        playedGames: 13,
        won: 5,
        draw: 5,
        lost: 3,
        points: 20,
        goalsFor: 17,
        goalsAgainst: 10,
        goalDifference: 7,
        updatedAt: '2026-12-02T20:09:10Z',
      }),
    ];

    const liveMatch = makeMatch({
      id: 500,
      matchday: 13,
      homeTeam: manCity,
      awayTeam: leeds,
      homeScore: 1,
      awayScore: 0,
      minute: 40,
      utcDate: '2026-12-02T19:30:00Z',
    });

    // En vivo: Man City NO debe duplicarse a 14 PJ / 29 PTS; se mantiene en 13 PJ / 26 PTS (#2) y muestra ▲1 sobre Liverpool (24)
    const liveResult = buildProjectedStandingGroups(standings, [liveMatch], true, true);
    const liveRows = liveResult.groups[0].rows;
    expect(liveRows[0].team.id).toBe(arsenal.id);
    expect(liveRows[0].points).toBe(29);
    expect(liveRows[1].team.id).toBe(manCity.id);
    expect(liveRows[1].playedGames).toBe(13);
    expect(liveRows[1].points).toBe(26);
    expect(liveRows[1].officialPosition).toBe(3);
    expect(liveRows[1].positionDelta).toBe(1);

    // Oficial (pre-partido): resta el partido en vivo -> Liverpool queda #2 (24) y Man City #3 (12 PJ, 23 PTS)
    const officialResult = buildProjectedStandingGroups(standings, [liveMatch], false, true);
    const officialRows = officialResult.groups[0].rows;
    expect(officialRows[1].team.id).toBe(liverpool.id);
    expect(officialRows[1].position).toBe(2);
    expect(officialRows[2].team.id).toBe(manCity.id);
    expect(officialRows[2].position).toBe(3);
    expect(officialRows[2].playedGames).toBe(12);
    expect(officialRows[2].points).toBe(23);
    expect(officialRows[2].won).toBe(7);
    expect(officialRows[2].goalDifference).toBe(8);
  });

  it('still applies additive projection for football-data-org when standings timestamp predates kickoff', () => {
    const arsenal = makeTeam(1, 'Arsenal', 'ARS');
    const manCity = makeTeam(2, 'Man City', 'MCI');
    const leeds = makeTeam(3, 'Leeds', 'LEE');

    const preKickoffStandings: Standing[] = [
      makeStanding({ position: 1, team: arsenal, playedGames: 12, points: 29, updatedAt: '2026-12-02T19:00:00Z' }),
      makeStanding({ position: 2, team: manCity, playedGames: 12, won: 7, draw: 2, lost: 3, points: 23, updatedAt: '2026-12-02T19:00:00Z' }),
      makeStanding({ position: 3, team: leeds, playedGames: 12, won: 5, draw: 5, lost: 2, points: 20, updatedAt: '2026-12-02T19:00:00Z' }),
    ];

    const liveMatch = makeMatch({
      id: 501,
      matchday: 13,
      homeTeam: manCity,
      awayTeam: leeds,
      homeScore: 1,
      awayScore: 0,
      utcDate: '2026-12-02T19:30:00Z',
    });

    const liveResult = buildProjectedStandingGroups(preKickoffStandings, [liveMatch], true, true);
    expect(liveResult.groups[0].rows[1].playedGames).toBe(13);
    expect(liveResult.groups[0].rows[1].points).toBe(26);
  });
});
