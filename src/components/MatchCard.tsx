import { useState } from 'react';
import type { Match } from '../types/football';

interface MatchCardProps {
  match: Match;
  isFlashing: boolean;
}

export function MatchCard({ match, isFlashing }: MatchCardProps) {
  const [showStats, setShowStats] = useState(false);

  const isLive = match.status === 'IN_PLAY' || match.status === 'PAUSED';
  const homeStats = match.statistics.find((s) => s.teamId === match.homeTeam.id);
  const awayStats = match.statistics.find((s) => s.teamId === match.awayTeam.id);
  const hasStats = Boolean(homeStats && awayStats);

  const formatKickoff = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('es-CL', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const statusLabel = () => {
    if (match.status === 'IN_PLAY') {
      return match.minute != null ? `${match.minute}'` : 'EN VIVO';
    }
    if (match.status === 'PAUSED') return 'DESCANSO';
    if (match.status === 'FINISHED') return 'FINAL';
    return formatKickoff(match.utcDate);
  };

  return (
    <article className={`match-card ${isLive ? 'is-live' : ''} ${isFlashing ? 'goal-flash' : ''}`}>
      <div className="match-header">
        <span className="match-league">
          {match.competitionName}
          {match.matchday ? ` · J${match.matchday}` : ''}
        </span>
        <span className={`status-badge ${isLive ? 'live' : match.status.toLowerCase()}`}>
          {isLive && <span className="pulse-dot" />}
          {statusLabel()}
        </span>
      </div>

      <div className="match-scoreboard">
        <div className="team-col home">
          <span className="team-name">{match.homeTeam.shortName}</span>
          {match.homeTeam.crestUrl ? (
            <img src={match.homeTeam.crestUrl} alt={match.homeTeam.name} className="team-crest" />
          ) : (
            <span className="team-fallback">{match.homeTeam.tla ?? 'HOM'}</span>
          )}
        </div>

        <div className="score-col">
          {match.homeScore != null && match.awayScore != null ? (
            <>
              <span className="score-digits">
                {match.homeScore} <span className="score-sep">-</span> {match.awayScore}
              </span>
              {match.halfTimeHomeScore != null && match.halfTimeAwayScore != null && (
                <span className="ht-score">
                  MT {match.halfTimeHomeScore}-{match.halfTimeAwayScore}
                </span>
              )}
            </>
          ) : (
            <span className="score-vs">VS</span>
          )}
        </div>

        <div className="team-col away">
          {match.awayTeam.crestUrl ? (
            <img src={match.awayTeam.crestUrl} alt={match.awayTeam.name} className="team-crest" />
          ) : (
            <span className="team-fallback">{match.awayTeam.tla ?? 'AWY'}</span>
          )}
          <span className="team-name">{match.awayTeam.shortName}</span>
        </div>
      </div>

      {hasStats && (
        <div className="match-footer">
          <button
            type="button"
            className="stats-toggle"
            onClick={() => setShowStats((prev) => !prev)}
          >
            {showStats ? 'Ocultar estadísticas ▲' : 'Ver estadísticas en vivo ▼'}
          </button>

          {showStats && homeStats && awayStats && (
            <div className="stats-panel">
              <StatRow
                label="Posesión"
                left={`${homeStats.possessionPct ?? 50}%`}
                right={`${awayStats.possessionPct ?? 50}%`}
                leftPct={homeStats.possessionPct ?? 50}
              />
              <StatRow
                label="Remates"
                left={String(homeStats.shotsTotal ?? 0)}
                right={String(awayStats.shotsTotal ?? 0)}
                leftPct={calcPct(homeStats.shotsTotal, awayStats.shotsTotal)}
              />
              <StatRow
                label="Al arco"
                left={String(homeStats.shotsOnTarget ?? 0)}
                right={String(awayStats.shotsOnTarget ?? 0)}
                leftPct={calcPct(homeStats.shotsOnTarget, awayStats.shotsOnTarget)}
              />
              <StatRow
                label="Córners"
                left={String(homeStats.corners ?? 0)}
                right={String(awayStats.corners ?? 0)}
                leftPct={calcPct(homeStats.corners, awayStats.corners)}
              />
              <StatRow
                label="Tarjetas amarillas"
                left={String(homeStats.yellowCards ?? 0)}
                right={String(awayStats.yellowCards ?? 0)}
                leftPct={calcPct(homeStats.yellowCards, awayStats.yellowCards)}
              />
            </div>
          )}
        </div>
      )}
    </article>
  );
}

function calcPct(a: number | null, b: number | null): number {
  const left = a ?? 0;
  const right = b ?? 0;
  const total = left + right;
  return total === 0 ? 50 : Math.round((left / total) * 100);
}

function StatRow({
  label,
  left,
  right,
  leftPct,
}: {
  label: string;
  left: string;
  right: string;
  leftPct: number;
}) {
  return (
    <div className="stat-row">
      <div className="stat-labels">
        <span className="stat-val">{left}</span>
        <span className="stat-name">{label}</span>
        <span className="stat-val">{right}</span>
      </div>
      <div className="stat-bar">
        <div className="stat-bar-home" style={{ width: `${leftPct}%` }} />
      </div>
    </div>
  );
}
