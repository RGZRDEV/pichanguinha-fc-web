# Session Handoff — `pichanguinha-fc-web`

> Documento vivo de continuidad entre **MacBook (macOS)** y **PC de escritorio (Windows)**. Mantener siempre rutas relativas y sin credenciales.

## Estado Actual

- **Última actualización:** 2026-11-30 (desde Windows)
- **Rama activa:** `develop` (alineada con `main` en `v0.4.0`, rama `feat/match-center-and-stats` publicada en GitHub)
- **Último hito:** Release **`v0.4.0`** — Match Center completo (`MatchCenterModal`: 28 estadísticas agrupadas, cronología de eventos, alineaciones/formaciones y previa con `LOC`/`VIS`) + Estadísticas de Liga (`LeagueStatsPanel`: KPIs de liga, Top Goleadores y Top Asistidores) 100% responsive en desktop y móvil.

## Completado Recientemente

- **Match Center y Estadísticas de Liga (`v0.4.0`):**
  - `src/components/MatchCenterModal.tsx` + `src/components/MatchCard.tsx`: modal/bottom-sheet responsive con 4 pestañas (`Estadísticas`, `Eventos`, `Alineaciones`, `Previa`), ficha del partido (estadio/árbitro/asistencia) y cierre por `Esc`/backdrop.
  - `src/components/LeagueStatsPanel.tsx` + `src/App.tsx` + `src/App.css`: navegación `Posiciones | Estadísticas` en desktop y `Partidos | Posiciones | Estadísticas` en móvil/tablet, KPIs de liga (`Mejor ataque`, `Mejor defensa`, `Mejor rendimiento PPG`) y rankings `⚽ Goleadores | 🎯 Asistidores` cargados bajo demanda.
  - `src/types/football.ts` + `src/services/api.ts`: contratos y clientes tipados para `/matches/{id}/details` y `/competitions/{code}/leaders`.
- **Tablas multi-grupo, zonas, optimización de escudos y skeletons (`v0.3.0`):**
  - `src/components/StandingsTable.tsx` + `src/types/football.ts`: pestañas por conferencia/zona/grupo, leyenda de clasificación/descenso arriba de la tabla, indicador visual por `zoneCode`, columna `Racha → últ.` (`G/E/P`, más reciente resaltado a la derecha, `"Sin datos"` si falta, ocultamiento por grupo sin datos).
  - `src/utils/imageUrl.ts` + `src/components/OptimizedImage.tsx` + `index.html`: `preconnect` a `a.espncdn.com`, redimensionamiento a 48–64px (~5 KB vs ~36 KB), fallback encadenado y fade-in con micro-skeleton.
  - `src/components/DashboardSkeleton.tsx` + `src/App.tsx` + `src/App.css`: `MatchesSkeleton`, `StandingsSkeleton` y `SidebarLeaguesSkeleton` con soporte `prefers-reduced-motion`.
- **Resiliencia P0 del Frontend y fix P1 de refs en `useLiveStream` (`v0.2.0`):**
  - `src/services/api.ts`: agregado `AbortController` con timeout por defecto (`12s`) y soporte de `signal` externo en todos los endpoints; clase `ApiError` con parseo RFC 7807 `ProblemDetail` (`title`/`detail`/`message`) para no perder mensajes de error en HTTP/2.
  - `src/hooks/useLiveStream.ts`: corregida mutación de refs durante el render (movida a `useEffect`); detección de `EventSource.CLOSED` (429/400/CORS) con reconexión por backoff exponencial + jitter; fallback polling periódico (`20s`, pausado en pestañas ocultas) cuando SSE cae o no recupera tras 10s; resync automático vía `onReconnect` al volver de `reconnecting`/`fallback` → `connected`; reacción a eventos `online` y `visibilitychange`; exposición de `reconnectNow`.
  - `src/App.tsx`: eliminada *race condition* REST vs SSE mediante merge basado en timestamps SSE (`sseMatchUpdatedAtRef`/`sseStandingsUpdatedAtRef`) y `lastSyncedAt`; carga inicial reducida de 12+ requests secuenciales a 3 requests paralelos (`/health`, `/competitions`, `/matches/live`) + carga prioritaria de la liga activa y carga bajo demanda de otras ligas usando `Promise.allSettled`; limpieza de partidos en vivo obsoletos tras desconexión; detección de cambio de marcador desacoplada de updaters de `setState`; banner de error con botón **Reintentar**.
  - `src/components/ErrorBoundary.tsx` + `src/main.tsx`: `ErrorBoundary` envolviendo la aplicación con opciones de reintento y recarga.
  - `src/components/LiveTickerBar.tsx`, `src/components/LeagueSidebar.tsx`, `src/App.css`: soporte visual del estado `fallback` (`Polling respaldo` / `Respaldo`), estilos para botón de reintento y pantalla de `ErrorBoundary`.
  - Verificado con `npm.cmd run build` (`tsc -b && vite build`) en verde.
- **UX Móvil y Navegación Dinámica en Vivo** (commit `0079ebb`):
  - Layout de 2 filas en `MatchCard`, navegación sticky horizontal de ligas, barra `LiveNowStrip`, filtros rápidos y pestañas `Partidos | Posiciones` en móvil.

## Pendientes Priorizados (Backlog Técnico)

### P0 — Críticos
- *(Completados en esta iteración.)*

### P1 — Altos
- *(Todos los ítems P1 previos fueron completados entre las iteraciones de UX móvil y Resiliencia P0.)*

### P2 — Calidad, Accesibilidad y Seguridad
- Configurar ESLint (`typescript-eslint`, `eslint-plugin-react-hooks`), Vitest + React Testing Library y GitHub Actions CI.
- Mejorar accesibilidad (`aria-current`, `aria-expanded`, `aria-live`, `:focus-visible`, `prefers-reduced-motion`).
- Añadir `Content-Security-Policy` y `Permissions-Policy` en `vercel.json`.

## Decisiones Técnicas Vigentes

- No sincronizar `~/.gemini/antigravity-cli` vía nube entre macOS y Windows (SQLite WAL + rutas absolutas); toda la continuidad vive en Git (`AGENTS.md` + `docs/HANDOFF.md`).
- Mantener el bundle mínimo sin librerías pesadas innecesarias salvo herramientas de calidad en `devDependencies`.
- Carga inicial priorizada (`/health`, `/competitions`, `/matches/live` + liga activa) y carga bajo demanda al cambiar de liga para reducir tráfico y presión sobre rate limits.

## Próximo Paso Exacto al Retomar (en Windows o macOS)

1. Revisar cambios locales (`git diff`), probar flujo en vivo/reconexión contra el backend local (`docker compose up -d` + `.\gradlew.bat bootRun`) y hacer commit en `develop`.
2. Decidir si continuar con **P2 del Frontend** (ESLint + Vitest + CI + CSP/a11y) o pasar a **Hardening P0 del Backend** (`pichanguinha-fc`).
