# Session Handoff — `pichanguinha-fc-web`

> Documento vivo de continuidad entre **MacBook (macOS)** y **PC de escritorio (Windows)**. Mantener siempre rutas relativas y sin credenciales.

## Estado Actual

- **Última actualización:** 2026-11-30 (desde Windows)
- **Estado de Git:**
  - Rama activa: `develop` (sincronizada con `origin/develop`)
  - Última release estable en `main`: **`v0.5.0`**
  - Ramas de feature publicadas en GitHub: `feat/standings-groups-zones`, `feat/match-center-and-stats`, `feat/modal-ux-and-live-standings`
- **Último hito:** Release **`v0.5.0`** desplegada a `main` — Tabla de posiciones proyectada en tiempo real según partidos en curso (`StandingsTable` + `liveStandings.ts`) + mejoras de UX, altura estable, transiciones, foco accesible y scrollbar oscuro en `MatchCenterModal`.

## Completado Recientemente

- **`v0.5.0` — Tabla en vivo en tiempo real y UX de `MatchCenterModal` (`feat/modal-ux-and-live-standings`):**
  - `src/utils/liveStandings.ts` + `src/components/StandingsTable.tsx` + `src/App.tsx`: proyección en vivo de `PJ`, `G/E/P`, `DG`, `PTS`, puestos (`▲`/`▼`) y zonas de clasificación/descenso por conferencia/grupo con selector `En vivo | Oficial`, chips de marcador clicables hacia `MatchCenterModal`, banner `aria-live="polite"` y ficha pulsante en columna de Racha.
  - `src/components/MatchCenterModal.tsx` + `src/App.css`: altura consistente en desktop (`min(84vh, 760px)`) y móvil (`88vh`) sin saltos entre pestañas, animaciones suaves de entrada/salida y paneles, scrollbar oscuro personalizado con `scrollbar-gutter: stable`, y *focus trap* + restauración de foco al cerrar.
- **`v0.4.0` — Match Center y Estadísticas de Liga (`feat/match-center-and-stats`):**
  - `src/components/MatchCenterModal.tsx` + `src/components/MatchCard.tsx`: 4 pestañas (`Estadísticas` en 4 categorías / 28 métricas, `Eventos`, `Alineaciones` y `Previa` con badges `LOC`/`VIS`, competición y marcador propio primero).
  - `src/components/LeagueStatsPanel.tsx` + `src/App.tsx`: pestañas `Posiciones | Estadísticas`, tarjetas KPI y rankings de goleadores y asistidores.
- **`v0.3.0` — Tablas multi-grupo, zonas, optimización de escudos y skeletons (`feat/standings-groups-zones`):**
  - `src/components/StandingsTable.tsx`, `src/utils/imageUrl.ts`, `src/components/OptimizedImage.tsx` y `src/components/DashboardSkeleton.tsx`.

## Pendientes Priorizados (Backlog Técnico)

### Próximo Hito Funcional
- **Cuentas de usuario, registro e inicio de sesión (Auth UI):**
  - Crear nueva rama `feat/auth-accounts` desde `develop` en paralelo con el backend (`pichanguinha-fc`).
  - Formularios de registro/login, manejo de sesión (`AuthContext` con Access JWT corto en memoria + Refresh Token rotativo en cookie `HttpOnly` o proxy en `vercel.json`), perfil de usuario y ligas/equipos favoritos.

### P2 — Calidad, Accesibilidad y Seguridad
- Configurar ESLint (`typescript-eslint`, `eslint-plugin-react-hooks`), Vitest + React Testing Library (incluyendo tests de `liveStandings.ts` y `MatchCenterModal`) y GitHub Actions CI.
- Revisar accesibilidad adicional (`aria-live` para goles en vivo en tarjetas/ticker).
- Añadir `Content-Security-Policy` y `Permissions-Policy` en `vercel.json` (asegurando permitir `a.espncdn.com`, `fonts.googleapis.com`, `fonts.gstatic.com` y la API de Railway).

## Decisiones Técnicas Vigentes

- **Flujo Git obligatorio:** cada nueva feature se desarrolla en una rama descriptiva `feat/<nombre-feature>` creada desde `develop`, se publica en GitHub (`git push -u origin feat/...`), luego se integra con `--no-ff` a `develop` y finalmente con `--no-ff` a `main` + tag SemVer anotado.
- **Versionado independiente:** SemVer `MAJOR.MINOR.PATCH` propio del frontend en `package.json` / `package-lock.json` + `CHANGELOG.md` + pie discreto en `LeagueSidebar`.
- No sincronizar `~/.gemini/antigravity-cli` vía nube entre macOS y Windows; toda la continuidad vive en Git (`AGENTS.md` + `docs/HANDOFF.md`).

## Próximo Paso Exacto al Retomar

1. Completar los pendientes P2 del frontend si se desea (ESLint + Vitest/RTL + `CSP`/`Permissions-Policy` en `vercel.json`).
2. Planificar (`/plan`) e iniciar el módulo de **cuentas, registro, login, autenticación y autorización** en una nueva rama `feat/auth-accounts` desde `develop` (coordinado con `pichanguinha-fc`).
