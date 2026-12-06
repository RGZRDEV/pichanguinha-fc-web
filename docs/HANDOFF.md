# Session Handoff — `pichanguinha-fc-web`

> Documento vivo de continuidad entre **MacBook (macOS)** y **PC de escritorio (Windows)**. Mantener siempre rutas relativas y sin credenciales.

## Estado Actual

- **Última actualización:** 2026-12-06 (desde macOS)
- **Estado de Git:**
  - Rama activa: `develop` (sincronizada con `origin/develop` y `main`)
  - Última release estable en `main`: **`v0.5.5`**
  - Ramas publicadas en GitHub: `feat/standings-groups-zones`, `feat/match-center-and-stats`, `feat/modal-ux-and-live-standings`, `fix/frontend-p2-quality-security`, `fix/live-standings-double-count`, `chore/api-football-csp-support`, `feat/relative-match-kickoff-labels`, `fix/live-match-events-refresh`
- **Último hito:** Release **`v0.5.5`** desplegada a `main` corrigiendo el auto-refresco silencioso de eventos en `MatchCenterModal` ante cambios de marcador/estado por SSE (sin perder la pestaña `Eventos`), reintento automático si faltan goles y soporte para `MISSED_PENALTY` (`19/19` tests en verde).

## Completado Recientemente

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

### P0 — Próximo Hito Funcional (Plan Listo, Pendiente de Aprobación)
- **Rutas React Router + Cuentas de usuario, Auth (JWT + 2FA + Recovery), perfil, roles y favoritos (`feat/auth-accounts` desde `develop`):**
  - Plan completo en `docs/plans/auth-accounts-plan.md`.
  - **3 decisiones pendientes de confirmar al retomar:**
    1. Proxy REST `/api/:path*` → Railway en `vercel.json` para cookies `HttpOnly` `SameSite=Lax` (manteniendo SSE directo a Railway).
    2. Proveedor de email para recuperación en producción (`LoggingEmailSender` en local + **Resend** por HTTPS en Railway vs SMTP).
    3. Ritmo de entrega: 3 fases seguidas en `feat/auth-accounts` vs entrega/prueba fase por fase.

## Decisiones Técnicas Vigentes

- **Flujo Git obligatorio:** cada nueva feature/fix se desarrolla en una rama descriptiva (`feat/*`, `fix/*`) creada desde `develop`, se publica en GitHub (`git push -u origin ...`), luego se integra con `--no-ff` a `develop` y finalmente con `--no-ff` a `main` + tag SemVer anotado.
- **Versionado independiente:** SemVer `MAJOR.MINOR.PATCH` propio del frontend en `package.json` / `package-lock.json` + `CHANGELOG.md` + pie discreto en `LeagueSidebar`.
- **Verificación automatizada:** `npm run lint`, `npm run test` y `npm run build` corren tanto en local como en GitHub Actions CI.
- No sincronizar `~/.gemini/antigravity-cli` vía nube entre macOS y Windows; toda la continuidad vive en Git (`AGENTS.md` + `docs/HANDOFF.md` + `docs/plans/`).

## Próximo Paso Exacto al Retomar (en macOS o Windows)

1. Sincronizar `develop`, instalar dependencias actualizadas (ESLint/Vitest) y revisar el plan:
   ```bash
   git checkout develop && git pull origin develop
   npm ci && npm run lint && npm run test && npm run build
   ```
   Leer `docs/plans/auth-accounts-plan.md`.
2. Confirmar las **3 decisiones abiertas** del plan (proxy `vercel.json`, proveedor email Resend/SMTP, y entrega en 3 fases seguidas vs paso a paso).
3. Crear rama `feat/auth-accounts` desde `develop` en ambos repositorios (`pichanguinha-fc` y `pichanguinha-fc-web`) e iniciar la **Fase 1** del plan.
