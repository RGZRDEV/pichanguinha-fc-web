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

export interface MatchVenueInfo {
  venueName: string | null;
  attendance: number | null;
  referee: string | null;
}

export interface StatMetric {
  key: string;
  label: string;
  homeDisplay: string;
  awayDisplay: string;
  homePct: number;
}

export interface StatCategory {
  code: string;
  label: string;
  metrics: StatMetric[];
}

export interface TimelineEvent {
  type:
    | 'GOAL'
    | 'PENALTY_GOAL'
    | 'OWN_GOAL'
    | 'MISSED_PENALTY'
    | 'YELLOW_CARD'
    | 'SECOND_YELLOW'
    | 'RED_CARD'
    | 'SUBSTITUTION'
    | 'VAR'
    | 'HALFTIME'
    | 'FULLTIME'
    | string;
  clock: string | null;
  period: number | null;
  side: 'home' | 'away' | 'neutral' | string;
  primaryPlayer: string | null;
  secondaryPlayer: string | null;
  detail: string | null;
}

export interface LineupPlayer {
  name: string;
  jersey: string | null;
  position: string | null;
  formationPlace: number | null;
  subbedIn: boolean;
  subbedOut: boolean;
}

export interface TeamLineup {
  side: 'home' | 'away' | string;
  teamName: string;
  formation: string | null;
  starters: LineupPlayer[];
  substitutes: LineupPlayer[];
}

export interface RecentMatchSummary {
  opponent: string;
  score: string | null;
  result: string;
  home: boolean;
  competition?: string | null;
}

export interface TeamRecentForm {
  side: 'home' | 'away' | string;
  teamName: string;
  matches: RecentMatchSummary[];
}

export interface BroadcastChannel {
  name: string;
  type: 'TV' | 'STREAMING' | 'FREE_TV' | string;
  detail: string | null;
}

export interface MatchBroadcastInfo {
  region: 'CL' | 'LATAM' | string;
  regionLabel: string;
  channels: BroadcastChannel[];
  note: string | null;
  isOverride: boolean;
}

export interface MatchHighlights {
  matchId: number;
  available: boolean;
  status: 'RESOLVED' | 'FALLBACK_SEARCH' | 'NOT_FINISHED' | string;
  youtubeVideoId: string | null;
  embedUrl: string | null;
  watchUrl: string | null;
  title: string | null;
  channelName: string | null;
  thumbnailUrl: string | null;
  embeddable: boolean;
  source: 'YOUTUBE_API' | 'ADMIN_CURATED' | 'SEARCH_FALLBACK' | 'NONE' | string;
  searchFallbackUrl: string;
  resolvedAt: string | null;
}

export interface MatchDetail {
  match: Match;
  venueInfo: MatchVenueInfo | null;
  statCategories: StatCategory[];
  events: TimelineEvent[];
  lineups: TeamLineup[];
  recentForm: TeamRecentForm[];
  fetchedAt: string;
  broadcast?: MatchBroadcastInfo | null;
  highlights?: MatchHighlights | null;
}

export interface PlayerLeader {
  rank: number;
  playerName: string;
  teamName: string;
  teamCrestUrl: string | null;
  appearances: number;
  goals: number;
  assists: number;
  value: number;
}

export interface CompetitionLeaders {
  competitionCode: string;
  competitionName: string;
  topScorers: PlayerLeader[];
  topAssists: PlayerLeader[];
  fetchedAt: string;
}
