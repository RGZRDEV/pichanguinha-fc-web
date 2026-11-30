# Session Handoff — `pichanguinha-fc-web`

> Documento vivo de continuidad entre **MacBook (macOS)** y **PC de escritorio (Windows)**. Mantener siempre rutas relativas y sin credenciales.

## Estado Actual

- **Última actualización:** 2026-11-29 (desde macOS)
- **Rama activa:** `develop` (con mejoras de UX móvil y navegación dinámica en curso / listas para commit)
- **Último hito:** Rediseño responsive móvil y navegación dinámica en vivo (`MatchCard` en 2 filas sin cortes, navegación sticky horizontal de ligas, barra `LiveNowStrip`, ordenamiento dinámico, filtros de estado y pestañas `Partidos | Posiciones` en móvil).

## Completado Recientemente

- **UX Móvil y Navegación Dinámica en Vivo:**
  - `src/components/MatchCard.tsx` + `src/App.css`: layout de 2 filas estilo FotMob/SofaScore en pantallas `<= 600px` para mostrar nombres completos de equipos sin cortes; corrección de overflow horizontal en móvil (`flex-direction: column` en `.app-shell` bajo `860px`, `minmax(0, 1fr)` en grids, `overflow-x: clip` y `env(safe-area-inset-*)`); énfasis visual en ganador/perdedor en partidos finalizados; soporte para `POSTPONED`/`SUSPENDED`/`CANCELLED`; `fouls` y `redCards` en estadísticas; fallback `onError` en escudos.
  - `src/components/LeagueSidebar.tsx`: en móvil (`<= 860px`) se transforma en cabecera sticky compacta con estado de conexión y rail horizontal deslizable de ligas con centrado automático del pill activo.
  - `src/components/LiveNowStrip.tsx` + `src/App.tsx`: barra horizontal "En vivo ahora" con salto directo y foco al partido; arranque automático en `En Vivo` cuando existen partidos activos; ordenamiento dinámico (`IN_PLAY`/`PAUSED` → `SCHEDULED` → `FINISHED`); filtros rápidos (`Todos`, `En vivo`, `Próximos`, `Finalizados`); pestañas segmentadas `Partidos | Posiciones` bajo `1120px`; `.goal-flash` solo al cambiar marcador y limpieza de timers al desmontar.
  - `src/components/LiveTickerBar.tsx` + `src/components/StandingsTable.tsx`: formulario `<form>` y estilos de error/éxito en simulador; fallback de escudos y columnas compactas en móvil para la tabla de posiciones.
  - Verificado con `npm run build` (`tsc -b && vite build`) en verde.
- Auditoría completa y configuración de portabilidad multiplataforma (`AGENTS.md`, skill `session-handoff`, `.gitattributes`, `.editorconfig`).

## Pendientes Priorizados (Backlog Técnico)

### P0 — Críticos (Resiliencia SSE y Carga Inicial)
1. **Confiabilidad SSE y sincronización (`src/hooks/useLiveStream.ts`, `src/App.tsx`):**
   - Evitar *race condition* inicial donde las respuestas REST sobrescriben eventos SSE recibidos durante el arranque.
   - Detectar `EventSource.CLOSED` (errores `429`/`400`/CORS), implementar reconexión con backoff exponencial + fallback polling y resincronizar estado REST al reconectar (`reconnecting -> connected`).
2. **Carga inicial resiliente y menos peticiones (`src/App.tsx`, `src/services/api.ts`):**
   - Evitar cascada secuencial de 12+ requests con `Promise.all` (cargar primero la liga activa + `/matches/live`, usar `Promise.allSettled`, `AbortController` con timeout y botón de reintento).
   - Parsear `ProblemDetail.detail` (RFC 7807) en `fetchJson` para no perder mensajes de error en HTTP/2.
   - Agregar `ErrorBoundary` en `src/main.tsx`.

### P1 — Altos (Corrección Funcional y UI)
- Corregir mutación de refs durante el render en `src/hooks/useLiveStream.ts` (mover a `useEffect`).
- *(Completados en la iteración de UX móvil: `.goal-flash` por cambio de marcador + cleanup de timers, estados `POSTPONED`/`SUSPENDED`/`CANCELLED`, `fouls`/`redCards`, fallback `onError` de escudos, `<form>` y feedback de error en `LiveTickerBar`.)*

### P2 — Calidad, Accesibilidad y Seguridad
- Configurar ESLint (`typescript-eslint`, `eslint-plugin-react-hooks`), Vitest + React Testing Library y GitHub Actions CI.
- Mejorar accesibilidad (`aria-current`, `aria-expanded`, `aria-live`, `:focus-visible`, `prefers-reduced-motion`).
- Añadir `Content-Security-Policy` y `Permissions-Policy` en `vercel.json`.

## Decisiones Técnicas Vigentes

- No sincronizar `~/.gemini/antigravity-cli` vía nube entre macOS y Windows (SQLite WAL + rutas absolutas); toda la continuidad vive en Git (`AGENTS.md` + `docs/HANDOFF.md`).
- Mantener el bundle mínimo sin librerías pesadas innecesarias salvo herramientas de calidad en `devDependencies`.

## Próximo Paso Exacto al Retomar (en Windows o macOS)

1. En Windows: `git checkout develop && git pull origin develop` y `npm ci && npm run build` (en `pichanguinha-fc-web`), más `docker compose up -d` y `.\gradlew.bat bootRun` (en `pichanguinha-fc`).
2. Validar visualmente el ajuste responsive en móvil (360px–440px / iPhone 16 Pro Max) y afinar detalles si hiciera falta.
3. Comenzar la ronda de **Resiliencia P0 del Frontend** (SSE reconexión/resync + eliminar *race condition* de arranque + `Promise.allSettled` y parseo RFC 7807).
