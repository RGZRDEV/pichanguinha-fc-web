import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { usePreferences } from '../context/PreferencesContext';
import type { Match, Team } from '../types/football';
import { getMatchStatusBadge } from '../utils/matchSchedule';
import { OptimizedImage } from './OptimizedImage';

interface MatchCardProps {
  match: Match;
  nowMs?: number;
  isFlashing: boolean;
  isFocused?: boolean;
  eagerCrests?: boolean;
  onOpenDetail?: (match: Match) => void;
}

export function MatchCard({
  match,
  nowMs,
  isFlashing,
  isFocused = false,
  eagerCrests = false,
  onOpenDetail,
}: MatchCardProps) {
  const { timeFormat } = usePreferences();
  const [showStats, setShowStats] = useState(false);

  const isLive = match.status === 'IN_PLAY' || match.status === 'PAUSED';
  const isFinished = match.status === 'FINISHED';
  const hasScore = match.homeScore != null && match.awayScore != null;
  const hasHalfTime =
    hasScore && match.halfTimeHomeScore != null && match.halfTimeAwayScore != null;

  const homeWon = isFinished && hasScore && (match.homeScore ?? 0) > (match.awayScore ?? 0);
  const awayWon = isFinished && hasScore && (match.awayScore ?? 0) > (match.homeScore ?? 0);

  const homeStats = match.statistics.find((s) => s.teamId === match.homeTeam.id);
  const awayStats = match.statistics.find((s) => s.teamId === match.awayTeam.id);
  const hasStats = Boolean(homeStats && awayStats);

  const badge = getMatchStatusBadge(match, nowMs, timeFormat);

  return (
    <article
      id={`match-${match.id}`}
      className={`match-card ${isLive ? 'is-live' : ''} ${isFlashing ? 'goal-flash' : ''} ${
        isFocused ? 'is-focused' : ''
      }`}
    >
      <div className="match-header">
        <span className="match-league">
          {match.competitionName}
          {match.matchday ? ` · J${match.matchday}` : ''}
        </span>
        <span className={`status-badge ${badge.tone}`} title={badge.tooltip}>
          {badge.showPulseDot && (
            <span className={`pulse-dot ${badge.tone === 'imminent' ? 'imminent-dot' : ''}`} />
          )}
          {badge.label}
        </span>
      </div>

      <div className={`match-scoreboard ${hasScore ? 'has-score' : 'no-score'}`}>
        <div
          className={`team-row home ${homeWon ? 'is-winner' : ''} ${
            awayWon ? 'is-loser' : ''
          }`}
        >
          <TeamCrest
            key={match.homeTeam.crestUrl ?? 'home-none'}
            team={match.homeTeam}
            fallback="HOM"
            eager={eagerCrests}
          />
          <span className="team-name" title={match.homeTeam.name}>
            {match.homeTeam.shortName || match.homeTeam.name}
          </span>
        </div>

        <span
          className={`score-digit home-score ${homeWon ? 'is-winner' : ''} ${
            awayWon ? 'is-loser' : ''
          }`}
        >
          {hasScore ? match.homeScore : '–'}
        </span>

        <span className="score-divider" aria-hidden="true">
          {hasScore ? '-' : 'VS'}
        </span>

        <span
          className={`score-digit away-score ${awayWon ? 'is-winner' : ''} ${
            homeWon ? 'is-loser' : ''
          }`}
        >
          {hasScore ? match.awayScore : '–'}
        </span>

        <div
          className={`team-row away ${awayWon ? 'is-winner' : ''} ${
            homeWon ? 'is-loser' : ''
          }`}
        >
          <TeamCrest
            key={match.awayTeam.crestUrl ?? 'away-none'}
            team={match.awayTeam}
            fallback="AWY"
            eager={eagerCrests}
          />
          <span className="team-name" title={match.awayTeam.name}>
            {match.awayTeam.shortName || match.awayTeam.name}
          </span>
        </div>

        {hasHalfTime && (
          <span className="ht-score">
            MT {match.halfTimeHomeScore}-{match.halfTimeAwayScore}
          </span>
        )}
      </div>

      {(hasStats || onOpenDetail) && (
        <div className="match-footer">
          <div className="match-footer-actions">
            {hasStats && (
              <button
                type="button"
                className="stats-toggle ui-inline-btn"
                aria-expanded={showStats}
                onClick={() => setShowStats((prev) => !prev)}
              >
                <span>{showStats ? 'Ocultar resumen' : 'Resumen rápido'}</span>
                {showStats ? (
                  <ChevronUp size={13} strokeWidth={2.2} aria-hidden="true" />
                ) : (
                  <ChevronDown size={13} strokeWidth={2.2} aria-hidden="true" />
                )}
              </button>
            )}
            {onOpenDetail && (
              <button
                type="button"
                className="match-center-btn ui-inline-btn"
                onClick={() => onOpenDetail(match)}
              >
                <span>{hasStats ? 'Centro del partido' : 'Previa y detalle'}</span>
                <ArrowRight size={13} strokeWidth={2.2} aria-hidden="true" />
              </button>
            )}
          </div>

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
              {(homeStats.fouls != null || awayStats.fouls != null) && (
                <StatRow
                  label="Faltas"
                  left={String(homeStats.fouls ?? 0)}
                  right={String(awayStats.fouls ?? 0)}
                  leftPct={calcPct(homeStats.fouls, awayStats.fouls)}
                />
              )}
              <StatRow
                label="Tarjetas amarillas"
                left={String(homeStats.yellowCards ?? 0)}
                right={String(awayStats.yellowCards ?? 0)}
                leftPct={calcPct(homeStats.yellowCards, awayStats.yellowCards)}
              />
              {(homeStats.redCards != null || awayStats.redCards != null) && (
                <StatRow
                  label="Tarjetas rojas"
                  left={String(homeStats.redCards ?? 0)}
                  right={String(awayStats.redCards ?? 0)}
                  leftPct={calcPct(homeStats.redCards, awayStats.redCards)}
                />
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}

function TeamCrest({
  team,
  fallback,
  eager,
}: {
  team: Team;
  fallback: string;
  eager: boolean;
}) {
  return (
    <OptimizedImage
      src={team.crestUrl}
      alt={team.name}
      size={28}
      imgClassName="team-crest"
      fallbackClassName="team-fallback"
      fallbackText={(team.tla ?? team.shortName.slice(0, 3) ?? fallback).toUpperCase()}
      eager={eager}
    />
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
