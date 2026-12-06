# Session Handoff — `pichanguinha-fc-web`

> Documento vivo de continuidad entre **MacBook (macOS)** y **PC de escritorio (Windows)**. Mantener siempre rutas relativas y sin credenciales.

## Estado Actual

- **Última actualización:** 2026-12-06 (desde macOS)
- **Estado de Git:**
  - Rama activa: `develop` (sincronizada con `origin/develop` y `main`)
  - Última release estable en `main`: **`v0.6.0`**
  - Ramas publicadas en GitHub: `feat/standings-groups-zones`, `feat/match-center-and-stats`, `feat/modal-ux-and-live-standings`, `fix/frontend-p2-quality-security`, `fix/live-standings-double-count`, `chore/api-football-csp-support`, `feat/relative-match-kickoff-labels`, `fix/live-match-events-refresh`, `feat/react-router-architecture`
- **Último hito:** Release **`v0.6.0`** desplegada a `main` completando la **Fase 1** del plan de 3 repositorios: integración de React Router v7 (`/`, `/en-vivo`, `/liga/:code`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/favoritos`, `/perfil`, `/admin/usuarios`), `AuthContext`, `authApi` y `RouteGuards` (`26/26` tests en verde).

## Completado Recientemente

- **`v0.6.0` — Arquitectura React Router v7 + Base de Sesiones Persistentes (`feat/react-router-architecture`):**
  - `src/routes/AppRoutes.tsx`, `src/routes/paths.ts`, `src/pages/DashboardPage.tsx` y páginas de cuenta lazy-loaded (`LoginPage`, `RegisterPage`, `ForgotPasswordPage`, `ResetPasswordPage`, `FavoritesPage`, `ProfilePage`, `AdminUsersPage`, `NotFoundPage`).
  - `src/context/AuthContext.tsx`, `src/services/authApi.ts`, `src/components/auth/RouteGuards.tsx`, `src/components/layout/AccountNav.tsx` y `AppPageLayout.tsx`.
  - `src/routes/AppRoutes.test.tsx`: cobertura completa de rutas y guards (`npm run lint`, `26/26` tests y `npm run build` ✅).
- **`v0.5.5` — Auto-refresco silencioso de eventos en Centro del Partido (`fix/live-match-events-refresh`):**
  - `src/components/MatchCenterModal.tsx` + `src/types/football.ts`: recarga silenciosa al cambiar marcador/estado, polling cada 30 s en vivo, reintento automático cada 10 s si `homeScore + awayScore` supera los eventos de gol registrados, y mapeo de `MISSED_PENALTY`.
  - `src/components/MatchCenterModal.test.tsx`: pruebas de refresco al cambiar marcador preservando pestaña `Eventos` y renderizado de `MISSED_PENALTY` (`npm run lint`, `19/19` tests y `npm run build` ✅).
- **`v0.5.4` — Etiquetas relativas de inicio de partido (`feat/relative-match-kickoff-labels`):**
  - `src/utils/matchSchedule.ts` + `src/hooks/useNowTick.ts` + integración en `App.tsx`, `MatchCard.tsx`, `MatchCenterModal.tsx` y `App.css`.
  - Cobertura unitaria y de componente en `matchSchedule.test.ts` y `MatchCard.test.tsx` (`npm run lint`, `17/17` tests y `npm run build` ✅).
- **`v0.5.3` — Soporte CSP para escudos de API-Football (`chore/api-football-csp-support`):**
  - `vercel.json`: agregados `https://media.api-sports.io` y `https://*.api-sports.io` en `Content-Security-Policy: img-src`.
  - `src/utils/liveStandings.test.ts`: verificación de proyección en vivo para `api-football` (`npm run lint`, `8/8` tests y `npm run build` ✅).
- **`v0.5.2` — Corrección de doble conteo en tabla en vivo con `football-data-org` (`fix/live-standings-double-count`):**
  - `src/utils/liveStandings.ts` + `StandingsTable.tsx` + `App.tsx`: detección por proveedor y `updatedAt >= utcDate`.
- **Planificación de Rutas React Router + Módulo de Usuarios/Auth (`docs/plans/auth-accounts-plan.md`):**
  - Arquitectura multi-página (`/`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/favoritos`, `/perfil`, `/admin/usuarios`) con `AuthContext`, JWT + Refresh `HttpOnly`, 2FA QR en cliente, roles y favoritos.

## En Progreso / Pendientes Priorizados

### P0 — Próximo Hito Funcional (Fase 2 en `pichanguinha-auth`)
- **Microservicio de Identidad y Sesiones (`pichanguinha-auth`, rama `feat/auth-service-core`):**
  - Plan completo de 3 repositorios en `docs/plans/auth-accounts-plan.md`.
  - Próximo objetivo: levantar `pichanguinha-auth` (Java 25 + Spring Boot 4.2 + Flyway `V1` + `Argon2id` + JWT `RS256`/JWKS + cookie `HttpOnly; SameSite=Lax`) y luego conectar `VITE_AUTH_API_BASE_URL` y el proxy `/auth-api/:path*` en `vercel.json` (Fase 3).

## Decisiones Técnicas Vigentes

- **Flujo Git obligatorio:** cada nueva feature/fix se desarrolla en una rama descriptiva (`feat/*`, `fix/*`) creada desde `develop`, se publica en GitHub (`git push -u origin ...`), luego se integra con `--no-ff` a `develop` y finalmente con `--no-ff` a `main` + tag SemVer anotado.
- **Versionado independiente:** SemVer `MAJOR.MINOR.PATCH` propio del frontend en `package.json` / `package-lock.json` + `CHANGELOG.md` + pie discreto en `LeagueSidebar`.
- **Verificación automatizada:** `npm run lint`, `npm run test` y `npm run build` corren tanto en local como en GitHub Actions CI.
- No sincronizar `~/.gemini/antigravity-cli` vía nube entre macOS y Windows; toda la continuidad vive en Git (`AGENTS.md` + `docs/HANDOFF.md` + `docs/plans/`).

## Próximo Paso Exacto al Retomar (en macOS o Windows)

1. Revisar `docs/plans/auth-accounts-plan.md` y pasar al repositorio hermano `../pichanguinha-auth` (rama `feat/auth-service-core`) para ejecutar la **Fase 2**.
2. Una vez publicado `pichanguinha-auth`, retomar aquí la **Fase 3** (configurar `vercel.json` con `/auth-api/:path*` y conectar gestión de perfil, sesiones activas y administración de usuarios).
