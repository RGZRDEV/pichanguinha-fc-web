import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { MatchesSkeleton, StandingsSkeleton } from '../components/DashboardSkeleton';
import { LeagueSidebar } from '../components/LeagueSidebar';
import { LeagueStatsPanel } from '../components/LeagueStatsPanel';
import { LiveNowStrip } from '../components/LiveNowStrip';
import { LiveTickerBar } from '../components/LiveTickerBar';
import { AppFooter } from '../components/layout/AppFooter';
import { MatchCard } from '../components/MatchCard';
import { StandingsTable } from '../components/StandingsTable';
import { useOptionalAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLiveStream } from '../hooks/useLiveStream';
import { useNowTick } from '../hooks/useNowTick';
import { ROUTES } from '../routes/paths';
import { API_BASE_URL, footballApi, isAbortError } from '../services/api';
import type {
  Competition,
  CompetitionLeaders,
  HealthStatus,
  Match,
  MatchStatus,
  Standing,
} from '../types/football';
import { providerIncludesLiveStandings } from '../utils/liveStandings';
import { buildMatchPath } from '../utils/matchShare';

type StatusFilter = 'ALL' | 'LIVE' | 'UPCOMING' | 'FINISHED';
type MobileTab = 'matches' | 'standings' | 'stats';
type RightPanelTab = 'standings' | 'stats';

interface DashboardPageProps {
  initialSection?: 'LIVE';
}

function isLiveStatus(status: MatchStatus): boolean {
  return status === 'IN_PLAY' || status === 'PAUSED';
}

function isUpcomingStatus(status: MatchStatus): boolean {
  return status === 'SCHEDULED' || status === 'TIMED';
}

function statusSortRank(status: MatchStatus): number {
  if (isLiveStatus(status)) return 0;
  if (isUpcomingStatus(status)) return 1;
  if (status === 'FINISHED') return 2;
  return 3;
}

function sortMatchesDynamically(matches: Match[]): Match[] {
  return [...matches].sort((a, b) => {
    const rankDiff = statusSortRank(a.status) - statusSortRank(b.status);
    if (rankDiff !== 0) return rankDiff;

    const timeA = Date.parse(a.utcDate) || 0;
    const timeB = Date.parse(b.utcDate) || 0;

    if (a.status === 'FINISHED' && b.status === 'FINISHED') {
      return timeB - timeA;
    }
    return timeA - timeB;
  });
}

function isNewerSync(existing: Match, incoming: Match): boolean {
  const existingTs = Date.parse(existing.lastSyncedAt);
  const incomingTs = Date.parse(incoming.lastSyncedAt);
  if (Number.isNaN(existingTs) || Number.isNaN(incomingTs)) {
    return false;
  }
  return existingTs > incomingTs;
}

function mergeCompetitionMatches(
  existing: Match[] | undefined,
  incoming: Match[],
  requestStartedAt: number,
  sseTimestamps: Map<number, number>
): Match[] {
  const mergedById = new Map<number, Match>();
  for (const match of incoming) {
    mergedById.set(match.id, match);
  }

  for (const prevMatch of existing ?? []) {
    const sseAt = sseTimestamps.get(prevMatch.id) ?? 0;
    const incomingMatch = mergedById.get(prevMatch.id);
    if (incomingMatch) {
      if (sseAt > requestStartedAt || isNewerSync(prevMatch, incomingMatch)) {
        mergedById.set(prevMatch.id, prevMatch);
      }
    } else if (sseAt > requestStartedAt) {
      mergedById.set(prevMatch.id, prevMatch);
    }
  }

  return Array.from(mergedById.values());
}

function findStaleLiveCompetitions(
  currentMap: Record<string, Match[]>,
  liveMatches: Match[],
  requestStartedAt: number,
  sseTimestamps: Map<number, number>,
  fullLoadedComps: Set<string>
): string[] {
  const incomingLiveIds = new Set(liveMatches.map((m) => m.id));
  const stale: string[] = [];

  for (const [compCode, list] of Object.entries(currentMap)) {
    if (!fullLoadedComps.has(compCode)) continue;
    const hasStaleLive = list.some((m) => {
      if (!isLiveStatus(m.status)) return false;
      if (incomingLiveIds.has(m.id)) return false;
      const sseAt = sseTimestamps.get(m.id) ?? 0;
      return sseAt <= requestStartedAt;
    });
    if (hasStaleLive) {
      stale.push(compCode);
    }
  }

  return stale;
}

function mergeLiveMatchesIntoMap(
  prev: Record<string, Match[]>,
  liveMatches: Match[],
  requestStartedAt: number,
  sseTimestamps: Map<number, number>,
  fullLoadedComps: Set<string>
): Record<string, Match[]> {
  const next: Record<string, Match[]> = { ...prev };
  const incomingLiveIds = new Set<number>();
  const groupedIncoming = new Map<string, Match[]>();

  for (const match of liveMatches) {
    incomingLiveIds.add(match.id);
    const bucket = groupedIncoming.get(match.competitionCode);
    if (bucket) {
      bucket.push(match);
    } else {
      groupedIncoming.set(match.competitionCode, [match]);
    }
  }

  for (const [compCode, incomingList] of groupedIncoming.entries()) {
    const currentList = next[compCode] ?? [];
    const byId = new Map<number, Match>(currentList.map((m) => [m.id, m]));

    for (const incomingMatch of incomingList) {
      const existing = byId.get(incomingMatch.id);
      const sseAt = sseTimestamps.get(incomingMatch.id) ?? 0;
      if (existing && (sseAt > requestStartedAt || isNewerSync(existing, incomingMatch))) {
        continue;
      }
      byId.set(incomingMatch.id, incomingMatch);
    }

    next[compCode] = Array.from(byId.values());
  }

  for (const [compCode, list] of Object.entries(next)) {
    if (fullLoadedComps.has(compCode)) continue;
    const hasStaleLive = list.some((m) => {
      if (!isLiveStatus(m.status)) return false;
      if (incomingLiveIds.has(m.id)) return false;
      const sseAt = sseTimestamps.get(m.id) ?? 0;
      return sseAt <= requestStartedAt;
    });

    if (hasStaleLive) {
      next[compCode] = list.filter((m) => {
        if (!isLiveStatus(m.status)) return true;
        if (incomingLiveIds.has(m.id)) return true;
        const sseAt = sseTimestamps.get(m.id) ?? 0;
        return sseAt > requestStartedAt;
      });
    }
  }

  return next;
}

function getErrorMessage(reason: unknown): string {
  if (reason instanceof Error && reason.message) {
    return reason.message;
  }
  return 'Error desconocido al consultar la API';
}

const SIDEBAR_COLLAPSED_KEY = 'pichanguinha.sidebarCollapsed';

function readInitialSidebarCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function DashboardPage({ initialSection }: DashboardPageProps) {
  const { code: routeLeagueCode } = useParams<{ code?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const auth = useOptionalAuth();
  const { pushToast } = useToast();
  const favoriteTeamIds = auth?.favoriteTeamIds;

  const urlCode =
    initialSection === 'LIVE'
      ? 'LIVE'
      : routeLeagueCode
      ? routeLeagueCode.trim().toUpperCase()
      : null;

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(readInitialSidebarCollapsed);

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [selectedCode, setSelectedCode] = useState<string>(() => urlCode ?? 'PL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [mobileTab, setMobileTab] = useState<MobileTab>('matches');
  const [rightPanelTab, setRightPanelTab] = useState<RightPanelTab>('standings');
  const [matchesByComp, setMatchesByComp] = useState<Record<string, Match[]>>({});
  const [standingsByComp, setStandingsByComp] = useState<Record<string, Standing[]>>({});
  const [leadersByComp, setLeadersByComp] = useState<Record<string, CompetitionLeaders>>({});
  const [loadingLeadersCode, setLoadingLeadersCode] = useState<string | null>(null);
  const [leadersErrorByComp, setLeadersErrorByComp] = useState<Record<string, string | null>>({});
  const [flashingIds, setFlashingIds] = useState<Record<number, boolean>>({});
  const [focusedMatchId, setFocusedMatchId] = useState<number | null>(null);
  const [liveGoalAnnouncement, setLiveGoalAnnouncement] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [loadingCompCode, setLoadingCompCode] = useState<string | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const flashTimersRef = useRef<Map<number, number>>(new Map());
  const focusTimerRef = useRef<number | null>(null);
  const goalAnnounceTimerRef = useRef<number | null>(null);
  const pendingScrollIdRef = useRef<number | null>(null);

  const sseMatchUpdatedAtRef = useRef<Map<number, number>>(new Map());
  const sseStandingsUpdatedAtRef = useRef<Map<string, number>>(new Map());
  const knownScoresRef = useRef<Map<number, { home: number | null; away: number | null }>>(
    new Map()
  );

  const loadedCompsRef = useRef<Set<string>>(new Set());
  const loadingCompsRef = useRef<Set<string>>(new Set());
  const hasInitializedSelectionRef = useRef(false);
  const selectedCodeRef = useRef<string>(urlCode ?? 'PL');
  const urlCodeRef = useRef<string | null>(urlCode);
  const competitionsCountRef = useRef<number>(0);
  const matchesByCompRef = useRef<Record<string, Match[]>>({});

  const loadAbortRef = useRef<AbortController | null>(null);
  const compAbortRef = useRef<AbortController | null>(null);
  const leadersAbortRef = useRef<AbortController | null>(null);
  const resyncAbortRef = useRef<AbortController | null>(null);
  const leadersLoadedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    urlCodeRef.current = urlCode;
  }, [urlCode]);

  useEffect(() => {
    selectedCodeRef.current = selectedCode;
  }, [selectedCode]);

  useEffect(() => {
    competitionsCountRef.current = competitions.length;
  }, [competitions.length]);

  useEffect(() => {
    matchesByCompRef.current = matchesByComp;
  }, [matchesByComp]);

  useEffect(() => {
    const flashTimers = flashTimersRef.current;
    return () => {
      flashTimers.forEach((timerId) => window.clearTimeout(timerId));
      flashTimers.clear();
      if (focusTimerRef.current != null) {
        window.clearTimeout(focusTimerRef.current);
      }
      if (goalAnnounceTimerRef.current != null) {
        window.clearTimeout(goalAnnounceTimerRef.current);
      }
      loadAbortRef.current?.abort();
      compAbortRef.current?.abort();
      leadersAbortRef.current?.abort();
      resyncAbortRef.current?.abort();
    };
  }, []);

  const recordKnownScores = useCallback((matches: Match[], overwrite = false) => {
    for (const match of matches) {
      if (overwrite || !knownScoresRef.current.has(match.id)) {
        knownScoresRef.current.set(match.id, {
          home: match.homeScore,
          away: match.awayScore,
        });
      }
    }
  }, []);

  const handleToggleSidebarCollapse = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? '1' : '0');
      } catch {
        // Ignora restricciones de localStorage
      }
      return next;
    });
  }, []);

  const flashMatch = useCallback((matchId: number) => {
    const existing = flashTimersRef.current.get(matchId);
    if (existing != null) {
      window.clearTimeout(existing);
    }
    setFlashingIds((prev) => ({ ...prev, [matchId]: true }));
    const timerId = window.setTimeout(() => {
      flashTimersRef.current.delete(matchId);
      setFlashingIds((prev) => {
        const next = { ...prev };
        delete next[matchId];
        return next;
      });
    }, 2400);
    flashTimersRef.current.set(matchId, timerId);
  }, []);

  const handleMatchUpdate = useCallback(
    (updated: Match) => {
      sseMatchUpdatedAtRef.current.set(updated.id, Date.now());

      const prevScore = knownScoresRef.current.get(updated.id);
      const scoreChanged =
        prevScore !== undefined &&
        (prevScore.home !== updated.homeScore || prevScore.away !== updated.awayScore);

      knownScoresRef.current.set(updated.id, {
        home: updated.homeScore,
        away: updated.awayScore,
      });

      setMatchesByComp((prev) => {
        const list = prev[updated.competitionCode] ?? [];
        const exists = list.some((m) => m.id === updated.id);
        const nextList = exists
          ? list.map((m) => (m.id === updated.id ? updated : m))
          : [...list, updated];
        return { ...prev, [updated.competitionCode]: nextList };
      });

      if (scoreChanged) {
        flashMatch(updated.id);
        if (updated.homeScore != null && updated.awayScore != null) {
          const homeLabel = updated.homeTeam.shortName || updated.homeTeam.name;
          const awayLabel = updated.awayTeam.shortName || updated.awayTeam.name;
          const minuteLabel = updated.minute != null ? ` (${updated.minute}')` : '';
          setLiveGoalAnnouncement(
            `¡Actualización de marcador en ${updated.competitionName}! ${homeLabel} ${updated.homeScore} - ${updated.awayScore} ${awayLabel}${minuteLabel}`
          );
          if (goalAnnounceTimerRef.current != null) {
            window.clearTimeout(goalAnnounceTimerRef.current);
          }
          goalAnnounceTimerRef.current = window.setTimeout(() => {
            setLiveGoalAnnouncement('');
            goalAnnounceTimerRef.current = null;
          }, 6000);

          const homeScored = (updated.homeScore ?? 0) > (prevScore.home ?? 0);
          const awayScored = (updated.awayScore ?? 0) > (prevScore.away ?? 0);
          const scoringTeam = homeScored
            ? updated.homeTeam
            : awayScored
            ? updated.awayTeam
            : null;
          const involvesFavorite =
            favoriteTeamIds != null &&
            (favoriteTeamIds.has(updated.homeTeam.id) || favoriteTeamIds.has(updated.awayTeam.id));

          if (scoringTeam && involvesFavorite) {
            const scorerName = scoringTeam.shortName || scoringTeam.name;
            pushToast({
              variant: 'goal',
              badge: `★ GOL FAVORITO${updated.minute != null ? ` · ${updated.minute}'` : ''}`,
              title: `¡Gol de ${scorerName}!`,
              subtitle: `${homeLabel} ${updated.homeScore} - ${updated.awayScore} ${awayLabel} · ${updated.competitionName}`,
              crestUrl: scoringTeam.crestUrl,
              actionLabel: 'Ver Favoritos →',
              actionTo: ROUTES.FAVORITES,
            });
          }
        }
      }
    },
    [favoriteTeamIds, flashMatch, pushToast]
  );

  const handleStandingsUpdate = useCallback((compCode: string, table: Standing[]) => {
    sseStandingsUpdatedAtRef.current.set(compCode, Date.now());
    setStandingsByComp((prev) => ({ ...prev, [compCode]: table }));
  }, []);

  const loadCompetitionData = useCallback(
    async (
      code: string,
      options?: { signal?: AbortSignal; showSpinner?: boolean; force?: boolean }
    ): Promise<string[]> => {
      if (code === 'LIVE') return [];
      if (!options?.force && loadingCompsRef.current.has(code)) return [];

      loadingCompsRef.current.add(code);
      if (options?.showSpinner) {
        setLoadingCompCode(code);
      }

      const requestStartedAt = Date.now();
      const errors: string[] = [];

      try {
        const [matchesRes, standingsRes] = await Promise.allSettled([
          footballApi.getMatchesByCompetition(code, { signal: options?.signal }),
          footballApi.getStandings(code, { signal: options?.signal }),
        ]);

        if (options?.signal?.aborted) return [];

        if (matchesRes.status === 'fulfilled') {
          recordKnownScores(matchesRes.value);
          setMatchesByComp((prev) => ({
            ...prev,
            [code]: mergeCompetitionMatches(
              prev[code],
              matchesRes.value,
              requestStartedAt,
              sseMatchUpdatedAtRef.current
            ),
          }));
        } else if (!isAbortError(matchesRes.reason)) {
          errors.push(`partidos de ${code}: ${getErrorMessage(matchesRes.reason)}`);
        }

        if (standingsRes.status === 'fulfilled') {
          setStandingsByComp((prev) => {
            const sseAt = sseStandingsUpdatedAtRef.current.get(code) ?? 0;
            if (sseAt > requestStartedAt) {
              return prev;
            }
            return { ...prev, [code]: standingsRes.value };
          });
        } else if (!isAbortError(standingsRes.reason)) {
          errors.push(`posiciones de ${code}: ${getErrorMessage(standingsRes.reason)}`);
        }

        if (matchesRes.status === 'fulfilled' && standingsRes.status === 'fulfilled') {
          loadedCompsRef.current.add(code);
        }

        return errors;
      } finally {
        loadingCompsRef.current.delete(code);
        if (options?.showSpinner) {
          setLoadingCompCode((current) => (current === code ? null : current));
        }
      }
    },
    [recordKnownScores]
  );

  const resyncActiveData = useCallback(async () => {
    resyncAbortRef.current?.abort();
    const controller = new AbortController();
    resyncAbortRef.current = controller;
    const { signal } = controller;

    const requestStartedAt = Date.now();
    const activeCode = selectedCodeRef.current;

    const [healthRes, liveRes, activeMatchesRes, activeStandingsRes] = await Promise.allSettled([
      footballApi.getHealth({ signal }),
      footballApi.getLiveMatches({ signal }),
      activeCode !== 'LIVE'
        ? footballApi.getMatchesByCompetition(activeCode, { signal })
        : Promise.resolve(null),
      activeCode !== 'LIVE'
        ? footballApi.getStandings(activeCode, { signal })
        : Promise.resolve(null),
    ]);

    if (signal.aborted) return;

    let anySuccess = false;

    if (healthRes.status === 'fulfilled') {
      anySuccess = true;
      setHealth(healthRes.value);
    }

    let staleLiveCompCodes: string[] = [];

    if (liveRes.status === 'fulfilled') {
      anySuccess = true;
      recordKnownScores(liveRes.value);
      staleLiveCompCodes = findStaleLiveCompetitions(
        matchesByCompRef.current,
        liveRes.value,
        requestStartedAt,
        sseMatchUpdatedAtRef.current,
        loadedCompsRef.current
      );
      setMatchesByComp((prev) =>
        mergeLiveMatchesIntoMap(
          prev,
          liveRes.value,
          requestStartedAt,
          sseMatchUpdatedAtRef.current,
          loadedCompsRef.current
        )
      );
    }

    if (activeCode !== 'LIVE') {
      if (activeMatchesRes.status === 'fulfilled' && activeMatchesRes.value !== null) {
        anySuccess = true;
        recordKnownScores(activeMatchesRes.value);
        setMatchesByComp((prev) => ({
          ...prev,
          [activeCode]: mergeCompetitionMatches(
            prev[activeCode],
            activeMatchesRes.value!,
            requestStartedAt,
            sseMatchUpdatedAtRef.current
          ),
        }));
      }

      if (activeStandingsRes.status === 'fulfilled' && activeStandingsRes.value !== null) {
        anySuccess = true;
        setStandingsByComp((prev) => {
          const sseAt = sseStandingsUpdatedAtRef.current.get(activeCode) ?? 0;
          if (sseAt > requestStartedAt) return prev;
          return { ...prev, [activeCode]: activeStandingsRes.value! };
        });
      }

      if (
        activeMatchesRes.status === 'fulfilled' &&
        activeMatchesRes.value !== null &&
        activeStandingsRes.status === 'fulfilled' &&
        activeStandingsRes.value !== null
      ) {
        loadedCompsRef.current.add(activeCode);
      }
    }

    const extraRefreshCodes = staleLiveCompCodes.filter((c) => c !== activeCode);
    if (extraRefreshCodes.length > 0 && !signal.aborted) {
      await Promise.allSettled(
        extraRefreshCodes.map((code) =>
          loadCompetitionData(code, { signal, showSpinner: false, force: true })
        )
      );
    }

    if (anySuccess && competitionsCountRef.current > 0) {
      setError(null);
    }
  }, [loadCompetitionData, recordKnownScores]);

  const { streamState, lastEventAt, reconnectNow } = useLiveStream({
    onMatchUpdate: handleMatchUpdate,
    onStandingsUpdate: handleStandingsUpdate,
    onReconnect: resyncActiveData,
    onFallbackPoll: resyncActiveData,
  });

  const runInitialLoad = useCallback(
    async (isManualRetry = false) => {
      loadAbortRef.current?.abort();
      const controller = new AbortController();
      loadAbortRef.current = controller;
      const { signal } = controller;

      if (!isManualRetry) {
        setLoading(true);
      } else {
        setIsRetrying(true);
      }
      setError(null);

      const requestStartedAt = Date.now();
      const partialErrors: string[] = [];

      try {
        const [healthRes, compsRes, liveRes] = await Promise.allSettled([
          footballApi.getHealth({ signal }),
          footballApi.getCompetitions({ signal }),
          footballApi.getLiveMatches({ signal }),
        ]);

        if (signal.aborted) return;

        if (healthRes.status === 'fulfilled') {
          setHealth(healthRes.value);
        } else if (!isAbortError(healthRes.reason)) {
          partialErrors.push(`estado del servicio: ${getErrorMessage(healthRes.reason)}`);
        }

        let comps: Competition[] = [];
        if (compsRes.status === 'fulfilled') {
          comps = compsRes.value;
          setCompetitions(comps);
        } else if (!isAbortError(compsRes.reason)) {
          partialErrors.push(`competiciones: ${getErrorMessage(compsRes.reason)}`);
        }

        let liveMatches: Match[] = [];
        if (liveRes.status === 'fulfilled') {
          liveMatches = liveRes.value;
          recordKnownScores(liveMatches);
          setMatchesByComp((prev) =>
            mergeLiveMatchesIntoMap(
              prev,
              liveMatches,
              requestStartedAt,
              sseMatchUpdatedAtRef.current,
              loadedCompsRef.current
            )
          );
        } else if (!isAbortError(liveRes.reason)) {
          partialErrors.push(`partidos en vivo: ${getErrorMessage(liveRes.reason)}`);
        }

        const hasCriticalFailure =
          compsRes.status === 'rejected' &&
          competitionsCountRef.current === 0 &&
          liveRes.status === 'rejected';

        if (hasCriticalFailure) {
          const reasonMsg = getErrorMessage(compsRes.reason);
          setError(
            `No se pudo conectar con el backend (${reasonMsg}). Verifica que la API esté disponible en ${API_BASE_URL}.`
          );
          return;
        }

        let targetCode = selectedCodeRef.current;
        if (!hasInitializedSelectionRef.current) {
          const explicitUrlCode = urlCodeRef.current;
          targetCode =
            explicitUrlCode ??
            (liveMatches.length > 0
              ? 'LIVE'
              : comps.some((c) => c.code === 'PL')
              ? 'PL'
              : comps[0]?.code ?? 'LIVE');
          hasInitializedSelectionRef.current = true;
          selectedCodeRef.current = targetCode;
          setSelectedCode(targetCode);
        }

        if (targetCode !== 'LIVE') {
          const compErrors = await loadCompetitionData(targetCode, {
            signal,
            showSpinner: false,
            force: isManualRetry,
          });
          partialErrors.push(...compErrors);
        }

        if (signal.aborted) return;

        if (partialErrors.length > 0) {
          setError(`Algunos datos no pudieron cargarse (${partialErrors[0]}).`);
        } else {
          setError(null);
        }
      } finally {
        if (!signal.aborted) {
          setLoading(false);
          setIsRetrying(false);
        }
      }
    },
    [loadCompetitionData, recordKnownScores]
  );

  useEffect(() => {
    void runInitialLoad(false);
    return () => {
      loadAbortRef.current?.abort();
    };
  }, [runInitialLoad]);

  const handleRetry = useCallback(() => {
    if (streamState !== 'connected') {
      reconnectNow();
    }
    void runInitialLoad(true);
  }, [reconnectNow, runInitialLoad, streamState]);

  const ensureCompetitionLoaded = useCallback(
    (code: string, showSpinner: boolean) => {
      if (code === 'LIVE' || loadedCompsRef.current.has(code)) return;

      compAbortRef.current?.abort();
      const controller = new AbortController();
      compAbortRef.current = controller;

      void loadCompetitionData(code, {
        signal: controller.signal,
        showSpinner,
      }).then((compErrors) => {
        if (controller.signal.aborted) return;
        if (compErrors.length > 0) {
          setError(`No se pudieron cargar todos los datos de ${code} (${compErrors[0]}).`);
        } else {
          setError(null);
        }
      });
    },
    [loadCompetitionData]
  );

  const ensureLeadersLoaded = useCallback((code: string, force = false) => {
    if (code === 'LIVE') return;
    if (!force && leadersLoadedRef.current.has(code)) return;

    leadersAbortRef.current?.abort();
    const controller = new AbortController();
    leadersAbortRef.current = controller;

    setLoadingLeadersCode(code);
    setLeadersErrorByComp((prev) => ({ ...prev, [code]: null }));

    void footballApi
      .getCompetitionLeaders(code, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        leadersLoadedRef.current.add(code);
        setLeadersByComp((prev) => ({ ...prev, [code]: data }));
      })
      .catch((err) => {
        if (controller.signal.aborted || isAbortError(err)) return;
        setLeadersErrorByComp((prev) => ({
          ...prev,
          [code]: err instanceof Error ? err.message : 'No se pudieron cargar las estadísticas de liga.',
        }));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingLeadersCode((current) => (current === code ? null : current));
        }
      });
  }, []);

  // Sincronizar cambios de URL (atrás/adelante o enlaces directos a /en-vivo o /liga/:code)
  useEffect(() => {
    if (!urlCode || urlCode === selectedCodeRef.current) return;
    hasInitializedSelectionRef.current = true;
    selectedCodeRef.current = urlCode;
    setSelectedCode(urlCode);
    setStatusFilter('ALL');
    setMobileTab('matches');
    ensureCompetitionLoaded(urlCode, true);
    if (rightPanelTab === 'stats' && urlCode !== 'LIVE') {
      ensureLeadersLoaded(urlCode);
    }
  }, [urlCode, ensureCompetitionLoaded, ensureLeadersLoaded, rightPanelTab]);

  const handleSelectCompetition = useCallback(
    (code: string) => {
      hasInitializedSelectionRef.current = true;
      selectedCodeRef.current = code;
      setSelectedCode(code);
      setStatusFilter('ALL');
      setMobileTab('matches');
      ensureCompetitionLoaded(code, true);
      if (rightPanelTab === 'stats' && code !== 'LIVE') {
        ensureLeadersLoaded(code);
      }
      navigate(code === 'LIVE' ? ROUTES.LIVE : ROUTES.league(code));
    },
    [ensureCompetitionLoaded, ensureLeadersLoaded, navigate, rightPanelTab]
  );

  const handleSwitchRightPanel = useCallback(
    (tab: RightPanelTab) => {
      setRightPanelTab(tab);
      if (tab === 'stats' && selectedCode !== 'LIVE') {
        ensureLeadersLoaded(selectedCode);
      }
    },
    [ensureLeadersLoaded, selectedCode]
  );

  const handleSwitchMobileTab = useCallback(
    (tab: MobileTab) => {
      setMobileTab(tab);
      if (tab === 'standings') {
        setRightPanelTab('standings');
      } else if (tab === 'stats') {
        setRightPanelTab('stats');
        if (selectedCode !== 'LIVE') {
          ensureLeadersLoaded(selectedCode);
        }
      }
    },
    [ensureLeadersLoaded, selectedCode]
  );

  const handleOpenMatchCenter = useCallback(
    (match: Match) => {
      navigate(buildMatchPath(match), {
        state: {
          match,
          standings: standingsByComp[match.competitionCode] ?? [],
          returnTo: location.pathname,
        },
      });
    },
    [location.pathname, navigate, standingsByComp]
  );

  const handleSelectLiveMatch = useCallback(
    (match: Match) => {
      hasInitializedSelectionRef.current = true;
      selectedCodeRef.current = match.competitionCode;
      setSelectedCode(match.competitionCode);
      setStatusFilter('ALL');
      setMobileTab('matches');
      ensureCompetitionLoaded(match.competitionCode, false);
      pendingScrollIdRef.current = match.id;
      setFocusedMatchId(match.id);
      if (focusTimerRef.current != null) {
        window.clearTimeout(focusTimerRef.current);
      }
      focusTimerRef.current = window.setTimeout(() => {
        setFocusedMatchId(null);
        focusTimerRef.current = null;
      }, 2200);
      navigate(ROUTES.league(match.competitionCode));
    },
    [ensureCompetitionLoaded, navigate]
  );

  useEffect(() => {
    const targetId = pendingScrollIdRef.current;
    if (targetId == null) return;
    pendingScrollIdRef.current = null;

    const rafId = window.requestAnimationFrame(() => {
      const el = document.getElementById(`match-${targetId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [selectedCode, statusFilter, mobileTab, focusedMatchId]);

  const liveCountByComp = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const [code, list] of Object.entries(matchesByComp)) {
      counts[code] = list.filter((m) => isLiveStatus(m.status)).length;
    }
    return counts;
  }, [matchesByComp]);

  const allLiveMatches = useMemo(() => {
    const live = Object.values(matchesByComp)
      .flat()
      .filter((m) => isLiveStatus(m.status));
    return sortMatchesDynamically(live);
  }, [matchesByComp]);

  const totalLiveCount = allLiveMatches.length;

  const baseMatches = useMemo(() => {
    if (selectedCode === 'LIVE') {
      return allLiveMatches;
    }
    return sortMatchesDynamically(matchesByComp[selectedCode] ?? []);
  }, [allLiveMatches, matchesByComp, selectedCode]);

  const filterCounts = useMemo(() => {
    let live = 0;
    let upcoming = 0;
    let finished = 0;
    for (const m of baseMatches) {
      if (isLiveStatus(m.status)) live += 1;
      else if (isUpcomingStatus(m.status)) upcoming += 1;
      else if (m.status === 'FINISHED') finished += 1;
    }
    return {
      ALL: baseMatches.length,
      LIVE: live,
      UPCOMING: upcoming,
      FINISHED: finished,
    };
  }, [baseMatches]);

  const visibleMatches = useMemo(() => {
    if (selectedCode === 'LIVE' || statusFilter === 'ALL') {
      return baseMatches;
    }
    if (statusFilter === 'LIVE') {
      return baseMatches.filter((m) => isLiveStatus(m.status));
    }
    if (statusFilter === 'UPCOMING') {
      return baseMatches.filter((m) => isUpcomingStatus(m.status));
    }
    return baseMatches.filter((m) => m.status === 'FINISHED');
  }, [baseMatches, selectedCode, statusFilter]);

  const selectedCompetition = competitions.find((c) => c.code === selectedCode);
  const visibleStandings = selectedCode !== 'LIVE' ? standingsByComp[selectedCode] ?? [] : [];
  const isSelectedCompLoading = loadingCompCode === selectedCode;
  const hasUpcomingVisibleMatches = useMemo(
    () => visibleMatches.some((m) => isUpcomingStatus(m.status)),
    [visibleMatches]
  );
  const nowMs = useNowTick(hasUpcomingVisibleMatches);

  const filterOptions: { key: StatusFilter; label: string; count: number }[] = [
    { key: 'ALL', label: 'Todos', count: filterCounts.ALL },
    { key: 'LIVE', label: 'En vivo', count: filterCounts.LIVE },
    { key: 'UPCOMING', label: 'Próximos', count: filterCounts.UPCOMING },
    { key: 'FINISHED', label: 'Finalizados', count: filterCounts.FINISHED },
  ];

  return (
    <div className={`app-shell ${sidebarCollapsed ? 'is-sidebar-collapsed' : ''}`}>
      <a href="#main-content" className="skip-link">
        Saltar al contenido
      </a>

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveGoalAnnouncement}
      </div>

      <LeagueSidebar
        competitions={competitions}
        selectedCode={selectedCode}
        liveCountByComp={liveCountByComp}
        totalLiveCount={totalLiveCount}
        streamState={streamState}
        collapsed={sidebarCollapsed}
        loading={loading}
        onSelect={handleSelectCompetition}
        onToggleCollapse={handleToggleSidebarCollapse}
      />

      <div className="main-area">
        <LiveTickerBar streamState={streamState} lastEventAt={lastEventAt} health={health} />

        <main id="main-content" className="content">
          {error && (
            <div className="error-banner" role="alert">
              <span className="error-banner-text">{error}</span>
              <button
                type="button"
                className="retry-btn"
                onClick={handleRetry}
                disabled={isRetrying}
              >
                {isRetrying ? 'Reintentando...' : 'Reintentar'}
              </button>
            </div>
          )}

          {!loading && selectedCode !== 'LIVE' && allLiveMatches.length > 0 && (
            <LiveNowStrip
              liveMatches={allLiveMatches}
              onSelectMatch={handleSelectLiveMatch}
              onViewAllLive={() => handleSelectCompetition('LIVE')}
            />
          )}

          <div className="content-header">
            <div className="content-title-row">
              <div>
                <h2>
                  {selectedCode === 'LIVE'
                    ? 'Partidos En Vivo'
                    : selectedCompetition?.name ?? selectedCode}
                </h2>
                <p>
                  {selectedCode === 'LIVE'
                    ? `${visibleMatches.length} ${
                        visibleMatches.length === 1
                          ? 'partido jugándose ahora mismo'
                          : 'partidos jugándose ahora mismo'
                      }`
                    : `${selectedCompetition?.areaName ?? ''} · Jornada ${
                        selectedCompetition?.currentMatchday ?? '-'
                      }`}
                </p>
              </div>

              {selectedCode !== 'LIVE' && (
                loading ? (
                  <div className="mobile-view-tabs is-skeleton" aria-hidden="true">
                    <span className="sk-mobile-tab skeleton-shimmer" />
                    <span className="sk-mobile-tab skeleton-shimmer" />
                    <span className="sk-mobile-tab skeleton-shimmer" />
                  </div>
                ) : (
                  <div className="mobile-view-tabs" role="tablist" aria-label="Vista de competición">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mobileTab === 'matches'}
                      className={`view-tab-btn ${mobileTab === 'matches' ? 'active' : ''}`}
                      onClick={() => handleSwitchMobileTab('matches')}
                    >
                      Partidos
                      <span className="tab-count">{baseMatches.length}</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mobileTab === 'standings'}
                      className={`view-tab-btn ${mobileTab === 'standings' ? 'active' : ''}`}
                      onClick={() => handleSwitchMobileTab('standings')}
                    >
                      Posiciones
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mobileTab === 'stats'}
                      className={`view-tab-btn ${mobileTab === 'stats' ? 'active' : ''}`}
                      onClick={() => handleSwitchMobileTab('stats')}
                    >
                      Estadísticas
                    </button>
                  </div>
                )
              )}
            </div>

            {selectedCode !== 'LIVE' && (loading || baseMatches.length > 0) && (
              <div
                className={`status-filter-bar ${
                  !loading && mobileTab !== 'matches' ? 'hide-on-mobile-standings' : ''
                } ${loading ? 'is-skeleton' : ''}`}
                role={loading ? undefined : 'group'}
                aria-label={loading ? undefined : 'Filtrar partidos por estado'}
                aria-hidden={loading ? true : undefined}
              >
                {loading ? (
                  <>
                    <span className="sk-filter-chip skeleton-shimmer" />
                    <span className="sk-filter-chip skeleton-shimmer" />
                    <span className="sk-filter-chip skeleton-shimmer" />
                  </>
                ) : (
                  filterOptions.map((opt) => {
                    if (opt.key !== 'ALL' && opt.count === 0) return null;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        className={`filter-chip ${statusFilter === opt.key ? 'active' : ''} ${
                          opt.key === 'LIVE' ? 'is-live-chip' : ''
                        }`}
                        aria-pressed={statusFilter === opt.key}
                        onClick={() => setStatusFilter(opt.key)}
                      >
                        {opt.key === 'LIVE' && <span className="pulse-dot" />}
                        <span>{opt.label}</span>
                        <span className="chip-count">{opt.count}</span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {loading ? (
            <div className="dashboard-grid">
              <section className="matches-section">
                <MatchesSkeleton count={6} />
              </section>
              <div className="standings-section">
                <StandingsSkeleton rows={16} />
              </div>
            </div>
          ) : (
            <div
              className={`dashboard-grid ${selectedCode === 'LIVE' ? 'single-col' : ''} ${
                mobileTab !== 'matches' ? 'mobile-show-standings' : 'mobile-show-matches'
              }`}
            >
              <section className="matches-section">
                {isSelectedCompLoading && visibleMatches.length === 0 ? (
                  <MatchesSkeleton count={4} />
                ) : (
                  <div className="matches-grid">
                    {visibleMatches.length === 0 ? (
                      <p className="empty-state">
                        {selectedCode === 'LIVE'
                          ? 'No hay partidos en vivo en este momento. Explora una liga para ver próximos encuentros o resultados.'
                          : 'No hay partidos para mostrar con este filtro.'}
                      </p>
                    ) : (
                      visibleMatches.map((match, idx) => (
                        <MatchCard
                          key={match.id}
                          match={match}
                          nowMs={nowMs}
                          isFlashing={Boolean(flashingIds[match.id])}
                          isFocused={focusedMatchId === match.id}
                          eagerCrests={idx < 4}
                          onOpenDetail={handleOpenMatchCenter}
                        />
                      ))
                    )}
                  </div>
                )}
              </section>

              {selectedCode !== 'LIVE' && (
                <div className="standings-section">
                  <div
                    className="desktop-right-tabs"
                    role="tablist"
                    aria-label="Panel de posiciones y estadísticas"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={rightPanelTab === 'standings'}
                      className={`view-tab-btn ${rightPanelTab === 'standings' ? 'active' : ''}`}
                      onClick={() => handleSwitchRightPanel('standings')}
                    >
                      Posiciones
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={rightPanelTab === 'stats'}
                      className={`view-tab-btn ${rightPanelTab === 'stats' ? 'active' : ''}`}
                      onClick={() => handleSwitchRightPanel('stats')}
                    >
                      Estadísticas
                    </button>
                  </div>

                  {rightPanelTab === 'stats' ? (
                    <LeagueStatsPanel
                      key={`stats-${selectedCode}`}
                      competitionName={selectedCompetition?.name ?? selectedCode}
                      leaders={leadersByComp[selectedCode] ?? null}
                      standings={visibleStandings}
                      loading={loadingLeadersCode === selectedCode && !leadersByComp[selectedCode]}
                      error={leadersErrorByComp[selectedCode] ?? null}
                      onRetry={() => ensureLeadersLoaded(selectedCode, true)}
                    />
                  ) : isSelectedCompLoading && visibleStandings.length === 0 ? (
                    <StandingsSkeleton rows={10} />
                  ) : (
                    <StandingsTable
                      key={selectedCode}
                      standings={visibleStandings}
                      matches={baseMatches}
                      standingsIncludeLiveMatches={providerIncludesLiveStandings(health?.provider)}
                      competitionName={selectedCompetition?.name ?? selectedCode}
                      onSelectLiveMatch={handleOpenMatchCenter}
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </main>

        <AppFooter apiVersion={health?.version ?? null} />
      </div>
    </div>
  );
}

export default DashboardPage;
