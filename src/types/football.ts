export type MatchStatus =
  | 'SCHEDULED'
  | 'TIMED'
  | 'IN_PLAY'
  | 'PAUSED'
  | 'FINISHED'
  | 'POSTPONED'
  | 'SUSPENDED'
  | 'CANCELLED';

export interface Competition {
  id: number;
  code: string;
  name: string;
  areaName: string;
  emblemUrl: string | null;
  currentMatchday: number | null;
  updatedAt: string;
}

export interface Team {
  id: number;
  name: string;
  shortName: string;
  tla: string | null;
  crestUrl: string | null;
}

export interface MatchStatistic {
  teamId: number;
  teamShortName: string;
  possessionPct: number | null;
  shotsTotal: number | null;
  shotsOnTarget: number | null;
  corners: number | null;
  fouls: number | null;
  yellowCards: number | null;
  redCards: number | null;
}

export interface Match {
  id: number;
  competitionCode: string;
  competitionName: string;
  matchday: number | null;
  status: MatchStatus;
  minute: number | null;
  homeTeam: Team;
  awayTeam: Team;
  homeScore: number | null;
  awayScore: number | null;
  halfTimeHomeScore: number | null;
  halfTimeAwayScore: number | null;
  utcDate: string;
  lastSyncedAt: string;
  statistics: MatchStatistic[];
}

export type StandingZone =
  | 'PRIMARY_QUALIFICATION'
  | 'SECONDARY_QUALIFICATION'
  | 'TERTIARY_QUALIFICATION'
  | 'RELEGATION_PLAYOFF'
  | 'RELEGATION';

export interface Standing {
  position: number;
  groupName?: string | null;
  groupOrder?: number;
  team: Team;
  playedGames: number;
  won: number;
  draw: number;
  lost: number;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  form: string | null;
  zoneCode?: StandingZone | null;
  zoneLabel?: string | null;
  updatedAt: string;
}

export interface HealthStatus {
  status: string;
  version?: string;
  provider: string;
  simulatedMode: boolean;
  liveMatches: number;
  sseClients: number;
  timestamp: string;
}

export interface LiveEventPayload {
  eventType: string;
  competitionCode: string | null;
  timestamp: string;
  match: Match | null;
  standings: Standing[] | null;
}
