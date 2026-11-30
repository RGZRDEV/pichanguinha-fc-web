# AGENTS.md — `pichanguinha-fc-web` (Frontend)

Contexto y reglas permanentes del repositorio **Pichanguinha FC Web** para trabajar de forma consistente en **macOS** y **Windows**.

## Resumen del Proyecto

Dashboard SPA en tiempo real de marcadores de fútbol, estadísticas de partidos y tablas de posiciones. Consume el backend `pichanguinha-fc` (Spring Boot / Railway) mediante **REST** para la carga inicial y **Server-Sent Events (SSE)** para actualizaciones en vivo.

- **Backend asociado:** repositorio hermano `pichanguinha-fc`.
- **Producción:** Vercel (`vercel.json` con rewrite SPA y headers de seguridad).

## Stack y Arquitectura

- **Core:** React `19`, TypeScript `5.8` (`strict: true`), Vite `6`.
- **Estilos y UI:** CSS puro en `src/App.css` (tema oscuro, variables CSS, Google Fonts `Inter` y `JetBrains Mono`). Cero librerías runtime adicionales a React.
- **Estructura (`src/`):**
  - `App.tsx`: estado normalizado por competencia (`matchesByComp`, `standingsByComp`), carga inicial REST y conexión SSE.
  - `hooks/useLiveStream.ts`: conexión `EventSource` a `/api/v1/stream/matches` (`connected`, `match-update`, `standings-update`).
  - `services/api.ts`: cliente `fetch` tipado usando `VITE_API_BASE_URL` (default `http://localhost:8080/api/v1`).
  - `types/football.ts`: contratos DTO alineados con el backend.
  - `components/`: `LeagueSidebar.tsx`, `LiveTickerBar.tsx` (incluye simulador admin cuando `health.simulatedMode === true`), `MatchCard.tsx`, `StandingsTable.tsx`.

## Comandos Multiplataforma (macOS y Windows)

- **Instalar dependencias:** `npm ci`
- **Desarrollo local (puerto 5173):** `npm run dev`
- **Verificación de tipos y build de producción:** `npm run build` (`tsc -b && vite build`)
- **Preview del build:** `npm run preview`

## Convenciones y Reglas Obligatorias

1. **Ramas Git y Versionado:**
   - Trabajar en `develop` (o ramas `feat/*`, `fix/*`, `wip/*` desde `develop`). Integrar a `main` solo tras pasar `npm run build` (y tests cuando existan).
   - **Versionado SemVer independiente del backend:** actualizar `"version"` en `package.json` / `package-lock.json` y documentar cambios en `CHANGELOG.md`. Etiquetar releases estables en `main` con tags anotados `vMAJOR.MINOR.PATCH`.
2. **TypeScript y React 19:**
   - Mantener `tsconfig.app.json` estricto (`strict`, `noUnusedLocals`, `noUnusedParameters`).
   - Evitar mutaciones de refs durante el render; limpiar timers y conexiones `EventSource` en cleanup de `useEffect`.
   - Mantener alineación 1:1 con los DTOs y eventos SSE de `pichanguinha-fc`.
3. **Seguridad y portabilidad:**
   - Nunca commitear `.env` ni secretos en variables `VITE_*` (se incrustan en el bundle cliente); mantener `.env.example` y `.env.production.example` actualizados.
   - Mantener finales de línea `LF` en todo el proyecto.
   - Usar siempre **rutas relativas** en documentación y notas de sesión (nunca `/Users/...` ni `C:\Users\...`).

## Continuidad entre Equipos (macOS ↔ Windows)

- Al iniciar una sesión cuando el usuario pida retomar trabajo o consultar estado, lee primero `docs/HANDOFF.md` y revisa `git status` + `git log -n 5`.
- Al cerrar una sesión para cambiar de computadora, usa la skill `session-handoff` (`.agents/skills/session-handoff/SKILL.md`) para actualizar `docs/HANDOFF.md` antes del commit y push.
