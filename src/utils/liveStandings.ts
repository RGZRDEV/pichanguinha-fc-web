import type { Match, Standing, StandingZone } from '../types/football';

export type LiveOutcome = 'W' | 'D' | 'L';

export interface LiveTeamMatchInfo {
  match: Match;
  opponentShortName: string;
  isHome: boolean;
  teamScore: number;
  opponentScore: number;
  minute: number | null;
  status: Match['status'];
  outcome: LiveOutcome;
  pointsDelta: number;
  gdDelta: number;
}

export interface ProjectedStanding extends Standing {
  officialPosition: number;
  positionDelta: number;
  liveMatch: LiveTeamMatchInfo | null;
}

export interface ProjectedStandingGroup {
  name: string | null;
  order: number;
  rows: ProjectedStanding[];
  liveTeamCount: number;
}

/**
 * `football-data.org` ya incluye en `/standings` los resultados provisionales de los partidos
 * en curso (`IN_PLAY`/`PAUSED`), mientras que ESPN y el simulador mantienen la tabla pre-partido.
 */
export function providerIncludesLiveStandings(provider?: string | null): boolean {
  return provider?.trim().toLowerCase() === 'football-data-org';
}

export function isMatchLiveWithScore(match: Match): boolean {
  return (
    (match.status === 'IN_PLAY' || match.status === 'PAUSED') &&
    match.homeScore != null &&
    match.awayScore != null
  );
}

function resolveOutcome(teamScore: number, opponentScore: number): {
  outcome: LiveOutcome;
  pointsDelta: number;
} {
  if (teamScore > opponentScore) {
    return { outcome: 'W', pointsDelta: 3 };
  }
  if (teamScore < opponentScore) {
    return { outcome: 'L', pointsDelta: 0 };
  }
  return { outcome: 'D', pointsDelta: 1 };
}

function isLiveMatchAlreadyReflected(
  row: Standing,
  liveInfo: LiveTeamMatchInfo,
  standingsIncludeLiveMatches: boolean
): boolean {
  if (!standingsIncludeLiveMatches) {
    return false;
  }
  const rowUpdatedMs = Date.parse(row.updatedAt);
  const kickoffMs = Date.parse(liveInfo.match.utcDate);
  if (Number.isNaN(rowUpdatedMs) || Number.isNaN(kickoffMs) || rowUpdatedMs < kickoffMs) {
    return false;
  }
  if (row.playedGames < 1) {
    return false;
  }
  if (row.goalsFor < liveInfo.teamScore || row.goalsAgainst < liveInfo.opponentScore) {
    return false;
  }
  if (liveInfo.outcome === 'W' && (row.won < 1 || row.points < 3)) {
    return false;
  }
  if (liveInfo.outcome === 'D' && (row.draw < 1 || row.points < 1)) {
    return false;
  }
  if (liveInfo.outcome === 'L' && row.lost < 1) {
    return false;
  }
  return true;
}

function addLiveMatchToStanding(row: Standing, liveInfo: LiveTeamMatchInfo): Standing {
  return {
    ...row,
    playedGames: row.playedGames + 1,
    won: row.won + (liveInfo.outcome === 'W' ? 1 : 0),
    draw: row.draw + (liveInfo.outcome === 'D' ? 1 : 0),
    lost: row.lost + (liveInfo.outcome === 'L' ? 1 : 0),
    goalsFor: row.goalsFor + liveInfo.teamScore,
    goalsAgainst: row.goalsAgainst + liveInfo.opponentScore,
    goalDifference: row.goalDifference + liveInfo.gdDelta,
    points: row.points + liveInfo.pointsDelta,
  };
}

function subtractLiveMatchFromStanding(row: Standing, liveInfo: LiveTeamMatchInfo): Standing {
  return {
    ...row,
    playedGames: row.playedGames - 1,
    won: row.won - (liveInfo.outcome === 'W' ? 1 : 0),
    draw: row.draw - (liveInfo.outcome === 'D' ? 1 : 0),
    lost: row.lost - (liveInfo.outcome === 'L' ? 1 : 0),
    goalsFor: row.goalsFor - liveInfo.teamScore,
    goalsAgainst: row.goalsAgainst - liveInfo.opponentScore,
    goalDifference: row.goalDifference - liveInfo.gdDelta,
    points: row.points - liveInfo.pointsDelta,
  };
}

function compareStandingsByTableRules(a: ProjectedStanding, b: ProjectedStanding): number {
  if (b.points !== a.points) return b.points - a.points;
  if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
  if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
  if (b.won !== a.won) return b.won - a.won;
  return a.officialPosition - b.officialPosition;
}

export function buildLiveTeamMap(matches: Match[]): Map<number, LiveTeamMatchInfo> {
  const byTeamId = new Map<number, LiveTeamMatchInfo>();

  for (const match of matches) {
    if (!isMatchLiveWithScore(match)) continue;
    const homeScore = match.homeScore ?? 0;
    const awayScore = match.awayScore ?? 0;

    const homeOutcome = resolveOutcome(homeScore, awayScore);
    byTeamId.set(match.homeTeam.id, {
      match,
      opponentShortName: match.awayTeam.shortName || match.awayTeam.name,
      isHome: true,
      teamScore: homeScore,
      opponentScore: awayScore,
      minute: match.minute,
      status: match.status,
      outcome: homeOutcome.outcome,
      pointsDelta: homeOutcome.pointsDelta,
      gdDelta: homeScore - awayScore,
    });

    const awayOutcome = resolveOutcome(awayScore, homeScore);
    byTeamId.set(match.awayTeam.id, {
      match,
      opponentShortName: match.homeTeam.shortName || match.homeTeam.name,
      isHome: false,
      teamScore: awayScore,
      opponentScore: homeScore,
      minute: match.minute,
      status: match.status,
      outcome: awayOutcome.outcome,
      pointsDelta: awayOutcome.pointsDelta,
      gdDelta: awayScore - homeScore,
    });
  }

  return byTeamId;
}

/**
 * Agrupa las posiciones por conferencia/grupo y, si `applyLiveProjection` está activo,
 * proyecta PJ, G/E/P, DG, PTS, posición, delta de puestos y zona de clasificación
 * en tiempo real usando los partidos actualmente en curso.
 *
 * Si `standingsIncludeLiveMatches` es `true` (ej. `football-data-org`), evita sumar
 * dos veces los partidos que ya vienen reflejados en la tabla del proveedor y deriva
 * la tabla pre-partido (`Oficial`) restando esos partidos de forma consistente.
 */
export function buildProjectedStandingGroups(
  standings: Standing[],
  matches: Match[],
  applyLiveProjection: boolean,
  standingsIncludeLiveMatches = false
): {
  groups: ProjectedStandingGroup[];
  activeLiveMatchesCount: number;
} {
  if (standings.length === 0) {
    return { groups: [], activeLiveMatchesCount: 0 };
  }

  const liveByTeamId = buildLiveTeamMap(matches);
  const standingTeamIds = new Set(standings.map((row) => row.team.id));
  const activeLiveMatchIds = new Set<number>();
  for (const [teamId, info] of liveByTeamId.entries()) {
    if (standingTeamIds.has(teamId)) {
      activeLiveMatchIds.add(info.match.id);
    }
  }

  const byKey = new Map<string, { name: string | null; order: number; rows: Standing[] }>();
  for (const row of standings) {
    const name = row.groupName?.trim() || null;
    const order = row.groupOrder ?? 0;
    const key = `${order}::${name ?? '__SINGLE__'}`;
    const existing = byKey.get(key);
    if (existing) {
      existing.rows.push(row);
    } else {
      byKey.set(key, { name, order, rows: [row] });
    }
  }

  const groups: ProjectedStandingGroup[] = Array.from(byKey.values())
    .sort((a, b) => a.order - b.order)
    .map((group) => {
      const rawSorted = [...group.rows].sort((a, b) => a.position - b.position);

      // Conserva el mapa posición -> zona para reasignar colores si cambian puestos en vivo
      const zoneBySlot = new Map<
        number,
        { zoneCode: StandingZone | null; zoneLabel: string | null }
      >();
      rawSorted.forEach((row, idx) => {
        zoneBySlot.set(idx + 1, {
          zoneCode: row.zoneCode ?? null,
          zoneLabel: row.zoneLabel ?? null,
        });
      });

      let liveTeamCount = 0;
      let anyAlreadyReflected = false;

      const entries = rawSorted.map((row, idx) => {
        const rawPos = row.position || idx + 1;
        const liveInfo = liveByTeamId.get(row.team.id) ?? null;
        if (liveInfo) {
          liveTeamCount += 1;
        }
        const alreadyReflected =
          liveInfo != null &&
          isLiveMatchAlreadyReflected(row, liveInfo, standingsIncludeLiveMatches);
        if (alreadyReflected) {
          anyAlreadyReflected = true;
        }

        const preMatchBase =
          liveInfo && alreadyReflected ? subtractLiveMatchFromStanding(row, liveInfo) : row;
        const liveBase =
          liveInfo && !alreadyReflected ? addLiveMatchToStanding(row, liveInfo) : row;

        return {
          rawPos,
          liveInfo,
          preMatchBase,
          liveBase,
        };
      });

      if (liveTeamCount === 0) {
        return {
          name: group.name,
          order: group.order,
          rows: entries.map(({ rawPos, preMatchBase }) => ({
            ...preMatchBase,
            position: rawPos,
            officialPosition: rawPos,
            positionDelta: 0,
            liveMatch: null,
          })),
          liveTeamCount: 0,
        };
      }

      // Determina la tabla oficial (pre-partido) y su posición real por equipo
      const officialCandidates: ProjectedStanding[] = entries.map(
        ({ rawPos, liveInfo, preMatchBase }) => ({
          ...preMatchBase,
          position: rawPos,
          officialPosition: rawPos,
          positionDelta: 0,
          liveMatch: liveInfo,
        })
      );

      const officialRanked = (
        anyAlreadyReflected
          ? [...officialCandidates].sort(compareStandingsByTableRules)
          : officialCandidates
      ).map((row, idx) => {
        const officialPos = anyAlreadyReflected ? idx + 1 : row.officialPosition;
        const slotZone = zoneBySlot.get(officialPos);
        return {
          ...row,
          position: officialPos,
          officialPosition: officialPos,
          positionDelta: 0,
          zoneCode: slotZone ? slotZone.zoneCode : row.zoneCode,
          zoneLabel: slotZone ? slotZone.zoneLabel : row.zoneLabel,
        };
      });

      if (!applyLiveProjection) {
        return {
          name: group.name,
          order: group.order,
          rows: officialRanked,
          liveTeamCount,
        };
      }

      const officialPositionByTeamId = new Map<number, number>();
      for (const row of officialRanked) {
        officialPositionByTeamId.set(row.team.id, row.officialPosition);
      }

      const liveCandidates: ProjectedStanding[] = entries.map(({ rawPos, liveInfo, liveBase }) => ({
        ...liveBase,
        position: rawPos,
        officialPosition: officialPositionByTeamId.get(liveBase.team.id) ?? rawPos,
        positionDelta: 0,
        liveMatch: liveInfo,
      }));

      const liveRanked = [...liveCandidates]
        .sort(compareStandingsByTableRules)
        .map((row, idx) => {
          const newPosition = idx + 1;
          const slotZone = zoneBySlot.get(newPosition);
          return {
            ...row,
            position: newPosition,
            positionDelta: row.officialPosition - newPosition,
            zoneCode: slotZone ? slotZone.zoneCode : row.zoneCode,
            zoneLabel: slotZone ? slotZone.zoneLabel : row.zoneLabel,
          };
        });

      return {
        name: group.name,
        order: group.order,
        rows: liveRanked,
        liveTeamCount,
      };
    });

  return {
    groups,
    activeLiveMatchesCount: activeLiveMatchIds.size,
  };
}
