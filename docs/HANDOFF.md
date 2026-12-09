# Session Handoff — `pichanguinha-fc-web`

> Documento vivo de continuidad entre **MacBook (macOS)** y **PC de escritorio (Windows)**. Mantener siempre rutas relativas y sin credenciales.

## Estado Actual

- **Última actualización:** 2026-12-09 (desde macOS)
- **Estado de Git:**
  - Rama activa: `develop` (sincronizada con `origin/develop` y `main`)
  - Última release estable en `main`: **`v0.11.0`**
  - Ramas publicadas en GitHub: `feat/standings-groups-zones`, `feat/match-center-and-stats`, `feat/modal-ux-and-live-standings`, `fix/frontend-p2-quality-security`, `fix/live-standings-double-count`, `chore/api-football-csp-support`, `feat/relative-match-kickoff-labels`, `fix/live-match-events-refresh`, `feat/react-router-architecture`, `feat/auth-ui-integration`, `feat/favorites-integration`, `feat/recovery-and-2fa-ui`, `chore/custom-domain-csp`, `docs/environments-and-readme`, `docs/didactic-onboarding`, `feat/changelog-page`, `feat/ui-reorg-theme-toasts`
- **Entornos en vivo:**
  - Producción (`main`): `https://www.pichanguinha.dev` (`pichanguinha.dev` → `308`) conectado a `https://api.pichanguinha.dev` y `https://auth.pichanguinha.dev`
- **Último hito:** Release **`v0.11.0`** implementando Modo Día Soft Slate / Nocturno, Sidebar contraíble (`270px ↔ 76px`), Drawer móvil derecha→izquierda, Toasts de alta visibilidad (Dorado + escudo en goles favoritos / Cian en acciones), `AppFooter` con los 3 repositorios GitHub y correcciones responsive en recuperación de contraseña, sesiones activas, panel admin y `/novedades`.

## Completado Recientemente

- **`v0.11.0` — Modo Día Soft Slate, Drawer móvil derecha→izquierda, Toasts, Footer y responsividad total (`feat/ui-reorg-theme-toasts`):**
  - `ThemeContext`, `ThemeToggle`, `ToastContext`, `ToastViewport`, `AppFooter`, `LeagueSidebar` contraíble, `AccountNav` con Drawer móvil, fix de `ResetPasswordPage`, tarjetas móviles en `ProfilePage` (sesiones) y `AdminUsersPage`, y unificación visual de `ChangelogPage`.
- **`v0.10.0` — Apartado público de Novedades e Historial de Versiones (`feat/changelog-page`):**
  - `src/pages/ChangelogPage.tsx`, `src/data/releases.ts`, `getAuthHealth` y accesos desde sidebar/topbar/layout + tests en `ChangelogPage.test.tsx` y `AppRoutes.test.tsx`.
- **`v0.9.3` — Guía principal y onboarding multi-dispositivo (`docs/didactic-onboarding`):**
  - Reescritura didáctica de `README.md` (arquitectura 3 repos, rutas SPA, levantamiento paso a paso macOS/Windows, seguridad `VITE_*`, ambientes, troubleshooting), actualización de `.env.example` y `docs/ENVIRONMENTS.md`.
- **`v0.9.2` — Documentación integral y entornos (`docs/environments-and-readme`):**
  - Actualizados `README.md`, `DEPLOY.md` y creado `docs/ENVIRONMENTS.md` (`npm run lint`, `33/33` tests y `npm run build` ✅).
- **`v0.9.1` — CSP para dominio propio (`chore/custom-domain-csp`):**
  - `vercel.json`: agregado `https://*.pichanguinha.dev` en `connect-src`.
- **`v0.9.0` — Recuperación de contraseña y 2FA TOTP (`feat/recovery-and-2fa-ui`):**
  - `src/pages/ProfilePage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/ResetPasswordPage.tsx`, `src/services/authApi.ts`, `src/types/auth.ts`: flujo completo de activación/desactivación 2FA, QR en cliente, códigos de respaldo y validación en login (`npm run lint`, `33/33` tests y `npm run build` ✅).
- **`v0.8.0` — Integración de Favoritos y botones `★` (`feat/favorites-integration`):**
  - `src/services/api.ts` + `src/context/AuthContext.tsx`: endpoints `/teams` y `/me/favorites/**` con Bearer JWT RS256, retry tras refresh `401` y actualización optimista en `toggleFavoriteTeam`.
  - `src/pages/FavoritesPage.tsx`, `src/components/StandingsTable.tsx`, `src/components/MatchCenterModal.tsx`: vista completa de favoritos y botones `★` visibles con sesión activa (`npm run lint`, `31/31` tests y `npm run build` ✅).
- **`v0.7.0` — Integración UI de Perfil, Sesiones Activas y Administración (`feat/auth-ui-integration`):**
  - `src/services/authApi.ts`, `src/types/auth.ts`, `src/context/AuthContext.tsx`: endpoints `/v1/me/**`, `/v1/admin/users/**`, `/v1/auth/logout-all` y actualización inmediata de perfil.
  - `src/pages/ProfilePage.tsx`, `src/pages/AdminUsersPage.tsx` y estilos en `src/App.css`.
  - Cobertura de pruebas en `authApi.test.ts`, `ProfilePage.test.tsx` y `AdminUsersPage.test.tsx` (`npm run lint`, `30/30` tests y `npm run build` ✅).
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

### P0 — Próximo Hito (Despliegue de `pichanguinha-auth` en Producción)
- **Despliegue en Railway + Proxy en Vercel:**
  - Desplegar `RGZRDEV/pichanguinha-auth` en Railway con PostgreSQL aislado y variables estáticas (`APP_JWT_PRIVATE_KEY_PEM`, `APP_TOTP_ENCRYPTION_KEY`, `APP_MAIL_PROVIDER=resend` + `APP_MAIL_RESEND_API_KEY`).
  - Configurar `APP_AUTH_JWKS_URL` en `pichanguinha-fc` (Railway) y añadir en `vercel.json` (antes de `/(.*) -> /index.html`):
    ```json
    { "source": "/auth-api/:path*", "destination": "https://<tu-pichanguinha-auth>.up.railway.app/api/:path*" }
    ```
    junto a `VITE_AUTH_API_BASE_URL=/auth-api` en Vercel.

## Decisiones Técnicas Vigentes

- **Flujo Git obligatorio:** cada nueva feature/fix se desarrolla en una rama descriptiva (`feat/*`, `fix/*`) creada desde `develop`, se publica en GitHub (`git push -u origin ...`), luego se integra con `--no-ff` a `develop` y finalmente con `--no-ff` a `main` + tag SemVer anotado.
- **Versionado independiente:** SemVer `MAJOR.MINOR.PATCH` propio del frontend en `package.json` / `package-lock.json` + `CHANGELOG.md` + pie discreto en `LeagueSidebar`.
- **Verificación automatizada:** `npm run lint`, `npm run test` y `npm run build` corren tanto en local como en GitHub Actions CI.
- No sincronizar `~/.gemini/antigravity-cli` vía nube entre macOS y Windows; toda la continuidad vive en Git (`AGENTS.md` + `docs/HANDOFF.md` + `docs/plans/`).

## Próximo Paso Exacto al Retomar (en macOS o Windows)

1. Pasar a `../pichanguinha-fc` (rama `feat/jwt-resource-server-favorites`) para ejecutar la **Fase 4** (validación JWKS + `user_favorite_teams`).
2. Conectar luego `FavoritesPage` y estrellas `★` en `StandingsTable` y `MatchCenterModal`, y finalizar con **Fase 5** (2FA TOTP QR + recuperación de contraseña).
