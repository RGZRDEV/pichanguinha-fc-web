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
  apiVersion?: string | null;
  loading?: boolean;
  onSelect: (code: string) => void;
}

export function LeagueSidebar({
  competitions,
  selectedCode,
  liveCountByComp,
  totalLiveCount,
  streamState,
  apiVersion,
  loading = false,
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
        <Link to={ROUTES.HOME} className="brand-identity brand-link">
          <span className="brand-dot" />
          <div>
            <h1>Pichanguinha FC</h1>
            <p className="brand-subtitle">Live Match Center</p>
          </div>
        </Link>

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

        {loading && competitions.length === 0 ? (
          <SidebarLeaguesSkeleton count={6} />
        ) : (
          competitions.map((comp) => {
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
                <OptimizedImage
                  key={comp.emblemUrl ?? 'none'}
                  src={comp.emblemUrl}
                  alt=""
                  size={26}
                  imgClassName="league-crest"
                  fallbackClassName="league-icon"
                  fallbackText={comp.code}
                  eager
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

      <Link
        to={ROUTES.CHANGELOG}
        className="sidebar-version sidebar-version-link"
        title={
          apiVersion
            ? `Web v${__APP_VERSION__} · API v${apiVersion} — Ver historial de novedades`
            : `Web v${__APP_VERSION__} — Ver historial de novedades`
        }
      >
        <span>v{__APP_VERSION__}</span>
        {apiVersion && <span className="sidebar-version-api">API v{apiVersion}</span>}
        <span className="sidebar-version-cta">Novedades →</span>
      </Link>
    </aside>
  );
}
