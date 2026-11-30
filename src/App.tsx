import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LeagueSidebar } from './components/LeagueSidebar';
import { LiveNowStrip } from './components/LiveNowStrip';
import { LiveTickerBar } from './components/LiveTickerBar';
import { MatchCard } from './components/MatchCard';
import { StandingsTable } from './components/StandingsTable';
import { useLiveStream } from './hooks/useLiveStream';
import { API_BASE_URL, footballApi } from './services/api';
import type { Competition, HealthStatus, Match, MatchStatus, Standing } from './types/football';
import './App.css';

type StatusFilter = 'ALL' | 'LIVE' | 'UPCOMING' | 'FINISHED';
type MobileTab = 'matches' | 'standings';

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

export function App() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [selectedCode, setSelectedCode] = useState<string>('PL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [mobileTab, setMobileTab] = useState<MobileTab>('matches');
  const [matchesByComp, setMatchesByComp] = useState<Record<string, Match[]>>({});
  const [standingsByComp, setStandingsByComp] = useState<Record<string, Standing[]>>({});
  const [flashingIds, setFlashingIds] = useState<Record<number, boolean>>({});
  const [focusedMatchId, setFocusedMatchId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const flashTimersRef = useRef<Map<number, number>>(new Map());
  const focusTimerRef = useRef<number | null>(null);
  const pendingScrollIdRef = useRef<number | null>(null);

  useEffect(() => {
    const flashTimers = flashTimersRef.current;
    return () => {
      flashTimers.forEach((timerId) => window.clearTimeout(timerId));
      flashTimers.clear();
      if (focusTimerRef.current != null) {
        window.clearTimeout(focusTimerRef.current);
      }
    };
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
      let scoreChanged = false;
      setMatchesByComp((prev) => {
        const list = prev[updated.competitionCode] ?? [];
        const previousMatch = list.find((m) => m.id === updated.id);
        if (
          previousMatch &&
          (previousMatch.homeScore !== updated.homeScore ||
            previousMatch.awayScore !== updated.awayScore)
        ) {
          scoreChanged = true;
        }
        const nextList = previousMatch
          ? list.map((m) => (m.id === updated.id ? updated : m))
          : [...list, updated];
        return { ...prev, [updated.competitionCode]: nextList };
      });
      if (scoreChanged) {
        flashMatch(updated.id);
      }
    },
    [flashMatch]
  );

  const handleStandingsUpdate = useCallback((compCode: string, table: Standing[]) => {
    setStandingsByComp((prev) => ({ ...prev, [compCode]: table }));
  }, []);

  const { streamState, lastEventAt } = useLiveStream({
    onMatchUpdate: handleMatchUpdate,
    onStandingsUpdate: handleStandingsUpdate,
  });

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      setLoading(true);
      setError(null);
      try {
        const [healthData, comps] = await Promise.all([
          footballApi.getHealth(),
          footballApi.getCompetitions(),
        ]);
        if (!active) return;
        setHealth(healthData);
        setCompetitions(comps);

        const matchesEntries = await Promise.all(
          comps.map(
            async (c) => [c.code, await footballApi.getMatchesByCompetition(c.code)] as const
          )
        );
        const standingsEntries = await Promise.all(
          comps.map(async (c) => [c.code, await footballApi.getStandings(c.code)] as const)
        );

        if (!active) return;
        const matchesMap = Object.fromEntries(matchesEntries);
        setMatchesByComp(matchesMap);
        setStandingsByComp(Object.fromEntries(standingsEntries));

        const hasAnyLive = Object.values(matchesMap)
          .flat()
          .some((m) => isLiveStatus(m.status));

        const defaultCode = hasAnyLive
          ? 'LIVE'
          : comps.some((c) => c.code === 'PL')
          ? 'PL'
          : comps[0]?.code ?? 'LIVE';
        setSelectedCode(defaultCode);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? `No se pudo conectar con el backend (${err.message}). Verifica que la API esté disponible en ${API_BASE_URL}.`
            : 'Error cargando datos.'
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadInitial();
    return () => {
      active = false;
    };
  }, []);

  const handleSelectCompetition = useCallback((code: string) => {
    setSelectedCode(code);
    setStatusFilter('ALL');
    setMobileTab('matches');
  }, []);

  const handleSelectLiveMatch = useCallback((match: Match) => {
    setSelectedCode(match.competitionCode);
    setStatusFilter('ALL');
    setMobileTab('matches');
    pendingScrollIdRef.current = match.id;
    setFocusedMatchId(match.id);
    if (focusTimerRef.current != null) {
      window.clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = window.setTimeout(() => {
      setFocusedMatchId(null);
      focusTimerRef.current = null;
    }, 2200);
  }, []);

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

  const filterOptions: { key: StatusFilter; label: string; count: number }[] = [
    { key: 'ALL', label: 'Todos', count: filterCounts.ALL },
    { key: 'LIVE', label: 'En vivo', count: filterCounts.LIVE },
    { key: 'UPCOMING', label: 'Próximos', count: filterCounts.UPCOMING },
    { key: 'FINISHED', label: 'Finalizados', count: filterCounts.FINISHED },
  ];

  return (
    <div className="app-shell">
      <LeagueSidebar
        competitions={competitions}
        selectedCode={selectedCode}
        liveCountByComp={liveCountByComp}
        totalLiveCount={totalLiveCount}
        streamState={streamState}
        onSelect={handleSelectCompetition}
      />

      <div className="main-area">
        <LiveTickerBar streamState={streamState} lastEventAt={lastEventAt} health={health} />

        <main className="content">
          {error && (
            <div className="error-banner" role="alert">
              {error}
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

              {selectedCode !== 'LIVE' && !loading && (
                <div className="mobile-view-tabs" role="tablist" aria-label="Vista de competición">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mobileTab === 'matches'}
                    className={`view-tab-btn ${mobileTab === 'matches' ? 'active' : ''}`}
                    onClick={() => setMobileTab('matches')}
                  >
                    Partidos
                    <span className="tab-count">{baseMatches.length}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mobileTab === 'standings'}
                    className={`view-tab-btn ${mobileTab === 'standings' ? 'active' : ''}`}
                    onClick={() => setMobileTab('standings')}
                  >
                    Posiciones
                  </button>
                </div>
              )}
            </div>

            {selectedCode !== 'LIVE' && !loading && baseMatches.length > 0 && (
              <div
                className={`status-filter-bar ${
                  mobileTab === 'standings' ? 'hide-on-mobile-standings' : ''
                }`}
                role="group"
                aria-label="Filtrar partidos por estado"
              >
                {filterOptions.map((opt) => {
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
                })}
              </div>
            )}
          </div>

          {loading ? (
            <div className="loading-state">Cargando competiciones y marcadores desde PostgreSQL...</div>
          ) : (
            <div
              className={`dashboard-grid ${selectedCode === 'LIVE' ? 'single-col' : ''} ${
                mobileTab === 'standings' ? 'mobile-show-standings' : 'mobile-show-matches'
              }`}
            >
              <section className="matches-section">
                <div className="matches-grid">
                  {visibleMatches.length === 0 ? (
                    <p className="empty-state">
                      {selectedCode === 'LIVE'
                        ? 'No hay partidos en vivo en este momento. Explora una liga para ver próximos encuentros o resultados.'
                        : 'No hay partidos para mostrar con este filtro.'}
                    </p>
                  ) : (
                    visibleMatches.map((match) => (
                      <MatchCard
                        key={match.id}
                        match={match}
                        isFlashing={Boolean(flashingIds[match.id])}
                        isFocused={focusedMatchId === match.id}
                      />
                    ))
                  )}
                </div>
              </section>

              {selectedCode !== 'LIVE' && (
                <div className="standings-section">
                  <StandingsTable
                    standings={visibleStandings}
                    competitionName={selectedCompetition?.name ?? selectedCode}
                  />
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
