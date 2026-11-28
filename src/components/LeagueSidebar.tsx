import type { Competition } from '../types/football';

interface LeagueSidebarProps {
  competitions: Competition[];
  selectedCode: string;
  liveCountByComp: Record<string, number>;
  totalLiveCount: number;
  onSelect: (code: string) => void;
}

export function LeagueSidebar({
  competitions,
  selectedCode,
  liveCountByComp,
  totalLiveCount,
  onSelect,
}: LeagueSidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="brand-dot" />
        <div>
          <h1>Pichanguinha FC</h1>
          <p>Live Match Center</p>
        </div>
      </div>

      <nav className="league-list" aria-label="Ligas disponibles">
        <button
          type="button"
          className={`league-item ${selectedCode === 'LIVE' ? 'active' : ''}`}
          onClick={() => onSelect('LIVE')}
        >
          <span className="league-icon live-icon">●</span>
          <span className="league-meta">
            <strong>En Vivo</strong>
            <small>Todas las ligas</small>
          </span>
          {totalLiveCount > 0 && <span className="live-pill">{totalLiveCount}</span>}
        </button>

        <div className="sidebar-section-title">Competiciones</div>

        {competitions.map((comp) => {
          const liveCount = liveCountByComp[comp.code] ?? 0;
          return (
            <button
              key={comp.code}
              type="button"
              className={`league-item ${selectedCode === comp.code ? 'active' : ''}`}
              onClick={() => onSelect(comp.code)}
            >
              {comp.emblemUrl ? (
                <img src={comp.emblemUrl} alt="" className="league-crest" />
              ) : (
                <span className="league-icon">{comp.code}</span>
              )}
              <span className="league-meta">
                <strong>{comp.name}</strong>
                <small>{comp.areaName}</small>
              </span>
              {liveCount > 0 && <span className="live-pill">{liveCount}</span>}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
