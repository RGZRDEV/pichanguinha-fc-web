import { useMemo, useState } from 'react';
import type { Standing, StandingZone, Team } from '../types/football';
import { OptimizedImage } from './OptimizedImage';

interface StandingsTableProps {
  standings: Standing[];
  competitionName: string;
}

interface StandingGroup {
  name: string | null;
  order: number;
  rows: Standing[];
}

type FormToken = 'W' | 'D' | 'L';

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

export function StandingsTable({ standings, competitionName }: StandingsTableProps) {
  const groups = useMemo<StandingGroup[]>(() => {
    if (standings.length === 0) return [];
    const byKey = new Map<string, StandingGroup>();

    for (const row of standings) {
      const name = row.groupName?.trim() || null;
      const order = row.groupOrder ?? 0;
      const key = `${order}::${name ?? '__SINGLE__'}`;
      const existing = byKey.get(key);
      if (existing) {
        existing.rows.push(row);
      } else {
        byKey.set(key, { name, order, rows: [row] });
      }
    }

    return Array.from(byKey.values())
      .sort((a, b) => a.order - b.order)
      .map((group) => ({
        ...group,
        rows: [...group.rows].sort((a, b) => a.position - b.position),
      }));
  }, [standings]);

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
        <span className="standings-sub">Actualización automática</span>
      </div>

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
                            Racha <span className="form-dir-hint">→ últ.</span>
                          </span>
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {group.rows.map((row, rowIdx) => {
                      const tokens = parseFormTokens(row.form);
                      const zoneClass = row.zoneCode ? ZONE_CLASS_MAP[row.zoneCode] : '';
                      return (
                        <tr key={row.team.id} className={zoneClass}>
                          <td className="pos-cell">
                            <span
                              className={`pos-dot ${zoneClass}`}
                              title={row.zoneLabel ?? undefined}
                            >
                              {row.position}
                            </span>
                          </td>
                          <td className="col-team">
                            <div className="standing-team">
                              <StandingCrest
                                key={row.team.crestUrl ?? 'none'}
                                team={row.team}
                                eager={rowIdx < 10}
                              />
                              <span className="standing-team-name" title={row.team.name}>
                                {row.team.shortName || row.team.name}
                              </span>
                            </div>
                          </td>
                          <td>{row.playedGames}</td>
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
                          <td className="pts-cell">{row.points}</td>
                          {hasGroupForm && (
                            <td className="col-form">
                              {tokens.length > 0 ? (
                                <div
                                  className="form-pills"
                                  aria-label="Últimos partidos, más reciente a la derecha"
                                >
                                  {tokens.map((token, idx) => {
                                    const display = FORM_DISPLAY_MAP[token];
                                    const isLatest = idx === tokens.length - 1;
                                    return (
                                      <span
                                        key={idx}
                                        className={`form-pill ${display.cls} ${
                                          isLatest ? 'is-latest' : ''
                                        }`}
                                        title={buildFormPillTitle(display.label, idx, tokens.length)}
                                      >
                                        {display.letter}
                                      </span>
                                    );
                                  })}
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
