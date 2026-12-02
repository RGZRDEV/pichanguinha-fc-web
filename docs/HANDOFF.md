# Session Handoff — `pichanguinha-fc-web`

> Documento vivo de continuidad entre **MacBook (macOS)** y **PC de escritorio (Windows)**. Mantener siempre rutas relativas y sin credenciales.

## Estado Actual

- **Última actualización:** 2026-12-02 (desde macOS)
- **Estado de Git:**
  - Rama activa: `develop` (sincronizada con `origin/develop` y `main`)
  - Última release estable en `main`: **`v0.5.2`**
  - Ramas publicadas en GitHub: `feat/standings-groups-zones`, `feat/match-center-and-stats`, `feat/modal-ux-and-live-standings`, `fix/frontend-p2-quality-security`, `fix/live-standings-double-count`
- **Último hito:** Release **`v0.5.2`** desplegada a `main` corrigiendo el doble conteo de puntos/PJ en la tabla en vivo con `football-data-org` (`8/8` tests en verde, lint y build OK), con el plan de Auth + React Router (`docs/plans/auth-accounts-plan.md`) listo para iniciar.

## Completado Recientemente

- **`v0.5.2` — Corrección de doble conteo en tabla en vivo con `football-data-org` (`fix/live-standings-double-count`):**
  - `src/utils/liveStandings.ts`: nuevo `providerIncludesLiveStandings` y detección por `updatedAt >= utcDate` para no volver a sumar partidos `IN_PLAY`/`PAUSED` ya reflejados por `football-data-org`, derivando la tabla pre-partido en modo `Oficial` y deltas reales `▲`/`▼`.
  - `src/components/StandingsTable.tsx` + `src/App.tsx`: propagación de `standingsIncludeLiveMatches` desde `health.provider`.
  - `src/utils/liveStandings.test.ts` + `src/components/StandingsTable.test.tsx`: `8/8` tests en verde (`npm run lint`, `npm run test`, `npm run build` ✅).
- **Planificación de Rutas React Router + Módulo de Usuarios/Auth (`docs/plans/auth-accounts-plan.md`):**
  - Arquitectura multi-página (`/`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/favoritos`, `/perfil`, `/admin/usuarios`) con `AuthContext`, auto-refresh de JWT en memoria, QR 2FA generado 100% en cliente, visibilidad de rol solo lectura para `USER` y estrella `★` para favoritos.
- **`v0.5.1` — Calidad, Testing, Accesibilidad, Seguridad y CI (`fix/frontend-p2-quality-security`):**
  - ESLint 9, Vitest + RTL, GitHub Actions CI, `aria-live` para goles y headers `CSP`/`Permissions-Policy`/`HSTS` en `vercel.json`.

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
