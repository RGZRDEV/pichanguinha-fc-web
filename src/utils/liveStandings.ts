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
 */
export function buildProjectedStandingGroups(
  standings: Standing[],
  matches: Match[],
  applyLiveProjection: boolean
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
      const officialSorted = [...group.rows].sort((a, b) => a.position - b.position);

      // Conserva el mapa posición oficial -> zona para reasignar colores si cambian puestos en vivo
      const zoneBySlot = new Map<
        number,
        { zoneCode: StandingZone | null; zoneLabel: string | null }
      >();
      officialSorted.forEach((row, idx) => {
        zoneBySlot.set(idx + 1, {
          zoneCode: row.zoneCode ?? null,
          zoneLabel: row.zoneLabel ?? null,
        });
      });

      let liveTeamCount = 0;
      const workingRows: ProjectedStanding[] = officialSorted.map((row, idx) => {
        const officialPos = row.position || idx + 1;
        const liveInfo = liveByTeamId.get(row.team.id) ?? null;
        if (liveInfo) {
          liveTeamCount += 1;
        }

        if (!applyLiveProjection || !liveInfo) {
          return {
            ...row,
            position: officialPos,
            officialPosition: officialPos,
            positionDelta: 0,
            liveMatch: liveInfo,
          };
        }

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
          officialPosition: officialPos,
          positionDelta: 0,
          liveMatch: liveInfo,
        };
      });

      if (!applyLiveProjection || liveTeamCount === 0) {
        return {
          name: group.name,
          order: group.order,
          rows: workingRows,
          liveTeamCount,
        };
      }

      const reRanked = [...workingRows]
        .sort((a, b) => {
          if (b.points !== a.points) return b.points - a.points;
          if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
          if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
          if (b.won !== a.won) return b.won - a.won;
          return a.officialPosition - b.officialPosition;
        })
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
        rows: reRanked,
        liveTeamCount,
      };
    });

  return {
    groups,
    activeLiveMatchesCount: activeLiveMatchIds.size,
  };
}
