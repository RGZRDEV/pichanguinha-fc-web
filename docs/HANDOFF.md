# Session Handoff — `pichanguinha-fc-web`

> Documento vivo de continuidad entre **MacBook (macOS)** y **PC de escritorio (Windows)**. Mantener siempre rutas relativas y sin credenciales.

## Estado Actual

- **Última actualización:** 2026-11-30 (desde Windows)
- **Estado de Git:**
  - Rama activa: `develop` (sincronizada con `origin/develop`)
  - Última release estable en `main`: **`v0.4.0`** (`3621e0c` en `main`, `3247164` en `develop`)
  - Ramas de feature publicadas en GitHub: `feat/standings-groups-zones`, `feat/match-center-and-stats`
- **Último hito:** Release **`v0.4.0`** desplegada a `main` — Match Center completo (`MatchCenterModal`) + Estadísticas de Liga (`LeagueStatsPanel`) 100% responsive en desktop y móvil.

## Completado Recientemente

- **`v0.4.0` — Match Center y Estadísticas de Liga (`feat/match-center-and-stats`):**
  - `src/components/MatchCenterModal.tsx` + `src/components/MatchCard.tsx`: modal en desktop y bottom-sheet en móvil con 4 pestañas (`Estadísticas` en 4 categorías / 28 métricas, `Eventos` con timeline local/visita, `Alineaciones` con formación táctica y selector móvil, y `Previa` con comparativa en tabla y últimos 5 usando badges `LOC`/`VIS`, competición y marcador propio primero), ficha de estadio/árbitro/asistencia y cierre por `Esc`/backdrop.
  - `src/components/LeagueStatsPanel.tsx` + `src/App.tsx` + `src/App.css`: pestañas `Posiciones | Estadísticas` en desktop y `Partidos | Posiciones | Estadísticas` en móvil/tablet con carga bajo demanda, tarjetas KPI (`Mejor ataque`, `Mejor defensa`, `Mejor rendimiento PPG`) y rankings `⚽ Goleadores | 🎯 Asistidores`.
  - `src/types/football.ts` + `src/services/api.ts`: tipos y clientes tipados para `/matches/{id}/details` y `/competitions/{code}/leaders`.
- **`v0.3.0` — Tablas multi-grupo, zonas, optimización de escudos y skeletons (`feat/standings-groups-zones`):**
  - `src/components/StandingsTable.tsx`: pestañas por conferencia/zona/grupo (`MLS`, `ARG`, `CLI`), leyenda de colores en la cabecera, indicador visual semántico por `zoneCode`, columna `Racha → últ.` (`G/E/P`, más reciente resaltado a la derecha, `"Sin datos"` cuando falta y ocultamiento por grupo sin datos).
  - `src/utils/imageUrl.ts` + `src/components/OptimizedImage.tsx` + `index.html`: `preconnect` a `a.espncdn.com`, redimensionamiento vía ESPN CDN combiner (~85% menos peso), fallback encadenado y fade-in con micro-skeleton.
  - `src/components/DashboardSkeleton.tsx`: `MatchesSkeleton`, `StandingsSkeleton` y `SidebarLeaguesSkeleton` respetando `prefers-reduced-motion`.
- **`v0.2.0` — Resiliencia P0 y versionado independiente:**
  - `src/services/api.ts` (`AbortController` 12s + parseo RFC 7807 `ApiError`), `src/hooks/useLiveStream.ts` (`EventSource.CLOSED` + backoff exponencial + fallback polling 20s + resync al reconectar), `src/App.tsx` (carga priorizada con `Promise.allSettled` sin *race condition* REST vs SSE + botón Reintentar), `src/components/ErrorBoundary.tsx` y versión visible (`v0.4.0` / `API v0.4.0`) en `LeagueSidebar.tsx`.

## Pendientes Priorizados (Backlog Técnico)

### Próximo Hito Funcional
- **Cuentas de usuario, registro e inicio de sesión (Auth UI):**
  - Crear nueva rama `feat/auth-accounts` desde `develop` en paralelo con el backend.
  - Formularios de registro/login, manejo de sesión (`AuthContext` + interceptor/headers o cookies `HttpOnly`), perfil de usuario y ligas/equipos favoritos.

### P2 — Calidad, Accesibilidad y Seguridad
- Configurar ESLint (`typescript-eslint`, `eslint-plugin-react-hooks`), Vitest + React Testing Library y GitHub Actions CI.
- Revisar accesibilidad adicional (`aria-live` para goles en vivo, manejo de foco al abrir/cerrar `MatchCenterModal`).
- Añadir `Content-Security-Policy` y `Permissions-Policy` en `vercel.json` (asegurando permitir `a.espncdn.com`, `fonts.googleapis.com`, `fonts.gstatic.com` y la API de Railway).

## Decisiones Técnicas Vigentes

- **Flujo Git obligatorio:** cada nueva feature se desarrolla en una rama descriptiva `feat/<nombre-feature>` creada desde `develop`, se publica en GitHub (`git push -u origin feat/...`), luego se integra con `--no-ff` a `develop` y finalmente con `--no-ff` a `main` + tag SemVer anotado.
- **Versionado independiente:** SemVer `MAJOR.MINOR.PATCH` propio del frontend en `package.json` / `package-lock.json` + `CHANGELOG.md` + pie discreto en `LeagueSidebar`.
- No sincronizar `~/.gemini/antigravity-cli` vía nube entre macOS y Windows; toda la continuidad vive en Git (`AGENTS.md` + `docs/HANDOFF.md`).

## Próximo Paso Exacto al Retomar (en macOS)

1. Sincronizar local en macOS y verificar build:
   ```bash
   git checkout develop && git pull origin develop
   npm ci && npm run build
   ```
2. Planificar (`/plan`) e iniciar el módulo de **cuentas, registro e inicio de sesión** en una nueva rama `feat/auth-accounts` desde `develop` (en coordinación con el backend `pichanguinha-fc`).
