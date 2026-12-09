# Changelog — `pichanguinha-fc-web`

Todos los cambios relevantes del frontend se documentan en este archivo usando [Semantic Versioning](https://semver.org/) independiente respecto al backend.

## [0.12.0] - 2026-12-09

### Added
- **Preferencias persistentes por cuenta (`PreferencesContext` + `TimeFormatToggle`):**
  - Nuevo selector **`24h` / `12h`** sincronizado bidireccionalmente con `pichanguinha-auth` (`PATCH /api/v1/me/preferences`) junto al **Tema (`Nocturno` / `Día`)**, con respaldo automático en `localStorage` y Toast de confirmación.
  - Aplicado en horarios de partidos ([`matchSchedule.ts`](./src/utils/matchSchedule.ts)), tarjetas, *Match Center*, "Último push" en vivo, sesiones de `/perfil` y listado `/admin/usuarios`.
- **Menú de perfil agrupado en Escritorio y Móvil ([`AccountNav.tsx`](./src/components/layout/AccountNav.tsx)):**
  - En escritorio, trigger compacto de perfil que despliega secciones agrupadas por categoría (**Cuenta**, **Plataforma**, **Preferencias**) reduciendo la carga visual del header; mismo orden agrupado en tarjetas dentro del drawer móvil.
- **Canales "Dónde ver" (Chile / LATAM) y resúmenes YouTube en `MatchCenterModal`:**
  - Nueva guía visual de TV / Streaming / TV Abierta prioritaria para **🇨🇱 Chile** y fallback **🌎 LATAM** en partidos próximos y en vivo.
  - Nueva pestaña **`▶ Resumen`** exclusiva para partidos `FINISHED` con carga diferida bajo demanda (`GET /api/v1/matches/{id}/media`), miniatura *click-to-play* (`youtube-nocookie.com`), botón directo fallback a YouTube y formulario inline para curación `ADMIN`.
- **Auditoría automatizada de UI, layout y contraste real (`npm run test:ui`):**
  - Nuevo script [`scripts/ui-audit.mjs`](./scripts/ui-audit.mjs) con `playwright-core` sobre Chrome headless validando escritorio (`1440×900`) y móvil (`390×844`), contraste WCAG AA en Modo Día, cero desbordamiento horizontal y persistencia tras `F5`.

### Changed & Fixed
- Ocultado `.brand-dot` en escritorio cuando la barra lateral de ligas está colapsada ([`App.css`](./src/App.css)).
- [`LiveTickerBar.tsx`](./src/components/LiveTickerBar.tsx): botón `⚡ Simular Gol Live` ejecuta directamente con Bearer JWT cuando el usuario tiene rol `ADMIN` (sin pedir `X-API-Key`).
- Corrección de layout móvil (control único de perfil y topbar en una línea) y contraste completo en Modo Día sobre `/favoritos`, tarjetas `EN VIVO AHORA` y pastillas `.live-pill` de ligas en vivo.
- Limpieza de cabeceras en [`vercel.json`](./vercel.json): eliminada la directiva deprecada `browsing-topics=()` de `Permissions-Policy`, `Referrer-Policy` ajustado a `strict-origin-when-cross-origin` y CSP habilitando `youtube-nocookie.com` e `i.ytimg.com`.

## [0.11.1] - 2026-12-09

### Fixed
- **Drawer móvil por encima del contenido ([`AccountNav.tsx`](./src/components/layout/AccountNav.tsx)):** renderizado mediante `createPortal(..., document.body)` con `z-index: 2000`, `max-height: 100dvh` y bloqueo de scroll del `body` mientras está abierto para evitar recortes bajo headers `sticky` con `backdrop-filter`.
- **Cabecera de barra lateral izquierda en escritorio ([`App.css`](./src/App.css)):** corregida la especificidad de `.conn-badge.mobile-conn-badge` para mantener oculto el badge móvil en escritorio y alinear `.sidebar-brand` / `.sidebar-collapse-btn` sin compresión ni recortes.
- **Contraste y legibilidad en Modo Día (*Soft Slate*) ([`App.css`](./src/App.css)):** overrides completos bajo `:root[data-theme="light"]` para encabezados de tabla, puntos (`.pts-cell`), diferencia de goles (`.gd-pos`, `.gd-neg`), zonas de clasificación (`.pos-dot.zone-*`), rachas (`.form-w` / `.form-d` / `.form-l`), chips en vivo, tarjetas de partido (`.team-row.is-winner`, `.score-digit.is-winner`), badges de estado/conexión, tarjetas KPI y píldoras/tabs del Match Center.

## [0.11.0] - 2026-12-09

### Added
- **Modo Día ("Soft Slate") y Modo Nocturno (`ThemeContext` + `ThemeToggle`):**
  - Paleta diurna suave (`#e9eff6` / `#f8fafc` / `#059669`) de alta legibilidad WCAG con inicialización sincrónica compatible con CSP en `src/main.tsx` y persistencia en `localStorage`.
- **Notificaciones Toast de alta visibilidad (`ToastContext` + `ToastViewport`):**
  - Alertas Dorado/Ámbar con escudo oficial del club para goles en vivo de equipos favoritos `★` y acento Cian para confirmaciones (favoritos, perfil, contraseña, sesiones).
- **Reorganización de Interfaz (`AppFooter`, Sidebar contraíble y Drawer móvil derecha→izquierda):**
  - [`AppFooter.tsx`](./src/components/layout/AppFooter.tsx): pie de página global responsivo con enlaces a los 3 repositorios GitHub, `Novedades`, `API Docs (Swagger)`, botón `↑ Subir` y pastilla de versiones, despejando la barra superior (`LiveTickerBar` / `AppPageLayout`).
  - [`LeagueSidebar.tsx`](./src/components/LeagueSidebar.tsx): menú izquierdo contraíble (`270px ↔ 76px`) en escritorio con rail de escudos y persistencia en `localStorage`.
  - [`AccountNav.tsx`](./src/components/layout/AccountNav.tsx): en móvil (`<= 640px`), reemplaza la tira horizontal por un botón avatar/menú a la derecha que despliega un Drawer de **derecha a izquierda** con Cuenta, Plataforma, Tema y Cerrar sesión.
  - Accesibilidad mejorada: enlace `.skip-link`, `focus-visible` en enlaces y botones táctiles `>= 44px` en móvil.

### Fixed
- Corregido el bug de tamaño del botón `Ir a iniciar sesión` en [`ResetPasswordPage.tsx`](./src/pages/ResetPasswordPage.tsx) (protegiendo `.auth-links-row a:not(.account-btn):not(.auth-submit-btn)`).
- [`ProfilePage.tsx`](./src/pages/ProfilePage.tsx) & [`AdminUsersPage.tsx`](./src/pages/AdminUsersPage.tsx): sesiones activas con `overflow-wrap: anywhere` para IPv6 y conversión automática de la tabla de usuarios en tarjetas responsivas en móvil (`<= 768px`, cero cortes horizontales).
- [`ChangelogPage.tsx`](./src/pages/ChangelogPage.tsx): unificación visual con los tokens reales (`.info-panel`, `var(--text)`, `var(--text-muted)`) y entrada actualizada `v0.11.0`.

## [0.10.0] - 2026-12-08

### Added
- **Historial público de versiones y novedades (`/novedades`, `feat/changelog-page`):**
  - **`src/pages/ChangelogPage.tsx` & `src/data/releases.ts`:** nueva ruta pública accesible para todos los visitantes con tarjetas de estado/versión en vivo de los 3 repositorios (`Web`, `Core API` y `Auth API`), timeline cronológico completo, filtros por servicio y tipo de cambio (`Nuevo`, `Mejora`, `Corrección`, `Docs`) y buscador instantáneo.
  - **`src/services/authApi.ts` & `src/types/auth.ts`:** agregado `getAuthHealth()` no intrusivo para consultar la versión y algoritmo en ejecución de `pichanguinha-auth`.
  - **`LeagueSidebar.tsx`, `LiveTickerBar.tsx` & `AppPageLayout.tsx`:** accesos directos visibles hacia `/novedades`.
  - **Cobertura (`36/36` tests en verde):** nuevo test `src/pages/ChangelogPage.test.tsx` + cobertura en `src/routes/AppRoutes.test.tsx`.

## [0.9.3] - 2026-12-08

### Documentation
- **Onboarding didáctico multi-dispositivo (`docs/didactic-onboarding`):**
  - Reescrito [`README.md`](./README.md) como guía principal de entrada al ecosistema de 3 repositorios (`pichanguinha-fc-web`, `pichanguinha-fc`, `pichanguinha-auth`) con diagrama Mermaid, recorrido simple de SSE + `F5` cookie `HttpOnly` + favoritos JWKS, mapa completo de rutas SPA, requisitos e instrucciones exactas en 5 pasos para macOS/Linux y Windows PowerShell, regla de seguridad `VITE_*` y tabla de troubleshooting.
  - Actualizado [`.env.example`](./.env.example) dejando `VITE_AUTH_API_BASE_URL=http://localhost:8082/api` listo por defecto para desarrollo local completo y advertencia de seguridad Vite.
  - Actualizados [`docs/ENVIRONMENTS.md`](./docs/ENVIRONMENTS.md) y [`docs/HANDOFF.md`](./docs/HANDOFF.md).

## [0.9.2] - 2026-12-08

### Documentation
- **Documentación integral del proyecto y estrategia de entornos (`docs/environments-and-readme`):**
  - Actualizados `README.md` y [`DEPLOY.md`](./DEPLOY.md) con el dominio propio `www.pichanguinha.dev`, APIs (`api.pichanguinha.dev`, `auth.pichanguinha.dev`), Swagger UI, Cloudflare DNS (Solo DNS) y scopes `Production`/`Preview` en Vercel.
  - Creado [`docs/ENVIRONMENTS.md`](./docs/ENVIRONMENTS.md) definiendo el aislamiento entre Local, Staging (`develop`) y Producción (`main`).

## [0.9.1] - 2026-12-08

### Changed
- **`vercel.json` (`Content-Security-Policy`):** agregado `https://*.pichanguinha.dev` a `connect-src` para habilitar peticiones REST, SSE y autenticación hacia `api.pichanguinha.dev` y `auth.pichanguinha.dev`.

## [0.9.0] - 2026-12-06

### Added
- **Recuperación de contraseña y Verificación en Dos Pasos (2FA TOTP) con QR en cliente (`feat/recovery-and-2fa-ui`):**
  - **`src/pages/ProfilePage.tsx`:** panel interactivo completo de **Verificación en dos pasos (2FA)** con generación local del código QR (`qrcode`) desde la URI `otpauth://`, visualización de clave manual Base32, activación con código de 6 dígitos, presentación y copia de los **8 códigos de respaldo**, regeneración de códigos y desactivación protegida por contraseña + código.
  - **`src/services/authApi.ts` & `src/types/auth.ts`:** endpoints `/v1/me/2fa/{status,setup,enable,disable,recovery-codes/regenerate}`.
  - **`src/pages/LoginPage.tsx` & `src/pages/ResetPasswordPage.tsx`:** soporte cómodo en escritorio y móvil para códigos TOTP o códigos de respaldo (`ABCD-EFGH`) en el paso 2FA de `/login`, y guía explícita de requisitos de contraseña en `/reset-password`.
  - **Cobertura (`33/33` tests en verde):** nuevo test `src/pages/TwoFactorAndRecovery.test.tsx` + `npm run lint` y `npm run build` limpios.

## [0.8.0] - 2026-12-06

### Added
- **Integración completa de Favoritos y botones `★` en vivo (`feat/favorites-integration`):**
  - **`src/services/api.ts` & `src/context/AuthContext.tsx`:** métodos `searchTeams`, `getFavoriteTeams`, `addFavoriteTeam`, `removeFavoriteTeam` y `getFavoriteMatches` con envío de Bearer JWT RS256, refresco silencioso en `401` vía `refreshSessionOnce()`, actualización optimista con rollback ante fallo y helper `useOptionalAuth()`.
  - **`src/pages/FavoritesPage.tsx`:** vista `/favoritos` conectada en vivo con chips de clubes seguidos, buscador debounced por nombre o sigla, grilla para seguir/dejar de seguir clubes y agenda de partidos con `MatchCard` + `MatchCenterModal`.
  - **`StandingsTable.tsx` & `MatchCenterModal.tsx`:** botón discreto `★`/`☆` junto a los clubes cuando hay sesión iniciada.
  - **Cobertura (`31/31` tests en verde):** nuevo test `src/pages/FavoritesPage.test.tsx` + `npm run lint` y `npm run build` limpios.

## [0.7.0] - 2026-12-06

### Added
- **Integración completa de cuentas, perfil, sesiones activas y administración (`feat/auth-ui-integration`):**
  - **`src/pages/ProfilePage.tsx`:** edición de perfil (`displayName`, `preferredCompetitionCode`, `bio`), cambio de contraseña con validación de fortaleza y panel en vivo de **sesiones activas** (resumen de dispositivo/navegador, IP, fecha de expiración, revocación individual y cierre global `logoutAll`).
  - **`src/pages/AdminUsersPage.tsx`:** tabla paginada para rol `ADMIN` con búsqueda por correo/usuario/nombre, cambio de rol (`USER` ↔ `ADMIN`) y activación/suspensión de cuentas (protegiendo contra auto-suspensión).
  - **`src/services/authApi.ts` & `src/context/AuthContext.tsx`:** soporte completo para `/v1/me/**`, `/v1/admin/users/**` y `/v1/auth/logout-all`, con refresco silencioso en `401` y lectura dinámica de `VITE_AUTH_API_BASE_URL`.
  - **Cobertura de pruebas (`30/30` en verde):** nuevos tests en `src/services/authApi.test.ts`, `src/pages/ProfilePage.test.tsx` y `src/pages/AdminUsersPage.test.tsx`.

## [0.6.0] - 2026-12-06

### Added
- **Arquitectura de rutas con React Router v7 (`feat/react-router-architecture`):**
  - Rutas públicas del tablero sincronizadas con la URL sin desmontar SSE: `/` (`DashboardPage`), `/en-vivo`, `/liga/:code`.
  - Rutas lazy-loaded para cuentas y administración con layout compartido (`AppPageLayout` + `AccountNav`): `/login`, `/register` (con medidor de fortaleza de contraseña), `/forgot-password`, `/reset-password`, `/favoritos`, `/perfil`, `/admin/usuarios` y fallback 404 (`*`).
  - Base de sesión persistente (`AuthContext`, `authApi.ts` con Access JWT en memoria y cola singleton `refreshPromise` para `/v1/auth/refresh` vía cookie `HttpOnly`) y guards (`RequireAuth`, `RequireAdmin`, `GuestOnly` con prevención de parpadeo vía `isBootstrapping` y protección contra open-redirect en `resolveReturnPath`).
  - Cobertura de navegación y guards en `src/routes/AppRoutes.test.tsx` (`26/26` tests en verde).

## [0.5.5] - 2026-12-06

### Fixed
- **Actualización automática de eventos en vivo en `MatchCenterModal`:**
  - Al cambiar `homeScore`, `awayScore` o `status` vía SSE, el modal realiza un refresco silencioso de `/api/v1/matches/{id}/details` sin borrar los datos visibles ni resetear la pestaña activa (si estás viendo **Eventos**, permaneces en **Eventos** y el gol aparece al instante).
  - Agrega refresco periódico cada 30 s en partidos en vivo (cuando la pestaña del navegador está visible) y hasta 3 reintentos automáticos cada 10 s cuando `homeScore + awayScore` supera los eventos de gol registrados (`GOAL`, `PENALTY_GOAL`, `OWN_GOAL`), mostrando también el botón `↻` cuando falten goles en un partido recién finalizado.
  - Soporte explícito para eventos `MISSED_PENALTY` (diferenciado visualmente de `PENALTY_GOAL` con `(Penal fallado)`).
  - Cobertura añadida en `src/components/MatchCenterModal.test.tsx` (`19/19` tests en verde).

## [0.5.4] - 2026-12-02

### Added
- **Etiquetas relativas de inicio de partido (`src/utils/matchSchedule.ts`, `src/hooks/useNowTick.ts`):**
  - Los partidos programados (`SCHEDULED`/`TIMED`) ahora muestran contexto temporal en la zona horaria local del usuario tanto en `MatchCard` como en `MatchCenterModal`:
    - **`Próximo a iniciar`** (badge cian/teal con indicador pulsante) desde **5 minutos antes** del inicio y hasta 15 minutos después si el proveedor aún no cambia el estado a `IN_PLAY`.
    - **`En X min`** (ej. `En 25 min`) cuando faltan entre 6 y 60 minutos.
    - **`Hoy · HH:mm`** para partidos que se juegan el mismo día calendario local.
    - **`Mañana · HH:mm`** para el día siguiente local, y fecha completa (`dd MMM, HH:mm`) para fechas posteriores.
  - Tooltip nativo (`title`) con la hora/fecha exacta en todas las etiquetas relativas.
  - Hook `useNowTick` compartido en `App.tsx` (intervalo de 30 s activo solo cuando hay partidos próximos visibles + resincronización en `visibilitychange`) para actualizar las etiquetas automáticamente sin depender de SSE.
  - Nueva cobertura de tests (`src/utils/matchSchedule.test.ts` y `src/components/MatchCard.test.tsx`; **`17/17`** tests en verde).

### Changed
- Unificada la lógica de estado de partido entre `MatchCard` y `MatchCenterModal` mediante `getMatchStatusBadge` (corrigiendo además la visualización de estados `POSPUESTO`/`SUSPENDIDO`/`CANCELADO` dentro del modal).

## [0.5.3] - 2026-12-02

### Changed
- **CSP actualizado en `vercel.json`:** autorizados los dominios `https://media.api-sports.io` y `https://*.api-sports.io` en `img-src` para cargar escudos de equipos y emblemas de ligas de **API-Football v3** en producción.
- **Tests (`src/utils/liveStandings.test.ts`):** verificada explícitamente la proyección aditiva en vivo para `api-football` (sus `/standings` son pre-partido, a diferencia de `football-data-org`).

## [0.5.2] - 2026-12-02

### Fixed
- **Evitado doble conteo en tabla en vivo con `football-data-org` (`src/utils/liveStandings.ts`, `src/components/StandingsTable.tsx`, `src/App.tsx`):**
  - `football-data.org` ya incluye en `/standings` los resultados provisionales de los partidos `IN_PLAY`/`PAUSED`; ahora el frontend detecta mediante `providerIncludesLiveStandings(health?.provider)` y el timestamp `updatedAt >= utcDate` cuándo el partido ya viene contabilizado para no volver a sumar `+1 PJ` ni `+3/+1 PTS`.
  - En modo **Oficial**, deriva la tabla pre-partido restando el partido en curso para conservar consistencia exacta al alternar `En vivo | Oficial` y calcular correctamente los deltas de posición (`▲`/`▼`).
  - Agregados tests unitarios y de componente (`liveStandings.test.ts`, `StandingsTable.test.tsx`, `8/8` tests en verde).

## [0.5.1] - 2026-11-30

### Added
- **ESLint 9 (`eslint.config.js`):** configuración flat con `typescript-eslint`, `eslint-plugin-react-hooks` y `eslint-plugin-react-refresh` (`npm run lint`).
- **Testing automatizado (`vitest.config.ts`):** Vitest + JSDOM + React Testing Library (`npm run test` / `npm run test:watch`) con suites iniciales para `liveStandings.ts`, `StandingsTable` y `MatchCenterModal`.
- **GitHub Actions CI (`.github/workflows/ci.yml`):** verificación automática en `push` y `pull_request` sobre `develop` y `main` ejecutando `npm ci`, `lint`, `test` y `build` con permisos mínimos (`contents: read`) y cancelación de corridas obsoletas.
- **Accesibilidad en vivo (`App.tsx` + `App.css`):** región `.sr-only` con `aria-live="polite"` para anunciar actualizaciones de marcador en tiempo real a lectores de pantalla.

### Changed
- **Seguridad HTTP en producción (`vercel.json`):** agregados headers `Content-Security-Policy` (restringido a `self`, Google Fonts, ESPN/football-data crests y API Railway), `Permissions-Policy` y `Strict-Transport-Security`.

### Fixed
- Protección defensiva sobre `Element.scrollTo` al cambiar de pestaña en `MatchCenterModal` para entornos sin implementación nativa (como JSDOM o navegadores antiguos).

## [0.5.0] - 2026-11-30

### Added
- **Tabla de posiciones en tiempo real (`liveStandings.ts` + `StandingsTable`):**
  - Proyección instantánea de `PJ`, `G/E/P`, `DG`, `PTS`, reordenamiento por conferencia/grupo y actualización dinámica de colores de zona de clasificación/descenso usando los partidos `IN_PLAY` / `PAUSED` recibidos vía SSE.
  - Selector **`En vivo | Oficial`** (activo en `En vivo` por defecto cuando hay partidos en curso) con banner de estado accesible (`aria-live="polite"`).
  - Chips interactivos de marcador y minuto junto a cada equipo en juego (abren directamente `MatchCenterModal`), indicadores de movimiento de puesto (`▲`/`▼`), delta de puntos (`+3`/`+1`), ficha pulsante en la columna de **Racha** e indicador en pestañas de grupos/conferencias con partidos activos.

### Changed
- **UX, transiciones y scrollbar de `MatchCenterModal`:**
  - Altura estable y consistente en desktop (`min(84vh, 760px)`) y móvil (`88vh`) para eliminar saltos bruscos al cargar datos o cambiar de pestaña.
  - Animaciones suaves de entrada, salida (`is-closing`) y cambio de pestaña (`mcTabPanelIn`), con retorno suave al tope del scroll y respeto a `prefers-reduced-motion`.
  - Scrollbar oscuro minimalista personalizado (`scrollbar-width: thin`, `::-webkit-scrollbar` con acento esmeralda al hover, `scrollbar-gutter: stable` y `overscroll-behavior: contain`).
  - Gestión de foco accesible (*focus trap* con `Tab`/`Shift+Tab`, enfoque inicial al abrir y restauración del foco al cerrar).

## [0.4.0] - 2026-11-30

### Added
- **Match Center (`MatchCenterModal`):** modal en desktop y bottom-sheet en móvil accesible desde cada `MatchCard` (`Centro del partido →` / `Previa y detalle →`), sincronizado en vivo con SSE y con ficha de estadio, asistencia y árbitro.
  - Pestaña **Estadísticas:** 4 bloques agrupados (Ataque, Pases y distribución, Defensa y portería, Disciplina) con hasta 28 métricas comparativas.
  - Pestaña **Eventos:** cronología visual local/visita de goles (incl. penal, autogol y asistencias), tarjetas, sustituciones, VAR, entretiempo y final.
  - Pestaña **Alineaciones:** formación táctica, titulares y suplentes con 2 columnas en desktop y selector por equipo en móvil.
  - Pestaña **Previa:** comparativa en tabla (`Posición`, `Puntos`, `GF/PJ`, `GC/PJ`) y últimos 5 partidos oficiales con badges claros `LOC`/`VIS`, competición y marcador propio primero.
- **Estadísticas de Liga (`LeagueStatsPanel`):** pestaña `Estadísticas` junto a `Posiciones` en desktop y `Partidos | Posiciones | Estadísticas` en móvil/tablet con carga bajo demanda, tarjetas KPI (`Mejor ataque`, `Mejor defensa`, `Mejor rendimiento PPG`) y ranking interactivo de **Goleadores** y **Asistidores**.

## [0.3.0] - 2026-11-30

### Added
- Navegación multi-grupo y por conferencias en `StandingsTable`: pestañas `[ Conferencia Este | Conferencia Oeste | Todas ]` en `MLS`, `[ Zona A | Zona B | Todas ]` en `ARG` y filtro rápido con vista apilada de grupos A–H en `CLI`.
- Destacado visual semántico de zonas de clasificación y descenso por liga (indicador lateral + badge de posición) con leyenda automática visible en la cabecera de la tabla.
- Optimización de escudos y emblemas (`OptimizedImage` + `imageUrl.ts` + `preconnect` a `a.espncdn.com`): redimensionamiento vía ESPN CDN combiner (~85% menos peso), fallback encadenado, micro-skeleton circular y fade-in sin saltos de layout.
- Skeletons de carga con animación *shimmer* (`MatchesSkeleton`, `StandingsSkeleton`, `SidebarLeaguesSkeleton`) para carga inicial y cambios de liga bajo demanda.

### Changed
- Columna `"Info / Racha"` unificada a **`"Racha → últ."`** con pastillas en español (`G / E / P`), orden cronológico (más reciente resaltado a la derecha con tooltip), etiqueta `"Sin datos"` cuando falta racha y ocultamiento automático de la columna en grupos sin datos.

## [0.2.0] - 2026-11-30

### Added
- Barra horizontal **En vivo ahora** (`LiveNowStrip`) con salto directo y resaltado del partido seleccionado.
- Filtros rápidos por estado (`Todos`, `En vivo`, `Próximos`, `Finalizados`) y ordenamiento dinámico (`IN_PLAY`/`PAUSED` → `SCHEDULED` → `FINISHED`).
- Pestañas segmentadas `Partidos | Posiciones` bajo `1120px` y navegación sticky horizontal de ligas en móvil (`<= 860px`).
- `ErrorBoundary` en el arranque de la aplicación con acciones de reintento y recarga.
- Botón **Reintentar** en el banner de error para reintentar carga REST y reconexión SSE.
- Indicador discreto de versión (`v0.2.0` y versión API reportada por `/api/v1/health`) en el pie del sidebar.

### Changed
- **Resiliencia SSE (`useLiveStream`):** detección de `EventSource.CLOSED`, reconexión por backoff exponencial con jitter (`2s → 30s`), fallback polling cada `20s` y resincronización REST automática al reconectar.
- **Cliente HTTP (`api.ts`):** `AbortController` con timeout (`12s`), soporte de `signal` externo y parseo RFC 7807 `ProblemDetail` vía `ApiError`.
- **Carga inicial (`App.tsx`):** reducida de 12+ requests secuenciales a 3 requests paralelos (`/health`, `/competitions`, `/matches/live`) con `Promise.allSettled`, carga prioritaria de liga activa y carga bajo demanda de otras ligas.
- **UX Móvil (`MatchCard` + `App.css`):** diseño compacto de 2 filas en pantallas `<= 600px` sin truncar nombres, énfasis visual en ganador/perdedor y soporte para `POSTPONED`/`SUSPENDED`/`CANCELLED`, `fouls` y `redCards`.

### Fixed
- Eliminada la *race condition* inicial donde las respuestas REST sobrescribían eventos SSE recién recibidos.
- Corregida la mutación de refs durante el render en `useLiveStream`.
- Limpieza automática del banner de error al cargar correctamente otra competición y reseteo de fallback de escudos/emblemas al actualizar su URL.
- Eliminación de overflow horizontal en móvil y limpieza segura de timers de animación/foco al desmontar.

## [0.1.0] - 2026-11-28

### Added
- Dashboard inicial en tiempo real con React 19, TypeScript y Vite 6 conectado por REST y SSE al backend `pichanguinha-fc`.
- Despliegue en Vercel con rewrites SPA y headers de seguridad básicos.
