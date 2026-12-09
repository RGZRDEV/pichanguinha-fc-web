import { ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { StreamState } from '../hooks/useLiveStream';
import { ROUTES } from '../routes/paths';
import type { Competition } from '../types/football';
import { SidebarLeaguesSkeleton } from './DashboardSkeleton';
import { OptimizedImage } from './OptimizedImage';

interface LeagueSidebarProps {
  competitions: Competition[];
  selectedCode: string;
  liveCountByComp: Record<string, number>;
  totalLiveCount: number;
  streamState: StreamState;
  collapsed?: boolean;
  loading?: boolean;
  onSelect: (code: string) => void;
  onToggleCollapse?: () => void;
}

export function LeagueSidebar({
  competitions,
  selectedCode,
  liveCountByComp,
  totalLiveCount,
  streamState,
  collapsed = false,
  loading = false,
  onSelect,
  onToggleCollapse,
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
    <aside className={`sidebar ${collapsed ? 'is-collapsed' : ''}`}>
      <div className="sidebar-brand">
        <Link
          to={ROUTES.HOME}
          className="brand-identity brand-link"
          title="Pichanguinha FC — Live Match Center"
        >
          <span className="brand-dot" />
          <div className="sidebar-brand-text">
            <h1>Pichanguinha FC</h1>
            <p className="brand-subtitle">Live Match Center</p>
          </div>
        </Link>

        {onToggleCollapse && (
          <button
            type="button"
            className="sidebar-collapse-btn"
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expandir menú de ligas' : 'Contraer menú de ligas'}
            title={collapsed ? 'Expandir menú de ligas' : 'Contraer menú de ligas'}
            onClick={onToggleCollapse}
          >
            {collapsed ? (
              <ChevronsRight size={15} strokeWidth={2.2} aria-hidden="true" />
            ) : (
              <ChevronsLeft size={15} strokeWidth={2.2} aria-hidden="true" />
            )}
          </button>
        )}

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
          title={totalLiveCount > 0 ? `En Vivo (${totalLiveCount})` : 'En Vivo — Todas las ligas'}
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

        {loading && competitions.length === 0 ? (
          <SidebarLeaguesSkeleton count={6} />
        ) : (
          competitions.map((comp, idx) => {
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
                title={liveCount > 0 ? `${comp.name} (${liveCount} en vivo)` : comp.name}
                onClick={() => onSelect(comp.code)}
              >
                <OptimizedImage
                  key={comp.emblemUrl ?? 'none'}
                  src={comp.emblemUrl}
                  alt=""
                  size={26}
                  imgClassName="league-crest"
                  fallbackClassName="league-icon"
                  fallbackText={comp.code}
                  eager={idx < 3}
                />
                <span className="league-meta">
                  <strong>{comp.name}</strong>
                  <small>{comp.areaName}</small>
                </span>
                {liveCount > 0 && <span className="live-pill">{liveCount}</span>}
              </button>
            );
          })
        )}
      </nav>
    </aside>
  );
}
