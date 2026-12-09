import {
  Activity,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  BarChart3,
  CircleDot,
  ClipboardList,
  ExternalLink,
  MapPin,
  MonitorCheck,
  Play,
  RefreshCw,
  Scale,
  Share2,
  Star,
  Tv,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { useOptionalAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { footballApi, isAbortError } from '../services/api';
import type {
  Match,
  MatchBroadcastInfo,
  MatchDetail,
  MatchHighlights,
  Standing,
  TeamLineup,
  TimelineEvent,
} from '../types/football';
import { getMatchStatusBadge } from '../utils/matchSchedule';
import type { MatchCenterTab } from '../utils/matchShare';
import { OptimizedImage } from './OptimizedImage';

export interface MatchCenterViewProps {
  match: Match;
  standings: Standing[];
  nowMs?: number;
  mode: 'page' | 'modal';
  initialTab?: MatchCenterTab;
  isFlashing?: boolean;
  onTabChange?: (tab: MatchCenterTab) => void;
  onClose?: () => void;
  onShare?: (activeTab: MatchCenterTab) => void;
  showHeroShare?: boolean;
  closeBtnRef?: RefObject<HTMLButtonElement | null>;
}

function isUpcoming(status: Match['status']): boolean {
  return status === 'SCHEDULED' || status === 'TIMED';
}

function countGoalEvents(events: TimelineEvent[]): number {
  let count = 0;
  for (const ev of events) {
    if (ev.type === 'GOAL' || ev.type === 'PENALTY_GOAL' || ev.type === 'OWN_GOAL') {
      count += 1;
    }
  }
  return count;
}

function hasResolvedVideo(h: MatchHighlights | null | undefined): boolean {
  return Boolean(h && h.youtubeVideoId && h.embedUrl);
}

interface EventBadgeDescriptor {
  icon: ReactNode;
  label: string;
  cls: string;
}

function eventBadgeInfo(type: TimelineEvent['type']): EventBadgeDescriptor {
  switch (type) {
    case 'GOAL':
      return {
        icon: <CircleDot size={14} strokeWidth={2.2} aria-hidden="true" />,
        label: 'Gol',
        cls: 'ev-goal',
      };
    case 'PENALTY_GOAL':
      return {
        icon: <CircleDot size={14} strokeWidth={2.2} aria-hidden="true" />,
        label: 'Gol (Penal)',
        cls: 'ev-goal',
      };
    case 'OWN_GOAL':
      return {
        icon: <CircleDot size={14} strokeWidth={2.2} aria-hidden="true" />,
        label: 'Autogol',
        cls: 'ev-own-goal',
      };
    case 'MISSED_PENALTY':
      return {
        icon: <XCircle size={14} strokeWidth={2.2} aria-hidden="true" />,
        label: 'Penal fallado',
        cls: 'ev-red',
      };
    case 'YELLOW_CARD':
      return {
        icon: <span className="mc-card-badge is-yellow" aria-hidden="true" />,
        label: 'Amarilla',
        cls: 'ev-yellow',
      };
    case 'SECOND_YELLOW':
      return {
        icon: (
          <span className="mc-card-badge is-double-yellow" aria-hidden="true">
            <span className="mc-card-half is-yellow" />
            <span className="mc-card-half is-red" />
          </span>
        ),
        label: 'Doble amarilla',
        cls: 'ev-red',
      };
    case 'RED_CARD':
      return {
        icon: <span className="mc-card-badge is-red" aria-hidden="true" />,
        label: 'Roja',
        cls: 'ev-red',
      };
    case 'SUBSTITUTION':
      return {
        icon: <ArrowLeftRight size={14} strokeWidth={2.1} aria-hidden="true" />,
        label: 'Cambio',
        cls: 'ev-sub',
      };
    case 'VAR':
      return {
        icon: <MonitorCheck size={14} strokeWidth={2.1} aria-hidden="true" />,
        label: 'Revisión VAR',
        cls: 'ev-var',
      };
    default:
      return {
        icon: <span className="mc-dot-fallback" aria-hidden="true" />,
        label: type,
        cls: 'ev-neutral',
      };
  }
}

function formatResultLetter(res: string): { letter: string; cls: string; label: string } {
  const up = res.trim().toUpperCase();
  if (up === 'W') return { letter: 'G', cls: 'form-w', label: 'Ganado' };
  if (up === 'D') return { letter: 'E', cls: 'form-d', label: 'Empatado' };
  if (up === 'L') return { letter: 'P', cls: 'form-l', label: 'Perdido' };
  return { letter: '–', cls: 'form-d', label: 'Sin resultado' };
}

export function MatchCenterView({
  match,
  standings,
  nowMs,
  mode,
  initialTab,
  isFlashing = false,
  onTabChange,
  onClose,
  onShare,
  showHeroShare = true,
  closeBtnRef,
}: MatchCenterViewProps) {
  const auth = useOptionalAuth();
  const { timeFormat } = usePreferences();
  const [detail, setDetail] = useState<MatchDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<MatchCenterTab>(() => {
    if (initialTab && (initialTab !== 'highlights' || match.status === 'FINISHED')) {
      return initialTab;
    }
    return isUpcoming(match.status) ? 'preview' : 'stats';
  });
  const [lineupSide, setLineupSide] = useState<'home' | 'away'>('home');
  const [reloadNonce, setReloadNonce] = useState(0);

  // Estado para resúmenes en YouTube (precargado sin gasto de cuota si ya viene en detail.highlights, o bajo demanda al abrir la pestaña Resumen)
  const [highlights, setHighlights] = useState<MatchHighlights | null>(null);
  const [highlightsLoading, setHighlightsLoading] = useState(false);
  const [highlightsError, setHighlightsError] = useState<string | null>(null);
  const [highlightsNonce, setHighlightsNonce] = useState(0);
  const [embedPlaying, setEmbedPlaying] = useState(false);
  const [showAdminMediaForm, setShowAdminMediaForm] = useState(false);
  const [adminMediaUrl, setAdminMediaUrl] = useState('');
  const [adminMediaTitle, setAdminMediaTitle] = useState('');
  const [adminMediaBusy, setAdminMediaBusy] = useState(false);
  const [adminMediaFeedback, setAdminMediaFeedback] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);

  const bodyRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Partial<Record<MatchCenterTab, HTMLButtonElement | null>>>({});
  const loadedMatchIdRef = useRef<number | null>(null);
  const loadedHighlightsIdRef = useRef<number | null>(null);
  const missingGoalRetriesRef = useRef<{ key: string; count: number }>({ key: '', count: 0 });
  const initialTabRef = useRef<MatchCenterTab | undefined>(initialTab);

  useEffect(() => {
    initialTabRef.current = initialTab;
  }, [initialTab]);

  useEffect(() => {
    const activeBtn = tabRefs.current[activeTab];
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }
  }, [activeTab]);

  const handleTabChange = useCallback(
    (nextTab: MatchCenterTab) => {
      setActiveTab(nextTab);
      onTabChange?.(nextTab);
      if (mode === 'modal' && bodyRef.current && typeof bodyRef.current.scrollTo === 'function') {
        bodyRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [mode, onTabChange]
  );

  const loadDetails = useCallback(
    (signal: AbortSignal, silent: boolean) => {
      if (silent) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
        setError(null);
      }
      void footballApi
        .getMatchDetails(match.id, { signal })
        .then((data) => {
          if (signal.aborted) return;
          setDetail(data);
          setError(null);

          const hasCachedVideo = match.status === 'FINISHED' && hasResolvedVideo(data.highlights);
          if (hasCachedVideo && data.highlights) {
            setHighlights(data.highlights);
            loadedHighlightsIdRef.current = match.id;
          }

          const isFirstLoadForMatch = loadedMatchIdRef.current !== match.id;
          loadedMatchIdRef.current = match.id;
          if (!silent || isFirstLoadForMatch) {
            const explicitTab = initialTabRef.current;
            setActiveTab((prev) => {
              if (explicitTab && (explicitTab !== 'highlights' || match.status === 'FINISHED')) {
                return explicitTab;
              }
              if (hasCachedVideo) {
                return 'highlights';
              }
              if (
                isUpcoming(match.status) &&
                data.events.length === 0 &&
                data.statCategories.length === 0
              ) {
                return 'preview';
              }
              if (prev === 'preview' && data.events.length > 0) return 'timeline';
              if (data.statCategories.length > 0) return 'stats';
              if (data.events.length > 0) return 'timeline';
              if (data.lineups.length > 0) return 'lineups';
              return 'preview';
            });
          }
        })
        .catch((err) => {
          if (signal.aborted || isAbortError(err)) return;
          if (!silent || loadedMatchIdRef.current !== match.id) {
            setError(
              err instanceof Error ? err.message : 'No se pudo cargar el detalle del partido.'
            );
          }
        })
        .finally(() => {
          if (signal.aborted) return;
          if (silent) {
            setIsRefreshing(false);
          } else {
            setLoading(false);
          }
        });
    },
    [match.id, match.status]
  );

  useEffect(() => {
    loadedHighlightsIdRef.current = null;
    setHighlights(null);
    setHighlightsError(null);
    setEmbedPlaying(false);
    setShowAdminMediaForm(false);
    setAdminMediaFeedback(null);
  }, [match.id]);

  useEffect(() => {
    if (activeTab !== 'highlights' || match.status !== 'FINISHED') {
      return;
    }
    if (loadedHighlightsIdRef.current === match.id && highlightsNonce === 0) {
      return;
    }

    const controller = new AbortController();
    setHighlightsLoading(true);
    setHighlightsError(null);

    void footballApi
      .getMatchMedia(match.id, { signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        loadedHighlightsIdRef.current = match.id;
        setHighlights(res);
      })
      .catch((err) => {
        if (controller.signal.aborted || isAbortError(err)) return;
        setHighlightsError(
          err instanceof Error ? err.message : 'No se pudo consultar el resumen en YouTube.'
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setHighlightsLoading(false);
        }
      });

    return () => controller.abort();
  }, [activeTab, highlightsNonce, match.id, match.status]);

  const handleSaveAdminMedia = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!adminMediaUrl.trim()) {
      setAdminMediaFeedback({ text: 'Ingresa una URL o ID de YouTube válido.', isError: true });
      return;
    }
    setAdminMediaBusy(true);
    setAdminMediaFeedback(null);
    try {
      const saved = await footballApi.saveMatchMedia(match.id, {
        youtubeUrlOrId: adminMediaUrl.trim(),
        title: adminMediaTitle.trim() || null,
        embeddable: true,
      });
      setHighlights(saved);
      loadedHighlightsIdRef.current = match.id;
      setEmbedPlaying(false);
      setShowAdminMediaForm(false);
      setAdminMediaUrl('');
      setAdminMediaTitle('');
      setAdminMediaFeedback({ text: 'Resumen guardado correctamente.', isError: false });
    } catch (err) {
      setAdminMediaFeedback({
        text: err instanceof Error ? err.message : 'No se pudo guardar el resumen.',
        isError: true,
      });
    } finally {
      setAdminMediaBusy(false);
    }
  };

  useEffect(() => {
    if (loadedMatchIdRef.current !== match.id) {
      loadedMatchIdRef.current = null;
      setDetail(null);
    }
    const isSameMatchLoaded = loadedMatchIdRef.current === match.id;
    const controller = new AbortController();
    loadDetails(controller.signal, isSameMatchLoaded);
    return () => controller.abort();
  }, [loadDetails, match.id, match.homeScore, match.awayScore, match.status, reloadNonce]);

  useEffect(() => {
    if (match.status !== 'IN_PLAY' && match.status !== 'PAUSED') {
      return;
    }
    const timerId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setReloadNonce((n) => n + 1);
      }
    }, 30_000);
    return () => window.clearInterval(timerId);
  }, [match.status]);

  useEffect(() => {
    if (!detail || detail.match.id !== match.id) {
      return;
    }
    if (match.status !== 'IN_PLAY' && match.status !== 'PAUSED' && match.status !== 'FINISHED') {
      return;
    }
    const expectedGoals = (match.homeScore ?? 0) + (match.awayScore ?? 0);
    const recordedGoals = countGoalEvents(detail.events);
    if (expectedGoals <= recordedGoals) {
      return;
    }
    const scoreKey = `${match.id}:${match.status}:${match.homeScore ?? '-'}:${match.awayScore ?? '-'}`;
    if (missingGoalRetriesRef.current.key !== scoreKey) {
      missingGoalRetriesRef.current = { key: scoreKey, count: 0 };
    }
    if (missingGoalRetriesRef.current.count >= 3) {
      return;
    }
    const timerId = window.setTimeout(() => {
      missingGoalRetriesRef.current.count += 1;
      setReloadNonce((n) => n + 1);
    }, 10_000);
    return () => window.clearTimeout(timerId);
  }, [detail, match.id, match.status, match.homeScore, match.awayScore]);

  const homeStanding = useMemo(
    () => standings.find((s) => s.team.id === match.homeTeam.id) ?? null,
    [match.homeTeam.id, standings]
  );
  const awayStanding = useMemo(
    () => standings.find((s) => s.team.id === match.awayTeam.id) ?? null,
    [match.awayTeam.id, standings]
  );

  const liveMatch = match;
  const isLive = liveMatch.status === 'IN_PLAY' || liveMatch.status === 'PAUSED';
  const isFinished = liveMatch.status === 'FINISHED';
  const hasScore = liveMatch.homeScore != null && liveMatch.awayScore != null;
  const statusBadge = getMatchStatusBadge(liveMatch, nowMs, timeFormat);
  const expectedGoals = (liveMatch.homeScore ?? 0) + (liveMatch.awayScore ?? 0);
  const hasMissingGoalEvents =
    detail != null &&
    detail.match.id === liveMatch.id &&
    expectedGoals > countGoalEvents(detail.events);

  const hasActiveHighlight = isFinished && hasResolvedVideo(highlights ?? detail?.highlights);

  const tabs: { key: MatchCenterTab; label: string; icon: ReactNode; count?: number; isHighlight?: boolean }[] =
    useMemo(() => {
      const baseTabs: {
        key: MatchCenterTab;
        label: string;
        icon: ReactNode;
        count?: number;
        isHighlight?: boolean;
      }[] = [
        {
          key: 'stats',
          label: 'Estadísticas',
          icon: <BarChart3 size={14} strokeWidth={2.1} aria-hidden="true" />,
        },
        {
          key: 'timeline',
          label: 'Eventos',
          icon: <Activity size={14} strokeWidth={2.1} aria-hidden="true" />,
          count: detail?.events.filter((e) => e.type !== 'HALFTIME' && e.type !== 'FULLTIME').length,
        },
        {
          key: 'lineups',
          label: 'Alineaciones',
          icon: <Users size={14} strokeWidth={2.1} aria-hidden="true" />,
        },
        {
          key: 'preview',
          label: 'Previa',
          icon: <ClipboardList size={14} strokeWidth={2.1} aria-hidden="true" />,
        },
      ];

      if (!isFinished) {
        return baseTabs;
      }

      const highlightsTab = {
        key: 'highlights' as const,
        label: 'Resumen',
        icon: <Play size={14} strokeWidth={2.3} aria-hidden="true" />,
        isHighlight: true,
      };

      return hasActiveHighlight ? [highlightsTab, ...baseTabs] : [...baseTabs, highlightsTab];
    }, [detail?.events, hasActiveHighlight, isFinished]);

  const homeLineup = detail?.lineups.find((l) => l.side === 'home') ?? null;
  const awayLineup = detail?.lineups.find((l) => l.side === 'away') ?? null;

  const hasBroadcastGuide =
    !isFinished &&
    detail?.broadcast != null &&
    (detail.broadcast.channels.length > 0 || Boolean(detail.broadcast.note));

  const showContextualSide =
    mode === 'page' && (hasBroadcastGuide || standings.length > 0);

  const headerSection = (
    <header className={`mc-header ${mode === 'page' ? 'is-page-hero' : ''} ${isFlashing ? 'goal-flash' : ''}`}>
      <div className="mc-header-top">
        <span className="mc-comp-label">
          {liveMatch.competitionName}
          {liveMatch.matchday ? ` · Jornada ${liveMatch.matchday}` : ''}
        </span>
        <div className="mc-header-actions">
          {(isLive || hasMissingGoalEvents) && (
            <button
              type="button"
              className="mc-icon-btn"
              title="Actualizar estadísticas y eventos"
              aria-label="Actualizar estadísticas y eventos"
              disabled={isRefreshing}
              onClick={() => setReloadNonce((n) => n + 1)}
            >
              <RefreshCw
                size={15}
                strokeWidth={2.1}
                className={isRefreshing ? 'ui-spin' : undefined}
                aria-hidden="true"
              />
            </button>
          )}
          {onShare && showHeroShare && (
            <button
              type="button"
              className="mc-share-btn"
              onClick={() => onShare(activeTab)}
              aria-label="Compartir partido"
            >
              <Share2 size={14} strokeWidth={2.1} aria-hidden="true" />
              <span>Compartir</span>
            </button>
          )}
          {mode === 'modal' && onClose && (
            <button
              ref={closeBtnRef}
              type="button"
              className="mc-icon-btn"
              aria-label="Cerrar centro del partido"
              onClick={onClose}
            >
              <X size={16} strokeWidth={2.2} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="mc-scoreboard">
        <div className="mc-team">
          <OptimizedImage
            key={liveMatch.homeTeam.crestUrl ?? 'mc-h'}
            src={liveMatch.homeTeam.crestUrl}
            alt={liveMatch.homeTeam.name}
            size={mode === 'page' ? 48 : 40}
            imgClassName="mc-crest"
            fallbackClassName="team-fallback"
            fallbackText={(liveMatch.homeTeam.tla ?? 'HOM').toUpperCase()}
            eager
          />
          <span className="mc-team-name">
            {liveMatch.homeTeam.shortName || liveMatch.homeTeam.name}
          </span>
          {auth?.isAuthenticated && (
            <button
              type="button"
              className={`mc-fav-btn ${
                auth.favoriteTeamIds.has(liveMatch.homeTeam.id) ? 'is-active' : ''
              }`}
              aria-pressed={auth.favoriteTeamIds.has(liveMatch.homeTeam.id)}
              onClick={() => void auth.toggleFavoriteTeam(liveMatch.homeTeam).catch(() => {})}
            >
              <Star
                size={12}
                strokeWidth={2.2}
                fill={auth.favoriteTeamIds.has(liveMatch.homeTeam.id) ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              <span>{auth.favoriteTeamIds.has(liveMatch.homeTeam.id) ? 'Siguiendo' : 'Seguir'}</span>
            </button>
          )}
        </div>

        <div className="mc-center-score">
          <span className={`status-badge ${statusBadge.tone}`} title={statusBadge.tooltip}>
            {statusBadge.showPulseDot && (
              <span
                className={`pulse-dot ${statusBadge.tone === 'imminent' ? 'imminent-dot' : ''}`}
              />
            )}
            {statusBadge.label}
          </span>
          <div className="mc-score-digits">
            <span>{hasScore ? liveMatch.homeScore : '–'}</span>
            <span className="mc-score-sep">:</span>
            <span>{hasScore ? liveMatch.awayScore : '–'}</span>
          </div>
          {liveMatch.halfTimeHomeScore != null && liveMatch.halfTimeAwayScore != null && (
            <span className="mc-ht-note">
              MT {liveMatch.halfTimeHomeScore} - {liveMatch.halfTimeAwayScore}
            </span>
          )}
        </div>

        <div className="mc-team">
          <OptimizedImage
            key={liveMatch.awayTeam.crestUrl ?? 'mc-a'}
            src={liveMatch.awayTeam.crestUrl}
            alt={liveMatch.awayTeam.name}
            size={mode === 'page' ? 48 : 40}
            imgClassName="mc-crest"
            fallbackClassName="team-fallback"
            fallbackText={(liveMatch.awayTeam.tla ?? 'AWY').toUpperCase()}
            eager
          />
          <span className="mc-team-name">
            {liveMatch.awayTeam.shortName || liveMatch.awayTeam.name}
          </span>
          {auth?.isAuthenticated && (
            <button
              type="button"
              className={`mc-fav-btn ${
                auth.favoriteTeamIds.has(liveMatch.awayTeam.id) ? 'is-active' : ''
              }`}
              aria-pressed={auth.favoriteTeamIds.has(liveMatch.awayTeam.id)}
              onClick={() => void auth.toggleFavoriteTeam(liveMatch.awayTeam).catch(() => {})}
            >
              <Star
                size={12}
                strokeWidth={2.2}
                fill={auth.favoriteTeamIds.has(liveMatch.awayTeam.id) ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              <span>{auth.favoriteTeamIds.has(liveMatch.awayTeam.id) ? 'Siguiendo' : 'Seguir'}</span>
            </button>
          )}
        </div>
      </div>

      {detail?.venueInfo && (
        <div className="mc-meta-strip">
          {detail.venueInfo.venueName && (
            <span className="mc-meta-pill">
              <MapPin size={12} strokeWidth={2.1} aria-hidden="true" />
              <span>{detail.venueInfo.venueName}</span>
            </span>
          )}
          {detail.venueInfo.referee && (
            <span className="mc-meta-pill">
              <Scale size={12} strokeWidth={2.1} aria-hidden="true" />
              <span>{detail.venueInfo.referee}</span>
            </span>
          )}
          {detail.venueInfo.attendance != null && (
            <span className="mc-meta-pill">
              <Users size={12} strokeWidth={2.1} aria-hidden="true" />
              <span>{detail.venueInfo.attendance.toLocaleString('es-CL')}</span>
            </span>
          )}
        </div>
      )}

      {mode === 'modal' && (
        <div className="mc-tabs" role="tablist" aria-label="Secciones del partido">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              className={`mc-tab-btn ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => handleTabChange(tab.key)}
            >
              <span className="mc-tab-icon">{tab.icon}</span>
              <span>{tab.label}</span>
              {tab.count != null && tab.count > 0 && (
                <span className="mc-tab-badge">{tab.count}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </header>
  );

  const tabsContent = loading ? (
    <div className="mc-skeleton" role="status" aria-label="Cargando detalle del partido">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div key={idx} className="mc-skeleton-row">
          <span className="sk-bar sk-w-25 skeleton-shimmer" />
          <span className="sk-bar sk-w-35 skeleton-shimmer" />
          <span className="sk-bar sk-w-25 skeleton-shimmer" />
        </div>
      ))}
    </div>
  ) : error ? (
    <div className="error-banner" role="alert">
      <span className="error-banner-text">{error}</span>
      <button
        type="button"
        className="retry-btn"
        onClick={() => setReloadNonce((n) => n + 1)}
      >
        Reintentar
      </button>
    </div>
  ) : (
    <>
      {mode === 'modal' && hasBroadcastGuide && detail?.broadcast && (
        <BroadcastGuideCard broadcast={detail.broadcast} />
      )}

      <div key={activeTab} className="mc-tab-panel" role="tabpanel">
        {activeTab === 'stats' && (
          <div className="mc-stats-wrap">
            {detail && detail.statCategories.length > 0 ? (
              detail.statCategories.map((cat) => (
                <section key={cat.code} className="mc-stat-group">
                  <h4 className="mc-section-title">{cat.label}</h4>
                  <div className="mc-stat-list">
                    {cat.metrics.map((metric) => (
                      <div key={metric.key} className="stat-row">
                        <div className="stat-labels">
                          <span className="stat-val">{metric.homeDisplay}</span>
                          <span className="stat-name">{metric.label}</span>
                          <span className="stat-val">{metric.awayDisplay}</span>
                        </div>
                        <div className="stat-bar">
                          <div
                            className="stat-bar-home"
                            style={{ width: `${Math.min(100, Math.max(0, metric.homePct))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))
            ) : (
              <p className="empty-state">
                Las estadísticas detalladas estarán disponibles cuando comience el partido.
              </p>
            )}
          </div>
        )}

        {activeTab === 'timeline' && (
          <div className="mc-timeline">
            {detail && detail.events.length > 0 ? (
              detail.events.map((ev, idx) => {
                if (ev.type === 'HALFTIME' || ev.type === 'FULLTIME') {
                  return (
                    <div key={idx} className="mc-timeline-divider">
                      <span>{ev.type === 'HALFTIME' ? 'Entretiempo' : 'Final del partido'}</span>
                    </div>
                  );
                }
                const badge = eventBadgeInfo(ev.type);
                const isAway = ev.side === 'away';
                return (
                  <div
                    key={idx}
                    className={`mc-timeline-item ${isAway ? 'is-away' : 'is-home'}`}
                  >
                    <span className="mc-ev-clock">{ev.clock ?? '—'}</span>
                    <span className={`mc-ev-icon ${badge.cls}`} title={badge.label}>
                      {badge.icon}
                    </span>
                    <div className="mc-ev-text">
                      <strong>
                        {ev.primaryPlayer ?? badge.label}
                        {ev.type === 'PENALTY_GOAL' && ' (P)'}
                        {ev.type === 'OWN_GOAL' && ' (AG)'}
                        {ev.type === 'MISSED_PENALTY' && ' (Penal fallado)'}
                      </strong>
                      {ev.secondaryPlayer && (
                        <small>
                          {ev.type === 'SUBSTITUTION'
                            ? `Sale: ${ev.secondaryPlayer}`
                            : `Asist.: ${ev.secondaryPlayer}`}
                        </small>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="empty-state">
                Aún no hay eventos registrados para este partido.
              </p>
            )}
          </div>
        )}

        {activeTab === 'lineups' && (
          <div className="mc-lineups">
            {homeLineup || awayLineup ? (
              <>
                <div className="mc-lineup-switcher" role="tablist" aria-label="Elegir equipo">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={lineupSide === 'home'}
                    className={`group-tab-btn ${lineupSide === 'home' ? 'active' : ''}`}
                    onClick={() => setLineupSide('home')}
                  >
                    {homeLineup?.teamName ?? liveMatch.homeTeam.shortName}
                    {homeLineup?.formation ? ` · ${homeLineup.formation}` : ''}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={lineupSide === 'away'}
                    className={`group-tab-btn ${lineupSide === 'away' ? 'active' : ''}`}
                    onClick={() => setLineupSide('away')}
                  >
                    {awayLineup?.teamName ?? liveMatch.awayTeam.shortName}
                    {awayLineup?.formation ? ` · ${awayLineup.formation}` : ''}
                  </button>
                </div>

                <div className="mc-lineups-grid">
                  {homeLineup && (
                    <LineupColumn
                      lineup={homeLineup}
                      visibleOnMobile={lineupSide === 'home'}
                    />
                  )}
                  {awayLineup && (
                    <LineupColumn
                      lineup={awayLineup}
                      visibleOnMobile={lineupSide === 'away'}
                    />
                  )}
                </div>
              </>
            ) : (
              <p className="empty-state">
                Las alineaciones confirmadas suelen publicarse ~1 hora antes del inicio del partido.
              </p>
            )}
          </div>
        )}

        {activeTab === 'preview' && (
          <div className="mc-preview">
            {(homeStanding || awayStanding) && (
              <section className="mc-stat-group">
                <h4 className="mc-section-title">Comparativa en tabla</h4>
                <div className="mc-compare-grid">
                  <CompareRow
                    label="Posición"
                    home={homeStanding ? `#${homeStanding.position}` : '—'}
                    away={awayStanding ? `#${awayStanding.position}` : '—'}
                  />
                  <CompareRow
                    label="Puntos"
                    home={homeStanding ? String(homeStanding.points) : '—'}
                    away={awayStanding ? String(awayStanding.points) : '—'}
                  />
                  <CompareRow
                    label="Goles a favor / PJ"
                    home={
                      homeStanding && homeStanding.playedGames > 0
                        ? (homeStanding.goalsFor / homeStanding.playedGames).toFixed(2)
                        : '—'
                    }
                    away={
                      awayStanding && awayStanding.playedGames > 0
                        ? (awayStanding.goalsFor / awayStanding.playedGames).toFixed(2)
                        : '—'
                    }
                  />
                  <CompareRow
                    label="Goles en contra / PJ"
                    home={
                      homeStanding && homeStanding.playedGames > 0
                        ? (homeStanding.goalsAgainst / homeStanding.playedGames).toFixed(2)
                        : '—'
                    }
                    away={
                      awayStanding && awayStanding.playedGames > 0
                        ? (awayStanding.goalsAgainst / awayStanding.playedGames).toFixed(2)
                        : '—'
                    }
                  />
                </div>
              </section>
            )}

            {detail && detail.recentForm.length > 0 ? (
              <div className="mc-recent-section">
                <p className="mc-recent-hint">
                  Últimos 5 partidos oficiales (todas las competencias · marcador propio primero)
                </p>
                <div className="mc-recent-grid">
                  {detail.recentForm.map((teamForm) => (
                    <section key={teamForm.side} className="mc-stat-group">
                      <h4 className="mc-section-title">{teamForm.teamName}</h4>
                      <div className="mc-recent-list">
                        {teamForm.matches.map((rm, idx) => {
                          const badge = formatResultLetter(rm.result);
                          return (
                            <div key={idx} className="mc-recent-row">
                              <span className={`form-pill ${badge.cls}`} title={badge.label}>
                                {badge.letter}
                              </span>
                              <span
                                className={`mc-ha-pill ${rm.home ? 'is-home' : 'is-away'}`}
                                title={rm.home ? 'Jugó de local' : 'Jugó de visita'}
                              >
                                {rm.home ? 'LOC' : 'VIS'}
                              </span>
                              <div className="mc-recent-opp-wrap">
                                <span className="mc-recent-opp">{rm.opponent}</span>
                                {rm.competition && (
                                  <small className="mc-recent-comp">{rm.competition}</small>
                                )}
                              </div>
                              <span className="mc-recent-score">{rm.score ?? '—'}</span>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              </div>
            ) : (
              !homeStanding &&
              !awayStanding && (
                <p className="empty-state">
                  No hay datos de previa disponibles para este encuentro.
                </p>
              )
            )}
          </div>
        )}

        {activeTab === 'highlights' && isFinished && (
          <div className="mc-highlights-wrap">
            {highlightsLoading ? (
              <div className="mc-skeleton" role="status" aria-label="Buscando resumen en YouTube">
                <div className="mc-skeleton-row">
                  <span className="sk-bar sk-w-35 skeleton-shimmer" />
                  <span className="sk-bar sk-w-25 skeleton-shimmer" />
                </div>
              </div>
            ) : highlightsError ? (
              <div className="error-banner" role="alert">
                <span className="error-banner-text">{highlightsError}</span>
                <button
                  type="button"
                  className="retry-btn"
                  onClick={() => setHighlightsNonce((n) => n + 1)}
                >
                  Reintentar
                </button>
              </div>
            ) : highlights ? (
              <div className="mc-highlights-card">
                {highlights.youtubeVideoId && highlights.embedUrl ? (
                  <>
                    {embedPlaying && highlights.embeddable ? (
                      <div className="mc-yt-player-wrap">
                        <iframe
                          src={highlights.embedUrl}
                          title={highlights.title ?? 'Resumen del partido en YouTube'}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          referrerPolicy="strict-origin-when-cross-origin"
                          allowFullScreen
                        />
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="mc-yt-poster-btn"
                        onClick={() => setEmbedPlaying(true)}
                      >
                        {highlights.thumbnailUrl && (
                          <img
                            src={highlights.thumbnailUrl}
                            alt={highlights.title ?? 'Miniatura del resumen'}
                            className="mc-yt-poster-img"
                            loading="lazy"
                          />
                        )}
                        <span className="mc-yt-play-badge" aria-hidden="true">
                          <Play size={15} strokeWidth={2.4} fill="currentColor" aria-hidden="true" />
                          <span>Reproducir resumen</span>
                        </span>
                      </button>
                    )}

                    <div className="mc-yt-meta">
                      <div>
                        <strong>{highlights.title ?? 'Resumen oficial del partido'}</strong>
                        {highlights.channelName && <small>{highlights.channelName}</small>}
                      </div>
                      <a
                        href={highlights.watchUrl ?? highlights.searchFallbackUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="account-btn subtle ui-inline-btn"
                      >
                        <span>Abrir en YouTube</span>
                        <ExternalLink size={13} strokeWidth={2.1} aria-hidden="true" />
                      </a>
                    </div>
                  </>
                ) : (
                  <div className="mc-yt-fallback">
                    <div>
                      <h4>Resumen del partido en YouTube</h4>
                      <p>
                        Encuentra los goles y mejores jugadas en los canales oficiales de YouTube.
                      </p>
                    </div>
                    <a
                      href={highlights.searchFallbackUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="account-btn primary ui-inline-btn"
                    >
                      <span>Ver resumen en YouTube</span>
                      <ExternalLink size={13} strokeWidth={2.1} aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>
            ) : null}

            {auth?.isAdmin && (
              <div className="mc-admin-media-box">
                <button
                  type="button"
                  className="account-btn subtle"
                  onClick={() => setShowAdminMediaForm((v) => !v)}
                >
                  {showAdminMediaForm ? 'Ocultar edición admin' : 'Admin: fijar enlace de YouTube'}
                </button>

                {showAdminMediaForm && (
                  <form
                    className="mc-admin-media-form"
                    onSubmit={(e) => void handleSaveAdminMedia(e)}
                  >
                    <input
                      type="text"
                      placeholder="https://www.youtube.com/watch?v=... o ID de 11 caracteres"
                      value={adminMediaUrl}
                      onChange={(e) => setAdminMediaUrl(e.target.value)}
                    />
                    <input
                      type="text"
                      placeholder="Título opcional (ej. Colo-Colo 2-1 U. de Chile | Resumen)"
                      value={adminMediaTitle}
                      onChange={(e) => setAdminMediaTitle(e.target.value)}
                    />
                    <button type="submit" className="account-btn primary" disabled={adminMediaBusy}>
                      {adminMediaBusy ? 'Guardando...' : 'Guardar video'}
                    </button>
                  </form>
                )}

                {adminMediaFeedback && (
                  <div
                    className={adminMediaFeedback.isError ? 'auth-error' : 'auth-success'}
                    role={adminMediaFeedback.isError ? 'alert' : 'status'}
                  >
                    {adminMediaFeedback.text}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );

  if (mode === 'modal') {
    return (
      <>
        {headerSection}
        <div ref={bodyRef} className="mc-body">
          {tabsContent}
        </div>
      </>
    );
  }

  return (
    <div className="match-page-view">
      <div className="match-page-hero-card">{headerSection}</div>

      <div className={`mc-page-grid ${showContextualSide ? 'has-side' : 'is-single'}`}>
        <section className="mc-page-main-card">
          <div className="mc-tabs is-page-tabs" role="tablist" aria-label="Secciones del partido">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                ref={(el) => {
                  tabRefs.current[tab.key] = el;
                }}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.key}
                className={`mc-tab-btn ${activeTab === tab.key ? 'active' : ''}`}
                onClick={() => handleTabChange(tab.key)}
              >
                <span className="mc-tab-icon">{tab.icon}</span>
                <span>{tab.label}</span>
                {tab.count != null && tab.count > 0 && (
                  <span className="mc-tab-badge">{tab.count}</span>
                )}
              </button>
            ))}
          </div>

          <div ref={bodyRef} className="mc-body is-page-body">
            {tabsContent}
          </div>
        </section>

        {showContextualSide && (
          <aside className="mc-page-side" aria-label="Información contextual del partido">
            {hasBroadcastGuide && detail?.broadcast && (
              <BroadcastGuideCard broadcast={detail.broadcast} />
            )}
            {standings.length > 0 && (
              <MiniStandingsCard
                standings={standings}
                homeTeamId={liveMatch.homeTeam.id}
                awayTeamId={liveMatch.awayTeam.id}
                competitionName={liveMatch.competitionName}
              />
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

function MiniStandingsCard({
  standings,
  homeTeamId,
  awayTeamId,
  competitionName,
}: {
  standings: Standing[];
  homeTeamId: number;
  awayTeamId: number;
  competitionName: string;
}) {
  const highlightedRows = useMemo(() => {
    const sorted = [...standings].sort((a, b) => a.position - b.position);
    const chosenIds = new Set<number>();
    for (const row of sorted.slice(0, 3)) {
      chosenIds.add(row.team.id);
    }
    for (const row of sorted) {
      if (row.team.id === homeTeamId || row.team.id === awayTeamId) {
        chosenIds.add(row.team.id);
      }
    }
    return sorted.filter((r) => chosenIds.has(r.team.id)).slice(0, 6);
  }, [awayTeamId, homeTeamId, standings]);

  if (highlightedRows.length === 0) {
    return null;
  }

  return (
    <section className="mc-mini-standings" aria-label={`Posición en tabla de ${competitionName}`}>
      <div className="mc-mini-standings-head">
        <h4>Posición en tabla</h4>
        <span>{competitionName}</span>
      </div>
      <div className="mc-mini-standings-rows">
        {highlightedRows.map((row) => {
          const isParticipant = row.team.id === homeTeamId || row.team.id === awayTeamId;
          return (
            <div
              key={row.team.id}
              className={`mc-mini-row ${isParticipant ? 'is-participant' : ''}`}
            >
              <span className="mc-mini-pos">{row.position}</span>
              <span className="mc-mini-team" title={row.team.name}>
                {row.team.shortName || row.team.name}
              </span>
              <span className="mc-mini-pj">{row.playedGames} PJ</span>
              <span className="mc-mini-dg">
                {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
              </span>
              <strong className="mc-mini-pts">{row.points} pts</strong>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function LineupColumn({
  lineup,
  visibleOnMobile,
}: {
  lineup: TeamLineup;
  visibleOnMobile: boolean;
}) {
  return (
    <section className={`mc-lineup-col ${visibleOnMobile ? 'is-mobile-active' : ''}`}>
      <div className="mc-lineup-head">
        <strong>{lineup.teamName}</strong>
        {lineup.formation && <span className="mc-formation-pill">{lineup.formation}</span>}
      </div>

      <h5 className="mc-sub-heading">Titulares ({lineup.starters.length})</h5>
      <ul className="mc-player-list">
        {lineup.starters.map((p, idx) => (
          <li key={`${p.name}-${idx}`} className="mc-player-row">
            <span className="mc-jersey">{p.jersey ?? '–'}</span>
            <span className="mc-player-name">{p.name}</span>
            {p.position && <span className="mc-pos-tag">{p.position}</span>}
            {p.subbedOut && (
              <span className="mc-sub-tag out" title="Sustituido">
                <ArrowDown size={11} strokeWidth={2.5} aria-hidden="true" />
              </span>
            )}
          </li>
        ))}
      </ul>

      {lineup.substitutes.length > 0 && (
        <>
          <h5 className="mc-sub-heading">Suplentes ({lineup.substitutes.length})</h5>
          <ul className="mc-player-list is-subs">
            {lineup.substitutes.map((p, idx) => (
              <li key={`${p.name}-sub-${idx}`} className="mc-player-row">
                <span className="mc-jersey">{p.jersey ?? '–'}</span>
                <span className="mc-player-name">{p.name}</span>
                {p.position && <span className="mc-pos-tag">{p.position}</span>}
                {p.subbedIn && (
                  <span className="mc-sub-tag in" title="Ingresó">
                    <ArrowUp size={11} strokeWidth={2.5} aria-hidden="true" />
                  </span>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function BroadcastGuideCard({ broadcast }: { broadcast: MatchBroadcastInfo }) {
  const flag = broadcast.region === 'CL' ? '🇨🇱' : '🌎';
  const typeLabel = (type: string) => {
    if (type === 'STREAMING') return 'Streaming';
    if (type === 'FREE_TV') return 'TV Abierta';
    return 'TV';
  };
  const typeClass = (type: string) => {
    if (type === 'STREAMING') return 'is-streaming';
    if (type === 'FREE_TV') return 'is-free';
    return 'is-tv';
  };

  return (
    <section className="mc-broadcast-card" aria-label={`Dónde ver en ${broadcast.regionLabel}`}>
      <div className="mc-broadcast-head">
        <strong>
          <Tv size={14} strokeWidth={2.1} aria-hidden="true" />
          <span>Dónde ver en {broadcast.regionLabel}</span>
          <span aria-hidden="true">{flag}</span>
        </strong>
        {broadcast.isOverride && <span className="mc-broadcast-override">Señal confirmada</span>}
      </div>

      {broadcast.channels.length > 0 && (
        <div className="mc-broadcast-channels">
          {broadcast.channels.map((ch, idx) => (
            <span
              key={`${ch.name}-${idx}`}
              className={`mc-channel-chip ${typeClass(ch.type)}`}
              title={ch.detail ?? undefined}
            >
              <span className="mc-channel-type">{typeLabel(ch.type)}</span>
              <span>{ch.name}</span>
            </span>
          ))}
        </div>
      )}

      {broadcast.note && <p className="mc-broadcast-note">{broadcast.note}</p>}
    </section>
  );
}

function CompareRow({ label, home, away }: { label: string; home: string; away: string }) {
  return (
    <div className="mc-compare-row">
      <span className="stat-val">{home}</span>
      <span className="stat-name">{label}</span>
      <span className="stat-val">{away}</span>
    </div>
  );
}
