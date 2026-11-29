# Session Handoff — `pichanguinha-fc-web`

> Documento vivo de continuidad entre **MacBook (macOS)** y **PC de escritorio (Windows)**. Mantener siempre rutas relativas y sin credenciales.

## Estado Actual

- **Última actualización:** 2026-11-29 (desde macOS)
- **Rama activa:** `develop` (alineada con `main`)
- **Último hito:** Análisis técnico exhaustivo completado y configuración inicial de portabilidad macOS ↔ Windows (`AGENTS.md`, skill `session-handoff`, `.gitattributes` y `.editorconfig`).

## Completado Recientemente

- Sincronización local de la rama `develop` desde `origin/develop`.
- Auditoría completa de componentes React, ciclo de vida SSE (`src/hooks/useLiveStream.ts`), cliente REST (`src/services/api.ts`), contrato con `pichanguinha-fc`, accesibilidad y despliegue en Vercel.
- Configuración de portabilidad multiplataforma y memoria persistente de sesiones para Warp + `agy`.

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
- Disparar `.goal-flash` solo cuando cambie el marcador (`homeScore`/`awayScore`) y limpiar timeouts de `flashMatch` al desmontar (`src/App.tsx`).
- Manejar estados `POSTPONED`, `SUSPENDED` y `CANCELLED` en `src/components/MatchCard.tsx`.
- Mostrar `fouls` y `redCards` en las estadísticas desplegables y añadir fallback `onError` para escudos rotos.
- Corregir mutación de refs durante el render en `src/hooks/useLiveStream.ts` (mover a `useEffect`).
- Diferenciar estilos de error vs éxito en `.dev-feedback` y envolver el simulador en `<form>` en `src/components/LiveTickerBar.tsx`.

### P2 — Calidad, Accesibilidad y Seguridad
- Configurar ESLint (`typescript-eslint`, `eslint-plugin-react-hooks`), Vitest + React Testing Library y GitHub Actions CI.
- Mejorar accesibilidad (`aria-current`, `aria-expanded`, `aria-live`, `:focus-visible`, `prefers-reduced-motion`).
- Añadir `Content-Security-Policy` y `Permissions-Policy` en `vercel.json`.

## Decisiones Técnicas Vigentes

- No sincronizar `~/.gemini/antigravity-cli` vía nube entre macOS y Windows (SQLite WAL + rutas absolutas); toda la continuidad vive en Git (`AGENTS.md` + `docs/HANDOFF.md`).
- Mantener el bundle mínimo sin librerías pesadas innecesarias salvo herramientas de calidad en `devDependencies`.

## Próximo Paso Exacto al Retomar (en Windows o macOS)

1. Verificar en Windows que `git pull` trae `develop` limpio y ejecutar `npm ci && npm run build`.
2. Comenzar la ronda de **Resiliencia P0 del Frontend** (SSE reconexión/resync + eliminar *race condition* de arranque + `Promise.allSettled` y parseo RFC 7807).
