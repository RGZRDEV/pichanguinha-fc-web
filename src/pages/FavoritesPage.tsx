import { Star, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppPageLayout } from '../components/layout/AppPageLayout';
import { MatchCard } from '../components/MatchCard';
import { OptimizedImage } from '../components/OptimizedImage';
import { useAuth } from '../context/AuthContext';
import { useNowTick } from '../hooks/useNowTick';
import { ROUTES } from '../routes/paths';
import { footballApi, isAbortError } from '../services/api';
import type { Match, Team } from '../types/football';
import { buildMatchPath } from '../utils/matchShare';

function matchSortPriority(match: Match): number {
  if (match.status === 'IN_PLAY' || match.status === 'PAUSED') return 0;
  if (match.status === 'SCHEDULED' || match.status === 'TIMED') return 1;
  return 2;
}

export function FavoritesPage() {
  const {
    user,
    favoriteTeams,
    favoriteTeamIds,
    favoritesLoading,
    toggleFavoriteTeam,
  } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [catalogTeams, setCatalogTeams] = useState<Team[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [favoriteMatches, setFavoriteMatches] = useState<Match[]>([]);
  const [matchesLoading, setMatchesLoading] = useState(false);
  const [matchesError, setMatchesError] = useState<string | null>(null);

  const [pendingTeamId, setPendingTeamId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const navigate = useNavigate();

  const hasUpcomingMatches = useMemo(
    () => favoriteMatches.some((m) => m.status === 'SCHEDULED' || m.status === 'TIMED'),
    [favoriteMatches]
  );
  const nowMs = useNowTick(hasUpcomingMatches);

  useEffect(() => {
    const controller = new AbortController();
    const timerId = window.setTimeout(() => {
      setSearching(true);
      setSearchError(null);
      void footballApi
        .searchTeams(searchQuery, 24, { signal: controller.signal })
        .then((teams) => {
          if (!controller.signal.aborted) {
            setCatalogTeams(teams);
          }
        })
        .catch((err) => {
          if (controller.signal.aborted || isAbortError(err)) return;
          setSearchError(
            err instanceof Error ? err.message : 'No se pudieron buscar los equipos.'
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setSearching(false);
          }
        });
    }, searchQuery.trim().length === 0 ? 0 : 250);

    return () => {
      window.clearTimeout(timerId);
      controller.abort();
    };
  }, [searchQuery]);

  const favoriteKey = useMemo(
    () => favoriteTeams.map((t) => t.id).sort((a, b) => a - b).join(','),
    [favoriteTeams]
  );

  useEffect(() => {
    if (favoriteTeams.length === 0) {
      setFavoriteMatches([]);
      setMatchesError(null);
      setMatchesLoading(false);
      return;
    }

    const controller = new AbortController();
    setMatchesLoading(true);
    setMatchesError(null);

    void footballApi
      .getFavoriteMatches({ signal: controller.signal })
      .then((matches) => {
        if (!controller.signal.aborted) {
          setFavoriteMatches(matches);
        }
      })
      .catch((err) => {
        if (controller.signal.aborted || isAbortError(err)) return;
        setMatchesError(
          err instanceof Error ? err.message : 'No se pudieron cargar los partidos favoritos.'
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setMatchesLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [favoriteKey, favoriteTeams.length]);

  const sortedMatches = useMemo(() => {
    return [...favoriteMatches].sort((a, b) => {
      const pDiff = matchSortPriority(a) - matchSortPriority(b);
      if (pDiff !== 0) return pDiff;
      return new Date(a.utcDate).getTime() - new Date(b.utcDate).getTime();
    });
  }, [favoriteMatches]);

  async function handleToggleTeam(team: Team) {
    setActionError(null);
    setPendingTeamId(team.id);
    try {
      await toggleFavoriteTeam(team);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'No se pudo actualizar tu lista de favoritos.'
      );
    } finally {
      setPendingTeamId((curr) => (curr === team.id ? null : curr));
    }
  }

  return (
    <AppPageLayout
      title="Mis equipos favoritos"
      subtitle={`Seguimiento personalizado para ${user?.displayName ?? user?.username ?? 'tu cuenta'}.`}
    >
      <div className="favorites-stack">
        <section className="info-panel">
          <div className="info-panel-head">
            <h2>Clubes que sigues ({favoriteTeams.length})</h2>
            <Link to={ROUTES.HOME} className="account-btn primary">
              Explorar ligas y partidos
            </Link>
          </div>

          {actionError && <p className="auth-feedback error">{actionError}</p>}

          {favoritesLoading && favoriteTeams.length === 0 ? (
            <p className="info-panel-copy">Cargando tus clubes favoritos...</p>
          ) : favoriteTeams.length === 0 ? (
            <p className="info-panel-copy">
              Aún no sigues ningún club. Busca un equipo abajo o toca la estrella{' '}
              <Star size={13} strokeWidth={2.2} fill="currentColor" className="ui-inline-star" aria-hidden="true" />{' '}
              junto a cualquier club en la tabla de posiciones o en la ficha del partido.
            </p>
          ) : (
            <div className="favorites-chips">
              {favoriteTeams.map((team) => (
                <div key={team.id} className="favorites-chip">
                  <OptimizedImage
                    src={team.crestUrl}
                    alt=""
                    size={22}
                    imgClassName="standing-crest"
                    fallbackClassName="standing-crest-fallback"
                    fallbackText={(team.tla ?? team.shortName.slice(0, 3)).toUpperCase()}
                  />
                  <span className="favorites-chip-name">{team.shortName || team.name}</span>
                  <button
                    type="button"
                    className="favorites-chip-remove"
                    aria-label={`Quitar a ${team.name} de favoritos`}
                    disabled={pendingTeamId === team.id}
                    onClick={() => void handleToggleTeam(team)}
                  >
                    <X size={13} strokeWidth={2.2} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="info-panel">
          <div className="info-panel-head">
            <h2>Explorar y seguir clubes</h2>
          </div>

          <div className="favorites-search-bar">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar equipo por nombre o sigla (ej. Arsenal, Colo-Colo, Real Madrid)..."
              aria-label="Buscar equipo por nombre o sigla"
            />
          </div>

          {searchError && <p className="auth-feedback error">{searchError}</p>}

          {searching && catalogTeams.length === 0 ? (
            <p className="info-panel-copy">Buscando clubes...</p>
          ) : catalogTeams.length === 0 ? (
            <p className="info-panel-copy">
              No encontramos clubes para "{searchQuery.trim()}". Asegúrate de que las ligas ya estén
              sincronizadas en el tablero.
            </p>
          ) : (
            <div className="favorites-team-grid">
              {catalogTeams.map((team) => {
                const isFavorite = favoriteTeamIds.has(team.id);
                const isBusy = pendingTeamId === team.id;
                return (
                  <div key={team.id} className={`favorites-team-card ${isFavorite ? 'is-fav' : ''}`}>
                    <div className="favorites-team-meta">
                      <OptimizedImage
                        src={team.crestUrl}
                        alt=""
                        size={26}
                        imgClassName="standing-crest"
                        fallbackClassName="standing-crest-fallback"
                        fallbackText={(team.tla ?? team.shortName.slice(0, 3)).toUpperCase()}
                      />
                      <div className="favorites-team-names">
                        <strong title={team.name}>{team.shortName || team.name}</strong>
                        {team.tla && <small>{team.tla}</small>}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`fav-toggle-pill ui-inline-btn ${isFavorite ? 'is-active' : ''}`}
                      aria-pressed={isFavorite}
                      disabled={isBusy}
                      onClick={() => void handleToggleTeam(team)}
                    >
                      <Star
                        size={13}
                        strokeWidth={2.2}
                        fill={isFavorite ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                      <span>{isFavorite ? 'Siguiendo' : 'Seguir'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {favoriteTeams.length > 0 && (
          <section className="info-panel">
            <div className="info-panel-head">
              <h2>Partidos de tus favoritos ({sortedMatches.length})</h2>
            </div>

            {matchesError && <p className="auth-feedback error">{matchesError}</p>}

            {matchesLoading ? (
              <p className="info-panel-copy">Cargando agenda y marcadores...</p>
            ) : sortedMatches.length === 0 ? (
              <p className="info-panel-copy">
                No hay partidos registrados por ahora para los clubes que sigues.
              </p>
            ) : (
              <div className="favorites-matches-grid">
                {sortedMatches.map((match) => (
                  <MatchCard
                    key={match.id}
                    match={match}
                    nowMs={nowMs}
                    isFlashing={false}
                    onOpenDetail={(m) =>
                      navigate(buildMatchPath(m), {
                        state: { match: m, returnTo: ROUTES.FAVORITES },
                      })
                    }
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </AppPageLayout>
  );
}

export default FavoritesPage;
