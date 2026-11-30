import { useEffect, useRef, useState } from 'react';
import type { StreamState } from '../hooks/useLiveStream';
import type { Competition } from '../types/football';

interface LeagueSidebarProps {
  competitions: Competition[];
  selectedCode: string;
  liveCountByComp: Record<string, number>;
  totalLiveCount: number;
  streamState: StreamState;
  apiVersion?: string | null;
  onSelect: (code: string) => void;
}

export function LeagueSidebar({
  competitions,
  selectedCode,
  liveCountByComp,
  totalLiveCount,
  streamState,
  apiVersion,
  onSelect,
}: LeagueSidebarProps) {
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const activeBtn = itemRefs.current[selectedCode];
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      activeBtn.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [selectedCode]);

  const mobileConnLabel =
    streamState === 'connected'
      ? 'En vivo'
      : streamState === 'connecting'
      ? 'Conectando'
      : streamState === 'fallback'
      ? 'Respaldo'
      : 'Reconectando';

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-identity">
          <span className="brand-dot" />
          <div>
            <h1>Pichanguinha FC</h1>
            <p className="brand-subtitle">Live Match Center</p>
          </div>
        </div>

        <span
          className={`conn-badge mobile-conn-badge ${streamState}`}
          aria-label={`Estado de conexión: ${mobileConnLabel}`}
        >
          <span className="conn-dot" />
          {mobileConnLabel}
        </span>
      </div>

      <nav className="league-list" aria-label="Ligas disponibles">
        <button
          ref={(el) => {
            itemRefs.current.LIVE = el;
          }}
          type="button"
          className={`league-item ${selectedCode === 'LIVE' ? 'active' : ''}`}
          aria-current={selectedCode === 'LIVE' ? 'page' : undefined}
          onClick={() => onSelect('LIVE')}
        >
          <span className="league-icon live-icon" aria-hidden="true">
            ●
          </span>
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
              ref={(el) => {
                itemRefs.current[comp.code] = el;
              }}
              type="button"
              className={`league-item ${selectedCode === comp.code ? 'active' : ''}`}
              aria-current={selectedCode === comp.code ? 'page' : undefined}
              onClick={() => onSelect(comp.code)}
            >
              <LeagueEmblem key={comp.emblemUrl ?? 'none'} comp={comp} />
              <span className="league-meta">
                <strong>{comp.name}</strong>
                <small>{comp.areaName}</small>
              </span>
              {liveCount > 0 && <span className="live-pill">{liveCount}</span>}
            </button>
          );
        })}
      </nav>

      <footer
        className="sidebar-version"
        title={apiVersion ? `Web v${__APP_VERSION__} · API v${apiVersion}` : `Web v${__APP_VERSION__}`}
      >
        <span>v{__APP_VERSION__}</span>
        {apiVersion && <span className="sidebar-version-api">API v{apiVersion}</span>}
      </footer>
    </aside>
  );
}

function LeagueEmblem({ comp }: { comp: Competition }) {
  const [failed, setFailed] = useState(false);

  if (comp.emblemUrl && !failed) {
    return (
      <img
        src={comp.emblemUrl}
        alt=""
        className="league-crest"
        loading="lazy"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <span className="league-icon" aria-hidden="true">
      {comp.code}
    </span>
  );
}
