# Session Handoff — `pichanguinha-fc-web`

> Documento vivo de continuidad entre **MacBook (macOS)** y **PC de escritorio (Windows)**. Mantener siempre rutas relativas y sin credenciales.

## Estado Actual

- **Última actualización:** 2026-11-30 (desde Windows)
- **Rama activa:** `develop` (versión `0.2.0` commiteada tras code review)
- **Último hito:** Resiliencia P0 + ajustes de code review + versionado independiente `v0.2.0` (`package.json`, `CHANGELOG.md`, pie discreto de versión en `LeagueSidebar` vía `__APP_VERSION__` y versión API desde `/api/v1/health`).

## Completado Recientemente

- **Resiliencia P0 del Frontend y fix P1 de refs en `useLiveStream`:**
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
