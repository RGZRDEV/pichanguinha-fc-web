import { describe, expect, it } from 'vitest';
import type { Match } from '../types/football';
import {
  formatFullDateTime,
  formatTimeOnly,
  formatUpcomingKickoffBadge,
  getMatchStatusBadge,
} from './matchSchedule';

function makeMatch(overrides: Partial<Match> = {}): Match {
  return {
    id: 10,
    competitionCode: 'PL',
    competitionName: 'Premier League',
    matchday: 14,
    status: 'TIMED',
    minute: null,
    homeTeam: { id: 1, name: 'Arsenal FC', shortName: 'Arsenal', tla: 'ARS', crestUrl: null },
    awayTeam: { id: 2, name: 'Liverpool FC', shortName: 'Liverpool', tla: 'LIV', crestUrl: null },
    homeScore: null,
    awayScore: null,
    halfTimeHomeScore: null,
    halfTimeAwayScore: null,
    utcDate: new Date(2026, 11, 2, 21, 30, 0).toISOString(),
    lastSyncedAt: new Date(2026, 11, 2, 18, 0, 0).toISOString(),
    statistics: [],
    ...overrides,
  };
}

describe('matchSchedule', () => {
  it('shows "Hoy · HH:mm" when the match is later today (> 60 min away)', () => {
    const now = new Date(2026, 11, 2, 15, 0, 0);
    const kickoff = new Date(2026, 11, 2, 21, 30, 0);

    const badge = formatUpcomingKickoffBadge(kickoff.toISOString(), now.getTime());

    expect(badge.label).toBe(`Hoy · ${formatTimeOnly(kickoff)}`);
    expect(badge.tone).toBe('today');
    expect(badge.showPulseDot).toBe(false);
    expect(badge.tooltip).toBe(formatFullDateTime(kickoff));
  });

  it('shows "En X min" countdown between 6 and 60 minutes before kickoff', () => {
    const now = new Date(2026, 11, 2, 20, 35, 0);
    const kickoff = new Date(2026, 11, 2, 21, 0, 0);

    const badge = formatUpcomingKickoffBadge(kickoff.toISOString(), now.getTime());

    expect(badge.label).toBe('En 25 min');
    expect(badge.tone).toBe('today');
    expect(badge.showPulseDot).toBe(false);
    expect(badge.tooltip).toBe(`Hoy · ${formatTimeOnly(kickoff)}`);
  });

  it('shows "Próximo a iniciar" from 5 minutes before kickoff through 15 minutes grace after kickoff', () => {
    const kickoff = new Date(2026, 11, 2, 21, 0, 0);
    const expectedTooltip = `Hoy · ${formatTimeOnly(kickoff)}`;

    const at5MinBefore = formatUpcomingKickoffBadge(
      kickoff.toISOString(),
      new Date(2026, 11, 2, 20, 55, 0).getTime()
    );
    expect(at5MinBefore).toEqual({
      label: 'Próximo a iniciar',
      tone: 'imminent',
      showPulseDot: true,
      tooltip: expectedTooltip,
    });

    const atKickoff = formatUpcomingKickoffBadge(kickoff.toISOString(), kickoff.getTime());
    expect(atKickoff.label).toBe('Próximo a iniciar');
    expect(atKickoff.tone).toBe('imminent');

    const at10MinLate = formatUpcomingKickoffBadge(
      kickoff.toISOString(),
      new Date(2026, 11, 2, 21, 10, 0).getTime()
    );
    expect(at10MinLate.label).toBe('Próximo a iniciar');
    expect(at10MinLate.tone).toBe('imminent');
  });

  it('falls back to "Hoy · HH:mm" if kickoff passed more than 15 minutes ago without going live', () => {
    const kickoff = new Date(2026, 11, 2, 19, 0, 0);
    const now = new Date(2026, 11, 2, 19, 30, 0);

    const badge = formatUpcomingKickoffBadge(kickoff.toISOString(), now.getTime());

    expect(badge.label).toBe(`Hoy · ${formatTimeOnly(kickoff)}`);
    expect(badge.tone).toBe('today');
    expect(badge.showPulseDot).toBe(false);
  });

  it('shows "Mañana · HH:mm" for next calendar day and handles midnight crossover cleanly', () => {
    const nowAfternoon = new Date(2026, 11, 2, 16, 0, 0);
    const tomorrowKickoff = new Date(2026, 11, 3, 18, 0, 0);

    const tomorrowBadge = formatUpcomingKickoffBadge(
      tomorrowKickoff.toISOString(),
      nowAfternoon.getTime()
    );
    expect(tomorrowBadge.label).toBe(`Mañana · ${formatTimeOnly(tomorrowKickoff)}`);
    expect(tomorrowBadge.tone).toBe('scheduled');
    expect(tomorrowBadge.tooltip).toBe(formatFullDateTime(tomorrowKickoff));

    // 23:40 today -> 00:10 tomorrow (30 min away): shows countdown with "Mañana" tooltip
    const nowLateNight = new Date(2026, 11, 2, 23, 40, 0);
    const afterMidnight = new Date(2026, 11, 3, 0, 10, 0);
    const midnightCountdown = formatUpcomingKickoffBadge(
      afterMidnight.toISOString(),
      nowLateNight.getTime()
    );
    expect(midnightCountdown.label).toBe('En 30 min');
    expect(midnightCountdown.tooltip).toBe(`Mañana · ${formatTimeOnly(afterMidnight)}`);
  });

  it('shows full date and time for matches two or more days away', () => {
    const now = new Date(2026, 11, 2, 16, 0, 0);
    const laterKickoff = new Date(2026, 11, 5, 16, 0, 0);

    const badge = formatUpcomingKickoffBadge(laterKickoff.toISOString(), now.getTime());

    expect(badge.label).toBe(formatFullDateTime(laterKickoff));
    expect(badge.tone).toBe('scheduled');
    expect(badge.showPulseDot).toBe(false);
    expect(badge.tooltip).toBeUndefined();
  });

  it('maps live, finished, and disrupted statuses consistently', () => {
    const nowMs = new Date(2026, 11, 2, 20, 0, 0).getTime();

    expect(getMatchStatusBadge(makeMatch({ status: 'IN_PLAY', minute: 72 }), nowMs)).toEqual({
      label: "72'",
      tone: 'live',
      showPulseDot: true,
    });
    expect(getMatchStatusBadge(makeMatch({ status: 'PAUSED' }), nowMs)).toEqual({
      label: 'DESCANSO',
      tone: 'live',
      showPulseDot: true,
    });
    expect(getMatchStatusBadge(makeMatch({ status: 'FINISHED' }), nowMs)).toEqual({
      label: 'FINAL',
      tone: 'finished',
      showPulseDot: false,
    });
    expect(getMatchStatusBadge(makeMatch({ status: 'POSTPONED' }), nowMs)).toEqual({
      label: 'POSPUESTO',
      tone: 'disrupted',
      showPulseDot: false,
    });
  });

  it('respects explicit 24h and 12h time format options', () => {
    const now = new Date(2026, 11, 2, 10, 0, 0);
    const afternoonKickoff = new Date(2026, 11, 2, 19, 30, 0);

    const time24 = formatTimeOnly(afternoonKickoff, '24h');
    const time12 = formatTimeOnly(afternoonKickoff, '12h');

    expect(time24).toContain('19');
    expect(time12).toMatch(/7:30|07:30/);
    expect(time12).not.toBe(time24);

    const badge12 = formatUpcomingKickoffBadge(
      afternoonKickoff.toISOString(),
      now.getTime(),
      '12h'
    );
    expect(badge12.label).toBe(`Hoy · ${time12}`);
  });
});
