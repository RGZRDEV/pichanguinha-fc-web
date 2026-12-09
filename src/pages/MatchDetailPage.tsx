import { ArrowLeft, Share2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AccountNav } from '../components/layout/AccountNav';
import { AppFooter } from '../components/layout/AppFooter';
import { ThemeToggle } from '../components/layout/ThemeToggle';
import { MatchCenterView } from '../components/MatchCenterView';
import { useToast } from '../context/ToastContext';
import { useLiveStream } from '../hooks/useLiveStream';
import { useNowTick } from '../hooks/useNowTick';
import { ROUTES } from '../routes/paths';
import { ApiError, footballApi, isAbortError } from '../services/api';
import type { Match, Standing } from '../types/football';
import {
  buildMatchPath,
  formatMatchShareTitle,
  parseMatchTabParam,
  shareMatch,
  type MatchCenterTab,
} from '../utils/matchShare';

interface MatchNavigationState {
  match?: Match;
  standings?: Standing[];
  returnTo?: string;
}

export function MatchDetailPage() {
  const { id, slug } = useParams<{ id?: string; slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { pushToast } = useToast();

  const navState = (location.state as MatchNavigationState | null) ?? null;
  const parsedId = id && /^\d+$/.test(id.trim()) ? Number(id.trim()) : NaN;
  const isValidId = Number.isInteger(parsedId) && parsedId > 0;
  const initialTabFromUrl = parseMatchTabParam(searchParams.get('tab'));

  const [match, setMatch] = useState<Match | null>(() =>
    navState?.match && navState.match.id === parsedId ? navState.match : null
  );
  const [standings, setStandings] = useState<Standing[]>(() => navState?.standings ?? []);
  const [loadingMatch, setLoadingMatch] = useState(!match && isValidId);
  const [matchError, setMatchError] = useState<string | null>(
    isValidId ? null : 'Identificador de partido inválido.'
  );
  const [notFound, setNotFound] = useState(!isValidId);
  const [isFlashing, setIsFlashing] = useState(false);

  const flashTimerRef = useRef<number | null>(null);

  const triggerGoalFlash = useCallback(() => {
    setIsFlashing(true);
    if (flashTimerRef.current != null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      setIsFlashing(false);
      flashTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current != null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  // Carga puntual del partido por ID cuando se abre directo por URL o al recargar (F5)
  useEffect(() => {
    if (!isValidId) {
      setMatch(null);
      setLoadingMatch(false);
      setNotFound(true);
      setMatchError('Identificador de partido inválido.');
      return;
    }

    if (navState?.match && navState.match.id === parsedId) {
      setMatch(navState.match);
      setLoadingMatch(false);
      setMatchError(null);
      setNotFound(false);
    }

    const controller = new AbortController();
    if (!navState?.match || navState.match.id !== parsedId) {
      setLoadingMatch(true);
    }
    setMatchError(null);
    setNotFound(false);

    void footballApi
      .getMatchById(parsedId, { signal: controller.signal })
      .then((fetched) => {
        if (controller.signal.aborted) return;
        setMatch(fetched);
        setLoadingMatch(false);
      })
      .catch((err) => {
        if (controller.signal.aborted || isAbortError(err)) return;
        setLoadingMatch(false);
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
          setMatchError('No encontramos este partido en nuestro catálogo.');
        } else {
          setMatchError(
            err instanceof Error ? err.message : 'No se pudo cargar el partido solicitado.'
          );
        }
      });

    return () => controller.abort();
  }, [isValidId, parsedId, navState?.match]);

  // Carga standings de la competencia para comparativa y mini-tabla si no venían por state
  const competitionCode = match?.competitionCode ?? null;
  useEffect(() => {
    if (!competitionCode) return;
    if (navState?.standings && navState.standings.length > 0 && navState.match?.id === parsedId) {
      return;
    }

    const controller = new AbortController();
    void footballApi
      .getStandings(competitionCode, { signal: controller.signal })
      .then((rows) => {
        if (!controller.signal.aborted) {
          setStandings(rows);
        }
      })
      .catch(() => {
        // Silencioso: la mini-tabla es contextual
      });

    return () => controller.abort();
  }, [competitionCode, navState?.match?.id, navState?.standings, parsedId]);

  // Normaliza URL canónica con slug legible manteniendo query params (?tab=)
  useEffect(() => {
    if (!match) return;
    const expectedPath = buildMatchPath(match);
    const currentPath = slug ? `/partido/${match.id}/${slug}` : `/partido/${match.id}`;
    if (currentPath !== expectedPath) {
      const searchSuffix = location.search || '';
      navigate(`${expectedPath}${searchSuffix}`, { replace: true, state: location.state });
    }
  }, [location.search, location.state, match, navigate, slug]);

  // Título dinámico de pestaña del navegador
  useEffect(() => {
    if (!match) {
      document.title = 'Pichanguinha FC';
      return;
    }
    document.title = `${formatMatchShareTitle(match)} · Pichanguinha FC`;
    return () => {
      document.title = 'Pichanguinha FC';
    };
  }, [match]);

  // Actualización en vivo por SSE para el partido actual
  const handleStreamMatchUpdate = useCallback(
    (updated: Match) => {
      if (!isValidId || updated.id !== parsedId) return;
      setMatch((prev) => {
        if (
          prev &&
          ((updated.homeScore ?? 0) > (prev.homeScore ?? 0) ||
            (updated.awayScore ?? 0) > (prev.awayScore ?? 0))
        ) {
          triggerGoalFlash();
          pushToast({
            variant: 'goal',
            badge: updated.minute != null ? `GOL EN VIVO · ${updated.minute}'` : 'GOL EN VIVO',
            title: `${updated.homeTeam.shortName || updated.homeTeam.name} ${updated.homeScore ?? 0} - ${updated.awayScore ?? 0} ${updated.awayTeam.shortName || updated.awayTeam.name}`,
            subtitle: updated.competitionName,
          });
        }
        return updated;
      });
    },
    [isValidId, parsedId, pushToast, triggerGoalFlash]
  );

  const handleStreamStandingsUpdate = useCallback(
    (compCode: string, updatedStandings: Standing[]) => {
      if (competitionCode && compCode.toUpperCase() === competitionCode.toUpperCase()) {
        setStandings(updatedStandings);
      }
    },
    [competitionCode]
  );

  useLiveStream({
    onMatchUpdate: handleStreamMatchUpdate,
    onStandingsUpdate: handleStreamStandingsUpdate,
  });

  const isUpcomingMatch = match?.status === 'SCHEDULED' || match?.status === 'TIMED';
  const nowMs = useNowTick(Boolean(isUpcomingMatch));

  const backTarget = useMemo(() => {
    if (navState?.returnTo && navState.returnTo.startsWith('/')) {
      return navState.returnTo;
    }
    if (match?.competitionCode) {
      return ROUTES.league(match.competitionCode);
    }
    return ROUTES.HOME;
  }, [match?.competitionCode, navState?.returnTo]);

  const backLabel = useMemo(() => {
    if (navState?.returnTo === ROUTES.FAVORITES) {
      return 'Mis Favoritos';
    }
    return match?.competitionName || 'Marcadores en vivo';
  }, [match?.competitionName, navState?.returnTo]);

  const handleTabSync = useCallback(
    (nextTab: MatchCenterTab) => {
      const current = searchParams.get('tab');
      if (current === nextTab) return;
      const next = new URLSearchParams(searchParams);
      next.set('tab', nextTab);
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const handleShare = useCallback(
    async (tabOverride?: MatchCenterTab) => {
      if (!match) return;
      const currentTab = tabOverride ?? parseMatchTabParam(searchParams.get('tab'));
      try {
        const result = await shareMatch(match, currentTab);
        if (result === 'copied') {
          pushToast({
            variant: 'success',
            badge: 'ENLACE COPIADO',
            title: 'Enlace listo para compartir',
            subtitle: formatMatchShareTitle(match),
          });
        }
      } catch {
        pushToast({
          variant: 'error',
          badge: 'ERROR AL COMPARTIR',
          title: 'No pudimos copiar el enlace',
          subtitle: 'Intenta copiar la dirección desde tu navegador.',
        });
      }
    },
    [match, pushToast, searchParams]
  );

  return (
    <div className="page-shell match-detail-shell">
      <a href="#main-content" className="skip-link">
        Saltar al contenido
      </a>

      <header className="page-topbar match-page-topbar">
        <div className="page-topbar-left">
          <Link to={ROUTES.HOME} className="brand-identity brand-link match-brand-desktop">
            <span className="brand-dot" />
            <div>
              <span className="page-brand-title">Pichanguinha FC</span>
              <span className="brand-subtitle">Live Match Center</span>
            </div>
          </Link>

          <Link to={backTarget} className="back-dashboard-link match-back-pill">
            <ArrowLeft size={14} strokeWidth={2.2} aria-hidden="true" />
            <span className="match-back-text">{backLabel}</span>
          </Link>
        </div>

        <div className="page-topbar-right">
          {match && (
            <button
              type="button"
              className="mc-share-btn match-mobile-share-btn"
              onClick={() => void handleShare()}
              aria-label="Compartir partido"
            >
              <Share2 size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>Compartir</span>
            </button>
          )}
          <ThemeToggle />
          <AccountNav />
        </div>
      </header>

      <main id="main-content" className="page-main match-detail-main">
        {loadingMatch ? (
          <div className="match-page-skeleton" role="status" aria-label="Cargando partido">
            <div className="mc-skeleton-row">
              <span className="sk-bar sk-w-35 skeleton-shimmer" />
              <span className="sk-bar sk-w-25 skeleton-shimmer" />
            </div>
            <div className="mc-skeleton-row">
              <span className="sk-bar sk-w-25 skeleton-shimmer" />
              <span className="sk-bar sk-w-35 skeleton-shimmer" />
              <span className="sk-bar sk-w-25 skeleton-shimmer" />
            </div>
          </div>
        ) : notFound || matchError || !match ? (
          <section className="info-panel match-not-found-card" role="alert">
            <h1>{notFound ? 'Partido no encontrado' : 'No pudimos cargar el partido'}</h1>
            <p className="info-panel-copy">
              {matchError ?? 'Verifica que el enlace compartido esté completo o explora los marcadores en vivo.'}
            </p>
            <div className="match-not-found-actions">
              <Link to={ROUTES.HOME} className="account-btn primary ui-inline-btn">
                <ArrowLeft size={15} strokeWidth={2.2} aria-hidden="true" />
                <span>Ir a marcadores en vivo</span>
              </Link>
            </div>
          </section>
        ) : (
          <MatchCenterView
            match={match}
            standings={standings}
            nowMs={nowMs}
            mode="page"
            initialTab={initialTabFromUrl}
            isFlashing={isFlashing}
            onTabChange={handleTabSync}
            onShare={(tab) => void handleShare(tab)}
            showHeroShare
          />
        )}
      </main>

      <AppFooter />
    </div>
  );
}

export default MatchDetailPage;
