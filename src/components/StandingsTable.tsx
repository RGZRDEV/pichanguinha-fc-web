import { ArrowRight, ChevronDown, ChevronUp, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useOptionalAuth } from '../context/AuthContext';
import type { Match, Standing, StandingZone, Team } from '../types/football';
import {
  buildProjectedStandingGroups,
  type LiveOutcome,
  type LiveTeamMatchInfo,
} from '../utils/liveStandings';
import { OptimizedImage } from './OptimizedImage';

interface StandingsTableProps {
  standings: Standing[];
  competitionName: string;
  matches?: Match[];
  standingsIncludeLiveMatches?: boolean;
  onSelectLiveMatch?: (match: Match) => void;
}

type FormToken = LiveOutcome;

const ZONE_CLASS_MAP: Record<StandingZone, string> = {
  PRIMARY_QUALIFICATION: 'zone-primary',
  SECONDARY_QUALIFICATION: 'zone-secondary',
  TERTIARY_QUALIFICATION: 'zone-tertiary',
  RELEGATION_PLAYOFF: 'zone-relegation-playoff',
  RELEGATION: 'zone-relegation',
};

const ZONE_DISPLAY_ORDER: Record<StandingZone, number> = {
  PRIMARY_QUALIFICATION: 0,
  SECONDARY_QUALIFICATION: 1,
  TERTIARY_QUALIFICATION: 2,
  RELEGATION_PLAYOFF: 3,
  RELEGATION: 4,
};

const FORM_DISPLAY_MAP: Record<FormToken, { letter: string; label: string; cls: string }> = {
  W: { letter: 'G', label: 'Ganado', cls: 'form-w' },
  D: { letter: 'E', label: 'Empatado', cls: 'form-d' },
  L: { letter: 'P', label: 'Perdido', cls: 'form-l' },
};

const LIVE_OUTCOME_LABEL: Record<LiveOutcome, string> = {
  W: 'Ganando',
  D: 'Empatando',
  L: 'Perdiendo',
};

function parseFormTokens(raw: string | null | undefined): FormToken[] {
  if (!raw) return [];
  const compact = raw.trim().toUpperCase().replace(/[\s,]/g, '');
  if (!compact || !/^[WDL]+$/.test(compact)) {
    return [];
  }
  return compact.slice(-5).split('') as FormToken[];
}

function buildFormPillTitle(label: string, idx: number, total: number): string {
  const ago = total - idx;
  if (ago === 1) {
    return `Último partido: ${label}`;
  }
  return `Hace ${ago} partidos: ${label}`;
}

function formatLiveClock(info: LiveTeamMatchInfo): string {
  if (info.status === 'PAUSED') return 'MT';
  if (info.minute != null) return `${info.minute}'`;
  return 'VIVO';
}

export function StandingsTable({
  standings,
  competitionName,
  matches = [],
  standingsIncludeLiveMatches = false,
  onSelectLiveMatch,
}: StandingsTableProps) {
  const auth = useOptionalAuth();
  const [projectionMode, setProjectionMode] = useState<'live' | 'official'>('live');

  const { groups, activeLiveMatchesCount } = useMemo(
    () =>
      buildProjectedStandingGroups(
        standings,
        matches,
        projectionMode === 'live',
        standingsIncludeLiveMatches
      ),
    [matches, projectionMode, standings, standingsIncludeLiveMatches]
  );

  const hasLiveMatches = activeLiveMatchesCount > 0;
  const isLiveProjectionActive = hasLiveMatches && projectionMode === 'live';

  const hasMultipleGroups = groups.length > 1;
  const defaultSelection = groups.length === 2 ? groups[0]?.name ?? 'ALL' : 'ALL';
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);

  const effectiveSelection = useMemo(() => {
    if (!hasMultipleGroups) return 'ALL';
    if (
      selectedGroup !== null &&
      (selectedGroup === 'ALL' || groups.some((g) => g.name === selectedGroup))
    ) {
      return selectedGroup;
    }
    return defaultSelection;
  }, [defaultSelection, groups, hasMultipleGroups, selectedGroup]);

  const displayedGroups = useMemo(() => {
    if (!hasMultipleGroups || effectiveSelection === 'ALL') {
      return groups;
    }
    return groups.filter((g) => g.name === effectiveSelection);
  }, [effectiveSelection, groups, hasMultipleGroups]);

  const legendItems = useMemo(() => {
    const unique = new Map<string, { zoneCode: StandingZone; zoneLabel: string }>();
    for (const group of displayedGroups) {
      for (const row of group.rows) {
        if (row.zoneCode && row.zoneLabel) {
          const key = `${row.zoneCode}::${row.zoneLabel}`;
          if (!unique.has(key)) {
            unique.set(key, { zoneCode: row.zoneCode, zoneLabel: row.zoneLabel });
          }
        }
      }
    }
    return Array.from(unique.values()).sort(
      (a, b) => ZONE_DISPLAY_ORDER[a.zoneCode] - ZONE_DISPLAY_ORDER[b.zoneCode]
    );
  }, [displayedGroups]);

  if (standings.length === 0) {
    return (
      <section className="standings-card">
        <h3>Tabla de Posiciones</h3>
        <p className="empty-state">No hay tabla disponible para esta vista.</p>
      </section>
    );
  }

  return (
    <section className="standings-card">
      <div className="standings-header">
        <h3>Tabla · {competitionName}</h3>

        {hasLiveMatches ? (
          <div
            className="standings-mode-toggle"
            role="group"
            aria-label="Modo de tabla de posiciones"
          >
            <button
              type="button"
              className={`standings-mode-btn ${projectionMode === 'live' ? 'active is-live' : ''}`}
              aria-pressed={projectionMode === 'live'}
              onClick={() => setProjectionMode('live')}
            >
              <span className="pulse-dot" aria-hidden="true" />
              En vivo
            </button>
            <button
              type="button"
              className={`standings-mode-btn ${projectionMode === 'official' ? 'active' : ''}`}
              aria-pressed={projectionMode === 'official'}
              onClick={() => setProjectionMode('official')}
            >
              Oficial
            </button>
          </div>
        ) : (
          <span className="standings-sub">Actualización automática</span>
        )}
      </div>

      {isLiveProjectionActive && (
        <div className="standings-live-banner" role="status" aria-live="polite">
          <span className="pulse-dot" aria-hidden="true" />
          <span>
            Tabla en vivo ({activeLiveMatchesCount}{' '}
            {activeLiveMatchesCount === 1 ? 'partido en curso' : 'partidos en curso'}) · Puntos y
            puestos proyectados al instante
          </span>
        </div>
      )}

      {hasMultipleGroups && (
        <div
          className="standings-group-tabs"
          role="tablist"
          aria-label="Filtrar tabla por conferencia o grupo"
        >
          {groups.length > 2 && (
            <button
              type="button"
              role="tab"
              aria-selected={effectiveSelection === 'ALL'}
              className={`group-tab-btn ${effectiveSelection === 'ALL' ? 'active' : ''}`}
              onClick={() => setSelectedGroup('ALL')}
            >
              Todos
            </button>
          )}
          {groups.map((group) => {
            if (!group.name) return null;
            const active = effectiveSelection === group.name;
            return (
              <button
                key={group.name}
                type="button"
                role="tab"
                aria-selected={active}
                className={`group-tab-btn ${active ? 'active' : ''}`}
                onClick={() => setSelectedGroup(group.name)}
              >
                {group.name}
                {group.liveTeamCount > 0 && (
                  <span className="group-live-dot" title="Equipos jugando ahora" aria-hidden="true" />
                )}
              </button>
            );
          })}
          {groups.length === 2 && (
            <button
              type="button"
              role="tab"
              aria-selected={effectiveSelection === 'ALL'}
              className={`group-tab-btn ${effectiveSelection === 'ALL' ? 'active' : ''}`}
              onClick={() => setSelectedGroup('ALL')}
            >
              Todas
            </button>
          )}
        </div>
      )}

      {legendItems.length > 0 && (
        <div className="standings-legend" aria-label="Leyenda de clasificación y descenso">
          {legendItems.map((item) => (
            <span key={`${item.zoneCode}-${item.zoneLabel}`} className="legend-item">
              <span className={`legend-swatch ${ZONE_CLASS_MAP[item.zoneCode]}`} aria-hidden="true" />
              <span>{item.zoneLabel}</span>
            </span>
          ))}
        </div>
      )}

      <div className="standings-groups-stack">
        {displayedGroups.map((group) => {
          const hasGroupForm = group.rows.some((r) => parseFormTokens(r.form).length > 0);
          return (
            <div key={group.name ?? 'single-table'} className="standings-group-block">
              {hasMultipleGroups && group.name && effectiveSelection === 'ALL' && (
                <div className="standings-group-heading">
                  <span>{group.name}</span>
                  <small>{group.rows.length} equipos</small>
                </div>
              )}

              <div className="table-wrap">
                <table className="standings-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th className="col-team">Equipo</th>
                      <th>PJ</th>
                      <th className="col-wdl">G</th>
                      <th className="col-wdl">E</th>
                      <th className="col-wdl">P</th>
                      <th>DG</th>
                      <th>PTS</th>
                      {hasGroupForm && (
                        <th
                          className="col-form"
                          title="Últimos 5 partidos en orden cronológico: el más reciente está a la derecha"
                        >
                          <span className="form-col-header">
                            Racha{' '}
                            <span className="form-dir-hint ui-inline-btn">
                              <ArrowRight size={10} strokeWidth={2.4} aria-hidden="true" />
                              <span>últ.</span>
                            </span>
                          </span>
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {group.rows.map((row, rowIdx) => {
                      const tokens = parseFormTokens(row.form);
                      const liveInfo = row.liveMatch;
                      const zoneClass = row.zoneCode ? ZONE_CLASS_MAP[row.zoneCode] : '';
                      const liveRowClass = liveInfo ? 'is-live-row' : '';
                      const liveOutcomeCls = liveInfo
                        ? liveInfo.outcome === 'W'
                          ? 'is-win'
                          : liveInfo.outcome === 'L'
                          ? 'is-loss'
                          : 'is-draw'
                        : '';

                      // En tabla en vivo, reemplaza el token más antiguo para mostrar el resultado provisional al final
                      const displayTokens =
                        isLiveProjectionActive && liveInfo && tokens.length > 0
                          ? tokens.slice(-4)
                          : tokens;

                      return (
                        <tr key={row.team.id} className={`${zoneClass} ${liveRowClass}`.trim()}>
                          <td className="pos-cell">
                            <div className="pos-cell-inner">
                              <span
                                className={`pos-dot ${zoneClass}`}
                                title={row.zoneLabel ?? undefined}
                              >
                                {row.position}
                              </span>
                              {isLiveProjectionActive && row.positionDelta !== 0 && (
                                <span
                                  className={`pos-delta ${row.positionDelta > 0 ? 'is-up' : 'is-down'}`}
                                  title={
                                    row.positionDelta > 0
                                      ? `Sube ${row.positionDelta} ${
                                          row.positionDelta === 1 ? 'puesto' : 'puestos'
                                        } en vivo (oficial #${row.officialPosition})`
                                      : `Baja ${Math.abs(row.positionDelta)} ${
                                          Math.abs(row.positionDelta) === 1 ? 'puesto' : 'puestos'
                                        } en vivo (oficial #${row.officialPosition})`
                                  }
                                >
                                  {row.positionDelta > 0 ? (
                                    <>
                                      <ChevronUp size={11} strokeWidth={2.5} aria-hidden="true" />
                                      <span>{row.positionDelta}</span>
                                    </>
                                  ) : (
                                    <>
                                      <ChevronDown size={11} strokeWidth={2.5} aria-hidden="true" />
                                      <span>{Math.abs(row.positionDelta)}</span>
                                    </>
                                  )}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="col-team">
                            <div className="standing-team">
                              <StandingCrest
                                key={row.team.crestUrl ?? 'none'}
                                team={row.team}
                                eager={rowIdx < 10}
                              />
                              <div className="standing-team-text">
                                <span className="standing-team-name-row">
                                  <span className="standing-team-name" title={row.team.name}>
                                    {row.team.shortName || row.team.name}
                                  </span>
                                  {auth?.isAuthenticated && (
                                    <button
                                      type="button"
                                      className={`fav-star-btn ${
                                        auth.favoriteTeamIds.has(row.team.id) ? 'is-active' : ''
                                      }`}
                                      aria-pressed={auth.favoriteTeamIds.has(row.team.id)}
                                      aria-label={
                                        auth.favoriteTeamIds.has(row.team.id)
                                          ? `Quitar a ${row.team.name} de favoritos`
                                          : `Agregar a ${row.team.name} a favoritos`
                                      }
                                      title={
                                        auth.favoriteTeamIds.has(row.team.id)
                                          ? 'Quitar de favoritos'
                                          : 'Seguir equipo'
                                      }
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        void auth.toggleFavoriteTeam(row.team).catch(() => {});
                                      }}
                                    >
                                      <Star
                                        size={13}
                                        strokeWidth={2.2}
                                        fill={
                                          auth.favoriteTeamIds.has(row.team.id)
                                            ? 'currentColor'
                                            : 'none'
                                        }
                                        aria-hidden="true"
                                      />
                                    </button>
                                  )}
                                </span>
                                {liveInfo && (
                                  <button
                                    type="button"
                                    className={`standing-live-chip ${liveOutcomeCls}`}
                                    title={`En vivo vs ${liveInfo.opponentShortName} (${liveInfo.teamScore}-${liveInfo.opponentScore}, ${formatLiveClock(liveInfo)}) · Abrir centro del partido`}
                                    onClick={() => onSelectLiveMatch?.(liveInfo.match)}
                                  >
                                    <span className="standing-live-dot" aria-hidden="true" />
                                    <span>
                                      {liveInfo.teamScore}-{liveInfo.opponentScore}
                                    </span>
                                    <span className="standing-live-clock">
                                      {formatLiveClock(liveInfo)}
                                    </span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className={isLiveProjectionActive && liveInfo ? 'is-live-stat' : ''}>
                            {row.playedGames}
                          </td>
                          <td className="col-wdl">{row.won}</td>
                          <td className="col-wdl">{row.draw}</td>
                          <td className="col-wdl">{row.lost}</td>
                          <td
                            className={
                              row.goalDifference > 0
                                ? 'gd-pos'
                                : row.goalDifference < 0
                                ? 'gd-neg'
                                : ''
                            }
                          >
                            {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                          </td>
                          <td
                            className={`pts-cell ${
                              isLiveProjectionActive && liveInfo ? `is-live-pts ${liveOutcomeCls}` : ''
                            }`.trim()}
                            title={
                              isLiveProjectionActive && liveInfo
                                ? `Provisional en vivo: ${
                                    liveInfo.pointsDelta > 0
                                      ? `+${liveInfo.pointsDelta} pts`
                                      : '0 pts'
                                  } (${LIVE_OUTCOME_LABEL[liveInfo.outcome]} vs ${liveInfo.opponentShortName})`
                                : undefined
                            }
                          >
                            <span className="pts-val-wrap">
                              <span>{row.points}</span>
                              {isLiveProjectionActive && liveInfo && liveInfo.pointsDelta > 0 && (
                                <span className="pts-live-delta">+{liveInfo.pointsDelta}</span>
                              )}
                            </span>
                          </td>
                          {hasGroupForm && (
                            <td className="col-form">
                              {displayTokens.length > 0 ? (
                                <div
                                  className="form-pills"
                                  aria-label="Últimos partidos, más reciente a la derecha"
                                >
                                  {displayTokens.map((token, idx) => {
                                    const display = FORM_DISPLAY_MAP[token];
                                    const isLatest =
                                      !(isLiveProjectionActive && liveInfo) &&
                                      idx === displayTokens.length - 1;
                                    return (
                                      <span
                                        key={idx}
                                        className={`form-pill ${display.cls} ${
                                          isLatest ? 'is-latest' : ''
                                        }`}
                                        title={buildFormPillTitle(
                                          display.label,
                                          idx,
                                          displayTokens.length
                                        )}
                                      >
                                        {display.letter}
                                      </span>
                                    );
                                  })}
                                  {isLiveProjectionActive && liveInfo && (
                                    <span
                                      className={`form-pill ${FORM_DISPLAY_MAP[liveInfo.outcome].cls} is-live-form`}
                                      title={`En curso (provisional): ${LIVE_OUTCOME_LABEL[liveInfo.outcome]} ${liveInfo.teamScore}-${liveInfo.opponentScore} vs ${liveInfo.opponentShortName}`}
                                    >
                                      {FORM_DISPLAY_MAP[liveInfo.outcome].letter}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span
                                  className="form-empty"
                                  title="Racha disponible solo para equipos con partido en la jornada actual"
                                >
                                  Sin datos
                                </span>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function StandingCrest({ team, eager }: { team: Team; eager: boolean }) {
  return (
    <OptimizedImage
      src={team.crestUrl}
      alt=""
      size={20}
      imgClassName="standing-crest"
      fallbackClassName="standing-crest-fallback"
      fallbackText={(team.tla ?? team.shortName.slice(0, 3)).toUpperCase()}
      eager={eager}
    />
  );
}
