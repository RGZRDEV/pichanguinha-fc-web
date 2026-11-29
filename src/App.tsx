import { useCallback, useEffect, useMemo, useState } from 'react';
import { LeagueSidebar } from './components/LeagueSidebar';
import { LiveTickerBar } from './components/LiveTickerBar';
import { MatchCard } from './components/MatchCard';
import { StandingsTable } from './components/StandingsTable';
import { useLiveStream } from './hooks/useLiveStream';
import { API_BASE_URL, footballApi } from './services/api';
import type { Competition, HealthStatus, Match, Standing } from './types/football';
import './App.css';

export function App() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [selectedCode, setSelectedCode] = useState<string>('PL');
  const [matchesByComp, setMatchesByComp] = useState<Record<string, Match[]>>({});
  const [standingsByComp, setStandingsByComp] = useState<Record<string, Standing[]>>({});
  const [flashingIds, setFlashingIds] = useState<Record<number, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const flashMatch = useCallback((matchId: number) => {
    setFlashingIds((prev) => ({ ...prev, [matchId]: true }));
    window.setTimeout(() => {
      setFlashingIds((prev) => {
        const next = { ...prev };
        delete next[matchId];
        return next;
      });
    }, 2400);
  }, []);

  const handleMatchUpdate = useCallback(
    (updated: Match) => {
      setMatchesByComp((prev) => {
        const list = prev[updated.competitionCode] ?? [];
        const exists = list.some((m) => m.id === updated.id);
        const nextList = exists
          ? list.map((m) => (m.id === updated.id ? updated : m))
          : [...list, updated];
        return { ...prev, [updated.competitionCode]: nextList };
      });
      flashMatch(updated.id);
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

        const defaultCode = comps.some((c) => c.code === 'PL')
          ? 'PL'
          : comps[0]?.code ?? 'LIVE';
        setSelectedCode(defaultCode);

        const matchesEntries = await Promise.all(
          comps.map(async (c) => [c.code, await footballApi.getMatchesByCompetition(c.code)] as const)
        );
        const standingsEntries = await Promise.all(
          comps.map(async (c) => [c.code, await footballApi.getStandings(c.code)] as const)
        );

        if (!active) return;
        setMatchesByComp(Object.fromEntries(matchesEntries));
        setStandingsByComp(Object.fromEntries(standingsEntries));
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

  const liveCountByComp = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const [code, list] of Object.entries(matchesByComp)) {
      counts[code] = list.filter((m) => m.status === 'IN_PLAY' || m.status === 'PAUSED').length;
    }
    return counts;
  }, [matchesByComp]);

  const totalLiveCount = useMemo(
    () => Object.values(liveCountByComp).reduce((acc, n) => acc + n, 0),
    [liveCountByComp]
  );

  const visibleMatches = useMemo(() => {
    if (selectedCode === 'LIVE') {
      return Object.values(matchesByComp)
        .flat()
        .filter((m) => m.status === 'IN_PLAY' || m.status === 'PAUSED');
    }
    return matchesByComp[selectedCode] ?? [];
  }, [matchesByComp, selectedCode]);

  const selectedCompetition = competitions.find((c) => c.code === selectedCode);
  const visibleStandings = selectedCode !== 'LIVE' ? standingsByComp[selectedCode] ?? [] : [];

  return (
    <div className="app-shell">
      <LeagueSidebar
        competitions={competitions}
        selectedCode={selectedCode}
        liveCountByComp={liveCountByComp}
        totalLiveCount={totalLiveCount}
        onSelect={setSelectedCode}
      />

      <div className="main-area">
        <LiveTickerBar streamState={streamState} lastEventAt={lastEventAt} health={health} />

        <main className="content">
          {error && <div className="error-banner">{error}</div>}

          <div className="content-header">
            <div>
              <h2>
                {selectedCode === 'LIVE'
                  ? 'Partidos En Vivo'
                  : selectedCompetition?.name ?? selectedCode}
              </h2>
              <p>
                {selectedCode === 'LIVE'
                  ? `${visibleMatches.length} partidos jugándose ahora mismo`
                  : `${selectedCompetition?.areaName ?? ''} · Jornada ${
                      selectedCompetition?.currentMatchday ?? '-'
                    }`}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="loading-state">Cargando competiciones y marcadores desde PostgreSQL...</div>
          ) : (
            <div className={`dashboard-grid ${selectedCode === 'LIVE' ? 'single-col' : ''}`}>
              <section className="matches-section">
                <div className="matches-grid">
                  {visibleMatches.length === 0 ? (
                    <p className="empty-state">No hay partidos para mostrar en esta categoría.</p>
                  ) : (
                    visibleMatches.map((match) => (
                      <MatchCard
                        key={match.id}
                        match={match}
                        isFlashing={Boolean(flashingIds[match.id])}
                      />
                    ))
                  )}
                </div>
              </section>

              {selectedCode !== 'LIVE' && (
                <StandingsTable
                  standings={visibleStandings}
                  competitionName={selectedCompetition?.name ?? selectedCode}
                />
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
