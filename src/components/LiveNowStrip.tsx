import { ArrowRight } from 'lucide-react';
import type { Match } from '../types/football';

interface LiveNowStripProps {
  liveMatches: Match[];
  onSelectMatch: (match: Match) => void;
  onViewAllLive: () => void;
}

export function LiveNowStrip({
  liveMatches,
  onSelectMatch,
  onViewAllLive,
}: LiveNowStripProps) {
  if (liveMatches.length === 0) return null;

  return (
    <section className="live-strip" aria-label="Partidos en vivo ahora">
      <div className="live-strip-header">
        <span className="live-strip-title">
          <span className="pulse-dot" />
          En vivo ahora ({liveMatches.length})
        </span>
        <button type="button" className="live-strip-all-btn ui-inline-btn" onClick={onViewAllLive}>
          <span>Ver todos</span>
          <ArrowRight size={13} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>

      <div className="live-strip-rail">
        {liveMatches.map((match) => {
          const timeLabel =
            match.status === 'PAUSED'
              ? 'MT'
              : match.minute != null
              ? `${match.minute}'`
              : 'VIVO';

          return (
            <button
              key={match.id}
              type="button"
              className="live-mini-card"
              onClick={() => onSelectMatch(match)}
              title={`${match.homeTeam.name} vs ${match.awayTeam.name}`}
            >
              <div className="live-mini-top">
                <span className="live-mini-comp">{match.competitionCode}</span>
                <span className="live-mini-time">{timeLabel}</span>
              </div>
              <div className="live-mini-row">
                <span className="live-mini-team">{match.homeTeam.shortName || match.homeTeam.name}</span>
                <span className="live-mini-score">{match.homeScore ?? 0}</span>
              </div>
              <div className="live-mini-row">
                <span className="live-mini-team">{match.awayTeam.shortName || match.awayTeam.name}</span>
                <span className="live-mini-score">{match.awayScore ?? 0}</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
