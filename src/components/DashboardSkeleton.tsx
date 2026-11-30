export function MatchesSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="matches-grid" role="status" aria-label="Cargando partidos">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="match-card match-skeleton" aria-hidden="true">
          <div className="match-header">
            <span className="sk-bar sk-w-35 skeleton-shimmer" />
            <span className="sk-pill skeleton-shimmer" />
          </div>

          <div className="match-skeleton-body">
            <div className="match-skeleton-row">
              <span className="sk-circle sk-26 skeleton-shimmer" />
              <span className="sk-bar sk-w-55 skeleton-shimmer" />
              <span className="sk-score skeleton-shimmer" />
            </div>
            <div className="match-skeleton-row">
              <span className="sk-circle sk-26 skeleton-shimmer" />
              <span className="sk-bar sk-w-45 skeleton-shimmer" />
              <span className="sk-score skeleton-shimmer" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function StandingsSkeleton({ rows = 10 }: { rows?: number }) {
  return (
    <section
      className="standings-card standings-skeleton"
      role="status"
      aria-label="Cargando tabla de posiciones"
    >
      <div className="standings-header" aria-hidden="true">
        <span className="sk-bar sk-title skeleton-shimmer" />
        <span className="sk-bar sk-w-25 skeleton-shimmer" />
      </div>

      <div className="standings-skeleton-legend" aria-hidden="true">
        <span className="sk-pill sk-legend-pill skeleton-shimmer" />
        <span className="sk-pill sk-legend-pill skeleton-shimmer" />
        <span className="sk-pill sk-legend-pill skeleton-shimmer" />
      </div>

      <div className="standings-skeleton-rows" aria-hidden="true">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="standings-skeleton-row">
            <span className="sk-pos skeleton-shimmer" />
            <span className="sk-circle sk-20 skeleton-shimmer" />
            <span className={`sk-bar ${idx % 2 === 0 ? 'sk-w-50' : 'sk-w-38'} skeleton-shimmer`} />
            <span className="sk-num skeleton-shimmer" />
            <span className="sk-num skeleton-shimmer" />
            <span className="sk-num sk-pts skeleton-shimmer" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function SidebarLeaguesSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="sidebar-skeleton-list" role="status" aria-label="Cargando ligas">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="sidebar-skeleton-item" aria-hidden="true">
          <span className="sk-circle sk-26 skeleton-shimmer" />
          <div className="sidebar-skeleton-lines">
            <span className={`sk-bar ${idx % 2 === 0 ? 'sk-w-70' : 'sk-w-55'} skeleton-shimmer`} />
            <span className="sk-bar sk-sub sk-w-35 skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}
