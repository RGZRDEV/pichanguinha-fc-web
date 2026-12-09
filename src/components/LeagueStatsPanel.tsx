import { CircleDot, Target } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CompetitionLeaders, PlayerLeader, Standing } from '../types/football';
import { OptimizedImage } from './OptimizedImage';

interface LeagueStatsPanelProps {
  competitionName: string;
  leaders: CompetitionLeaders | null;
  standings: Standing[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

type LeaderTab = 'scorers' | 'assists';

export function LeagueStatsPanel({
  competitionName,
  leaders,
  standings,
  loading,
  error,
  onRetry,
}: LeagueStatsPanelProps) {
  const [tab, setTab] = useState<LeaderTab>('scorers');

  const leagueSummary = useMemo(() => {
    const played = standings.filter((s) => s.playedGames > 0);
    if (played.length === 0) return null;

    const bestAttack = [...played].sort(
      (a, b) => b.goalsFor - a.goalsFor || a.playedGames - b.playedGames
    )[0];
    const bestDefense = [...played].sort(
      (a, b) => a.goalsAgainst / a.playedGames - b.goalsAgainst / b.playedGames || a.goalsAgainst - b.goalsAgainst
    )[0];
    const bestPpg = [...played].sort(
      (a, b) => b.points / b.playedGames - a.points / a.playedGames || b.goalDifference - a.goalDifference
    )[0];

    return { bestAttack, bestDefense, bestPpg };
  }, [standings]);

  const activeRows: PlayerLeader[] =
    tab === 'scorers' ? leaders?.topScorers ?? [] : leaders?.topAssists ?? [];

  return (
    <section className="standings-card league-stats-card" aria-label={`Estadísticas de ${competitionName}`}>
      <div className="standings-header">
        <h3>Estadísticas · {competitionName}</h3>
        <span className="standings-sub">Líderes de temporada</span>
      </div>

      {leagueSummary && (
        <div className="league-kpi-grid">
          <div className="league-kpi-card">
            <span className="kpi-label">Mejor ataque</span>
            <div className="kpi-team">
              <OptimizedImage
                key={leagueSummary.bestAttack.team.crestUrl ?? 'kpi-att'}
                src={leagueSummary.bestAttack.team.crestUrl}
                alt=""
                size={20}
                imgClassName="standing-crest"
                fallbackClassName="standing-crest-fallback"
                fallbackText={(leagueSummary.bestAttack.team.tla ?? 'ATT').toUpperCase()}
                eager
              />
              <strong>{leagueSummary.bestAttack.team.shortName}</strong>
            </div>
            <span className="kpi-value">
              {leagueSummary.bestAttack.goalsFor} GF{' '}
              <small>
                ({(leagueSummary.bestAttack.goalsFor / leagueSummary.bestAttack.playedGames).toFixed(2)}/PJ)
              </small>
            </span>
          </div>

          <div className="league-kpi-card">
            <span className="kpi-label">Mejor defensa</span>
            <div className="kpi-team">
              <OptimizedImage
                key={leagueSummary.bestDefense.team.crestUrl ?? 'kpi-def'}
                src={leagueSummary.bestDefense.team.crestUrl}
                alt=""
                size={20}
                imgClassName="standing-crest"
                fallbackClassName="standing-crest-fallback"
                fallbackText={(leagueSummary.bestDefense.team.tla ?? 'DEF').toUpperCase()}
                eager
              />
              <strong>{leagueSummary.bestDefense.team.shortName}</strong>
            </div>
            <span className="kpi-value">
              {leagueSummary.bestDefense.goalsAgainst} GC{' '}
              <small>
                ({(leagueSummary.bestDefense.goalsAgainst / leagueSummary.bestDefense.playedGames).toFixed(2)}/PJ)
              </small>
            </span>
          </div>

          <div className="league-kpi-card">
            <span className="kpi-label">Mejor rendimiento</span>
            <div className="kpi-team">
              <OptimizedImage
                key={leagueSummary.bestPpg.team.crestUrl ?? 'kpi-ppg'}
                src={leagueSummary.bestPpg.team.crestUrl}
                alt=""
                size={20}
                imgClassName="standing-crest"
                fallbackClassName="standing-crest-fallback"
                fallbackText={(leagueSummary.bestPpg.team.tla ?? 'PPG').toUpperCase()}
                eager
              />
              <strong>{leagueSummary.bestPpg.team.shortName}</strong>
            </div>
            <span className="kpi-value">
              {(leagueSummary.bestPpg.points / leagueSummary.bestPpg.playedGames).toFixed(2)} PPG{' '}
              <small>({leagueSummary.bestPpg.points} pts)</small>
            </span>
          </div>
        </div>
      )}

      <div className="standings-group-tabs" role="tablist" aria-label="Ranking de jugadores">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'scorers'}
          className={`group-tab-btn ui-inline-btn ${tab === 'scorers' ? 'active' : ''}`}
          onClick={() => setTab('scorers')}
        >
          <CircleDot size={14} strokeWidth={2.2} aria-hidden="true" />
          <span>Goleadores</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'assists'}
          className={`group-tab-btn ui-inline-btn ${tab === 'assists' ? 'active' : ''}`}
          onClick={() => setTab('assists')}
        >
          <Target size={14} strokeWidth={2.2} aria-hidden="true" />
          <span>Asistidores</span>
        </button>
      </div>

      {loading ? (
        <div className="standings-skeleton-rows" role="status" aria-label="Cargando líderes">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="standings-skeleton-row">
              <span className="sk-pos skeleton-shimmer" />
              <span className="sk-circle sk-20 skeleton-shimmer" />
              <span className={`sk-bar ${idx % 2 === 0 ? 'sk-w-50' : 'sk-w-38'} skeleton-shimmer`} />
              <span className="sk-num sk-pts skeleton-shimmer" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="error-banner" role="alert">
          <span className="error-banner-text">{error}</span>
          <button type="button" className="retry-btn" onClick={onRetry}>
            Reintentar
          </button>
        </div>
      ) : activeRows.length === 0 ? (
        <p className="empty-state">
          No hay ranking de {tab === 'scorers' ? 'goleadores' : 'asistidores'} disponible para esta competición todavía.
        </p>
      ) : (
        <div className="table-wrap">
          <table className="standings-table leaders-table">
            <thead>
              <tr>
                <th>#</th>
                <th className="col-team">Jugador</th>
                <th>PJ</th>
                <th className="col-wdl">{tab === 'scorers' ? 'A' : 'G'}</th>
                <th>{tab === 'scorers' ? 'GOLES' : 'ASIST.'}</th>
              </tr>
            </thead>
            <tbody>
              {activeRows.map((row, idx) => (
                <tr key={`${row.playerName}-${row.teamName}-${row.rank}`}>
                  <td className="pos-cell">
                    <span className={`pos-dot ${row.rank <= 3 ? 'zone-primary' : ''}`}>
                      {row.rank}
                    </span>
                  </td>
                  <td className="col-team">
                    <div className="leader-player-cell">
                      <OptimizedImage
                        key={row.teamCrestUrl ?? `ldr-${row.rank}`}
                        src={row.teamCrestUrl}
                        alt=""
                        size={20}
                        imgClassName="standing-crest"
                        fallbackClassName="standing-crest-fallback"
                        fallbackText={row.teamName.slice(0, 3).toUpperCase()}
                        eager={idx < 8}
                      />
                      <div className="leader-player-meta">
                        <strong>{row.playerName}</strong>
                        <small>{row.teamName}</small>
                      </div>
                    </div>
                  </td>
                  <td>{row.appearances}</td>
                  <td className="col-wdl">{tab === 'scorers' ? row.assists : row.goals}</td>
                  <td className="pts-cell">{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
