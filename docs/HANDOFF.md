# Session Handoff — `pichanguinha-fc-web`

> Documento vivo de continuidad entre **MacBook (macOS)** y **PC de escritorio (Windows)**. Mantener siempre rutas relativas y sin credenciales.

## Estado Actual

- **Última actualización:** 2026-11-30 (desde Windows)
- **Estado de Git:**
  - Rama activa: `develop` (sincronizada con `origin/develop`)
  - Última release estable en `main`: **`v0.5.1`**
  - Ramas publicadas en GitHub: `feat/standings-groups-zones`, `feat/match-center-and-stats`, `feat/modal-ux-and-live-standings`, `fix/frontend-p2-quality-security`
- **Último hito:** Release **`v0.5.1`** desplegada a `main` — Backlog P2 del frontend completado: ESLint 9, Vitest + React Testing Library, GitHub Actions CI, región `aria-live` para goles en vivo y headers `CSP` / `Permissions-Policy` / `HSTS` en `vercel.json`.

## Completado Recientemente

- **`v0.5.1` — Calidad, Testing, Accesibilidad, Seguridad y CI (`fix/frontend-p2-quality-security`):**
  - `eslint.config.js` + `package.json`: ESLint 9 flat config con `typescript-eslint`, `eslint-plugin-react-hooks` y `eslint-plugin-react-refresh` (`npm run lint`, 0 errores/warnings).
  - `vitest.config.ts` + `src/test/setup.ts` + `liveStandings.test.ts`, `StandingsTable.test.tsx`, `MatchCenterModal.test.tsx`: 3 suites / 5 tests en verde (`npm run test`).
  - `.github/workflows/ci.yml`: pipeline CI en `push`/`pull_request` (`main`, `develop`) corriendo `npm ci`, `lint`, `test` y `build`.
  - `src/App.tsx` + `src/App.css`: anunciador accesible `.sr-only` (`aria-live="polite"`) para cambios de marcador en tiempo real.
  - `vercel.json`: headers `Content-Security-Policy`, `Permissions-Policy` y `Strict-Transport-Security`.
- **`v0.5.0` — Tabla en vivo en tiempo real y UX de `MatchCenterModal` (`feat/modal-ux-and-live-standings`):**
  - `src/utils/liveStandings.ts` + `src/components/StandingsTable.tsx` + `src/App.tsx`: proyección en vivo de `PJ`, `G/E/P`, `DG`, `PTS`, puestos (`▲`/`▼`) y zonas de clasificación/descenso con selector `En vivo | Oficial` y chips clicables.
  - `src/components/MatchCenterModal.tsx` + `src/App.css`: altura estable en desktop/móvil, animaciones de entrada/salida/pestañas, scrollbar oscuro personalizado y *focus trap* + restauración de foco.
- **`v0.4.0` — Match Center y Estadísticas de Liga (`feat/match-center-and-stats`):**
  - `MatchCenterModal` (4 pestañas, 28 métricas, eventos, alineaciones y previa) y `LeagueStatsPanel` (KPIs + goleadores/asistidores).

## Pendientes Priorizados (Backlog Técnico)

### Próximo Hito Funcional
- **Cuentas de usuario, registro, login, autenticación y autorización (Auth UI):**
  - Crear nueva rama `feat/auth-accounts` desde `develop` en paralelo con el backend (`pichanguinha-fc`).
  - Definir navegación/rutas (React Router para `/`, `/login`, `/register`, `/perfil`, `/favoritos`) y paginación en vistas de listados si aplica.
  - Formularios de registro/login, `AuthContext` (Access JWT corto en memoria + Refresh Token rotativo en cookie `HttpOnly` / proxy), perfil de usuario y ligas/equipos favoritos.

## Decisiones Técnicas Vigentes

- **Flujo Git obligatorio:** cada nueva feature/fix se desarrolla en una rama descriptiva (`feat/*`, `fix/*`) creada desde `develop`, se publica en GitHub (`git push -u origin ...`), luego se integra con `--no-ff` a `develop` y finalmente con `--no-ff` a `main` + tag SemVer anotado.
- **Versionado independiente:** SemVer `MAJOR.MINOR.PATCH` propio del frontend en `package.json` / `package-lock.json` + `CHANGELOG.md` + pie discreto en `LeagueSidebar`.
- **Verificación automatizada:** `npm run lint`, `npm run test` y `npm run build` corren tanto en local como en GitHub Actions CI.
- No sincronizar `~/.gemini/antigravity-cli` vía nube entre macOS y Windows; toda la continuidad vive en Git (`AGENTS.md` + `docs/HANDOFF.md`).

## Próximo Paso Exacto al Retomar

1. Planificar (`/plan`) y arrancar el módulo de **cuentas de usuario, registro, login, hashing de contraseñas, autenticación y autorización** en una nueva rama `feat/auth-accounts` desde `develop` (coordinado con `pichanguinha-fc`).
