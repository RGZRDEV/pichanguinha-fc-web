# Session Handoff — `pichanguinha-fc-web`

> Documento vivo de continuidad entre **MacBook (macOS)** y **PC de escritorio (Windows)**. Mantener siempre rutas relativas y sin credenciales.

## Estado Actual

- **Última actualización:** 2026-11-30 (desde Windows)
- **Estado de Git:**
  - Rama activa: `develop` (sincronizada con `origin/develop`, base `29a00f5` + plan de Auth en `docs/plans/auth-accounts-plan.md`)
  - Última release estable en `main`: **`v0.5.1`** (`eb60d39`)
  - Ramas publicadas en GitHub: `feat/standings-groups-zones`, `feat/match-center-and-stats`, `feat/modal-ux-and-live-standings`, `fix/frontend-p2-quality-security`
- **Último hito:** Release **`v0.5.1`** desplegada a `main` (ESLint 9, Vitest + RTL, GitHub Actions CI, `aria-live` goles, `CSP`/`Permissions-Policy`/`HSTS` en `vercel.json`) y **plan de implementación de Auth + React Router** guardado en `docs/plans/auth-accounts-plan.md` listo para revisión.

## Completado Recientemente

- **Planificación de Rutas React Router + Módulo de Usuarios/Auth (`docs/plans/auth-accounts-plan.md`):**
  - Arquitectura multi-página (`/`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/favoritos`, `/perfil`, `/admin/usuarios`) con `AuthContext`, auto-refresh de JWT en memoria, QR 2FA generado 100% en cliente, visibilidad de rol solo lectura para `USER` y estrella `★` para favoritos.
- **`v0.5.1` — Calidad, Testing, Accesibilidad, Seguridad y CI (`fix/frontend-p2-quality-security`):**
  - `eslint.config.js`, `vitest.config.ts`, `src/test/setup.ts`, `liveStandings.test.ts`, `StandingsTable.test.tsx`, `MatchCenterModal.test.tsx` (`npm run lint` ✅, `5/5` tests ✅, `npm run build` ✅).
  - `.github/workflows/ci.yml`: CI automático en `push` y `pull_request` sobre `main` y `develop`.
  - `src/App.tsx` + `src/App.css`: región `.sr-only` `aria-live="polite"` para anunciar goles en vivo.
  - `vercel.json`: headers `Content-Security-Policy`, `Permissions-Policy` y `Strict-Transport-Security`.
- **`v0.5.0` — Tabla en vivo en tiempo real y UX de `MatchCenterModal` (`feat/modal-ux-and-live-standings`):**
  - `src/utils/liveStandings.ts` + `src/components/StandingsTable.tsx`: proyección en tiempo real (`En vivo | Oficial`), chips de marcador clicables, deltas `▲`/`▼`, zonas dinámicas y ficha pulsante en Racha.
  - `src/components/MatchCenterModal.tsx` + `src/App.css`: altura estable en desktop/móvil, transiciones suaves, scrollbar oscuro personalizado y *focus trap* + restauración de foco.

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
