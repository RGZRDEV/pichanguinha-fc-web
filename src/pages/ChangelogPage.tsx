import { useEffect, useMemo, useState } from 'react';
import { AppPageLayout } from '../components/layout/AppPageLayout';
import {
  CATEGORY_META,
  COMPONENT_META,
  RELEASES,
  type ChangeCategory,
  type ReleaseComponent,
} from '../data/releases';
import { footballApi } from '../services/api';
import { getAuthHealth } from '../services/authApi';
import type { AuthHealthStatus } from '../types/auth';
import type { HealthStatus } from '../types/football';

type ComponentFilter = 'all' | ReleaseComponent;
type CategoryFilter = 'all' | ChangeCategory;

const DATE_FORMATTER = new Intl.DateTimeFormat('es-CL', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function formatReleaseDate(isoDate: string): string {
  const parsed = Date.parse(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed)) return isoDate;
  return DATE_FORMATTER.format(parsed);
}

export function ChangelogPage() {
  const [componentFilter, setComponentFilter] = useState<ComponentFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [apiHealth, setApiHealth] = useState<HealthStatus | null>(null);
  const [authHealth, setAuthHealth] = useState<AuthHealthStatus | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    footballApi
      .getHealth({ signal: controller.signal, timeoutMs: 5_000 })
      .then((res) => {
        if (!controller.signal.aborted) {
          setApiHealth(res);
        }
      })
      .catch(() => {
        // Mantiene respaldo visual sin interrumpir la vista de novedades
      });

    getAuthHealth(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted && res) {
          setAuthHealth(res);
        }
      })
      .catch(() => {
        // Mantiene respaldo visual sin interrumpir la vista de novedades
      });

    return () => controller.abort();
  }, []);

  const countsByComponent = useMemo(() => {
    const counts: Record<ComponentFilter, number> = {
      all: RELEASES.length,
      web: 0,
      api: 0,
      auth: 0,
    };
    for (const rel of RELEASES) {
      counts[rel.component] += 1;
    }
    return counts;
  }, []);

  const filteredReleases = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return RELEASES.flatMap((release) => {
      if (componentFilter !== 'all' && release.component !== componentFilter) {
        return [];
      }

      const matchingChanges =
        categoryFilter === 'all'
          ? release.changes
          : release.changes.filter((change) => change.category === categoryFilter);

      if (matchingChanges.length === 0) {
        return [];
      }

      if (normalizedQuery.length > 0) {
        const compLabel = COMPONENT_META[release.component].label.toLowerCase();
        const haystack = [
          release.version,
          `v${release.version}`,
          release.title,
          release.summary,
          compLabel,
          ...matchingChanges.map((c) => c.text),
        ]
          .join(' ')
          .toLowerCase();

        if (!haystack.includes(normalizedQuery)) {
          return [];
        }
      }

      return [{ ...release, changes: matchingChanges }];
    });
  }, [categoryFilter, componentFilter, searchQuery]);

  const hasActiveFilters =
    componentFilter !== 'all' || categoryFilter !== 'all' || searchQuery.trim().length > 0;

  const resetFilters = () => {
    setComponentFilter('all');
    setCategoryFilter('all');
    setSearchQuery('');
  };

  const componentOptions: { key: ComponentFilter; label: string }[] = [
    { key: 'all', label: 'Todos' },
    { key: 'web', label: COMPONENT_META.web.shortLabel },
    { key: 'api', label: COMPONENT_META.api.shortLabel },
    { key: 'auth', label: COMPONENT_META.auth.shortLabel },
  ];

  const categoryOptions: { key: CategoryFilter; label: string }[] = [
    { key: 'all', label: 'Todos los cambios' },
    { key: 'added', label: CATEGORY_META.added.label },
    { key: 'changed', label: CATEGORY_META.changed.label },
    { key: 'fixed', label: CATEGORY_META.fixed.label },
    { key: 'docs', label: CATEGORY_META.docs.label },
  ];

  return (
    <AppPageLayout
      title="Historial de versiones y novedades"
      subtitle="Sigue todas las mejoras, nuevas funciones y correcciones lanzadas en el ecosistema Pichanguinha FC."
    >
      <section className="changelog-live-grid" aria-label="Versiones desplegadas en vivo">
        <article className="changelog-live-card is-web">
          <div className="changelog-live-head">
            <span className="comp-badge is-web">{COMPONENT_META.web.label}</span>
            <span className="live-status-pill is-online">En línea</span>
          </div>
          <strong className="changelog-live-version">v{__APP_VERSION__}</strong>
          <p className="changelog-live-meta">
            {COMPONENT_META.web.repoName} · Activa en este navegador
          </p>
        </article>

        <article className="changelog-live-card is-api">
          <div className="changelog-live-head">
            <span className="comp-badge is-api">{COMPONENT_META.api.label}</span>
            <span className={`live-status-pill ${apiHealth ? 'is-online' : 'is-fallback'}`}>
              {apiHealth ? 'En línea' : 'Referencia'}
            </span>
          </div>
          <strong className="changelog-live-version">
            {apiHealth?.version
              ? `v${apiHealth.version}`
              : `v${COMPONENT_META.api.fallbackVersion} (referencia)`}
          </strong>
          <p className="changelog-live-meta">
            {COMPONENT_META.api.repoName}
            {apiHealth?.provider ? ` · Fuente ${apiHealth.provider}` : ' · REST + SSE en vivo'}
          </p>
        </article>

        <article className="changelog-live-card is-auth">
          <div className="changelog-live-head">
            <span className="comp-badge is-auth">{COMPONENT_META.auth.label}</span>
            <span className={`live-status-pill ${authHealth ? 'is-online' : 'is-fallback'}`}>
              {authHealth ? 'En línea' : 'Referencia'}
            </span>
          </div>
          <strong className="changelog-live-version">
            {authHealth?.version
              ? `v${authHealth.version}`
              : `v${COMPONENT_META.auth.fallbackVersion} (referencia)`}
          </strong>
          <p className="changelog-live-meta">
            {COMPONENT_META.auth.repoName}
            {authHealth?.algorithm
              ? ` · ${authHealth.algorithm} / JWKS`
              : ' · Argon2id + RS256 + 2FA'}
          </p>
        </article>
      </section>

      <section className="info-panel changelog-controls" aria-label="Filtrar historial de versiones">
        <div className="changelog-search-row">
          <label htmlFor="changelog-search" className="sr-only">
            Buscar en historial de versiones
          </label>
          <input
            id="changelog-search"
            type="search"
            className="changelog-search-input"
            placeholder="Buscar por versión o funcionalidad (ej. 2FA, SSE, favoritos, Swagger)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {hasActiveFilters && (
            <button type="button" className="account-btn subtle" onClick={resetFilters}>
              Restablecer filtros
            </button>
          )}
        </div>

        <div className="changelog-filter-rows">
          <div className="changelog-filter-row" role="group" aria-label="Filtrar por servicio">
            {componentOptions.map((opt) => (
              <button
                key={opt.key}
                type="button"
                className={`filter-chip ${componentFilter === opt.key ? 'active' : ''}`}
                aria-pressed={componentFilter === opt.key}
                onClick={() => setComponentFilter(opt.key)}
              >
                <span>{opt.label}</span>
                <span className="chip-count">{countsByComponent[opt.key]}</span>
              </button>
            ))}
          </div>

          <div
            className="changelog-filter-row"
            role="group"
            aria-label="Filtrar por tipo de cambio"
          >
            {categoryOptions.map((opt) => (
              <button
                key={opt.key}
                type="button"
                className={`filter-chip ${categoryFilter === opt.key ? 'active' : ''}`}
                aria-pressed={categoryFilter === opt.key}
                onClick={() => setCategoryFilter(opt.key)}
              >
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="changelog-results-count">
          Mostrando <strong>{filteredReleases.length}</strong> de{' '}
          <strong>{RELEASES.length}</strong> lanzamientos
        </p>
      </section>

      {filteredReleases.length === 0 ? (
        <div className="info-panel changelog-empty">
          <p>No encontramos versiones que coincidan con los filtros seleccionados.</p>
          <button type="button" className="account-btn primary" onClick={resetFilters}>
            Restablecer filtros
          </button>
        </div>
      ) : (
        <ol className="changelog-timeline">
          {filteredReleases.map((release) => (
            <li key={release.id} className="info-panel changelog-card">
              <div className="changelog-card-head">
                <div className="changelog-card-badges">
                  <span className={`comp-badge is-${release.component}`}>
                    {COMPONENT_META[release.component].label}
                  </span>
                  <span className="version-pill">v{release.version}</span>
                  {release.isLatestForComponent && (
                    <span className="latest-pill">Última</span>
                  )}
                </div>
                <time dateTime={release.date} className="changelog-date">
                  {formatReleaseDate(release.date)}
                </time>
              </div>

              <h3 className="changelog-title">{release.title}</h3>
              <p className="changelog-summary">{release.summary}</p>

              <ul className="changelog-change-list">
                {release.changes.map((change, idx) => (
                  <li key={`${release.id}-${idx}`} className="changelog-change-item">
                    <span className={`change-badge is-${change.category}`}>
                      {CATEGORY_META[change.category].label}
                    </span>
                    <span>{change.text}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </AppPageLayout>
  );
}

export default ChangelogPage;
