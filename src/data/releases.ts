export type ReleaseComponent = 'web' | 'api' | 'auth';

export type ChangeCategory = 'added' | 'changed' | 'fixed' | 'docs';

export interface ReleaseChange {
  category: ChangeCategory;
  text: string;
}

export interface ReleaseEntry {
  id: string;
  component: ReleaseComponent;
  version: string;
  date: string;
  title: string;
  summary: string;
  isLatestForComponent?: boolean;
  changes: ReleaseChange[];
}

export const COMPONENT_META: Record<
  ReleaseComponent,
  { label: string; shortLabel: string; repoName: string; fallbackVersion: string }
> = {
  web: {
    label: 'Web (Frontend)',
    shortLabel: 'Web',
    repoName: 'pichanguinha-fc-web',
    fallbackVersion: __APP_VERSION__,
  },
  api: {
    label: 'Core API (Fútbol)',
    shortLabel: 'Core API',
    repoName: 'pichanguinha-fc',
    fallbackVersion: '0.7.1',
  },
  auth: {
    label: 'Auth API (Seguridad)',
    shortLabel: 'Auth API',
    repoName: 'pichanguinha-auth',
    fallbackVersion: '0.3.0',
  },
};

export const CATEGORY_META: Record<ChangeCategory, { label: string }> = {
  added: { label: 'Nuevo' },
  changed: { label: 'Mejora' },
  fixed: { label: 'Corrección' },
  docs: { label: 'Docs' },
};

/**
 * Historial oficial de lanzamientos de los 3 repositorios del ecosistema Pichanguinha FC,
 * ordenado cronológicamente desde las versiones más recientes hasta el lanzamiento inicial.
 */
export const RELEASES: ReleaseEntry[] = [
  {
    id: 'web-0.13.1',
    component: 'web',
    version: '0.13.1',
    date: '2026-12-09',
    title: 'Optimización PageSpeed Insights: CLS ~0, Fuentes Auto-hospedadas, SEO 100 y Cero Errores 401',
    summary:
      'Eliminación de saltos de diseño (CLS) al cargar el tablero, fuentes Inter y JetBrains Mono servidas desde el propio dominio, skeletons compuestos por GPU, silencio de 401 en visitantes anónimos y mejoras SEO/Seguridad.',
    isLatestForComponent: true,
    changes: [
      {
        category: 'fixed',
        text: 'Eliminado el desplazamiento CLS en escritorio y móviles reservando skeletons de filtros y pestañas antes de recibir los partidos y ampliando la altura inicial del esqueleto para mantener el pie de página estable bajo el pliegue.',
      },
      {
        category: 'changed',
        text: 'Reemplazada la animación CSS de skeleton-shimmer a opacidad compuesta por GPU (eliminando >100 advertencias de animaciones no compuestas) e integradas fuentes locales con @fontsource/inter y @fontsource/jetbrains-mono sin bloqueo de renderizado.',
      },
      {
        category: 'changed',
        text: 'Añadida bandera de sesión local (sessionHint) en AuthContext para evitar llamadas /auth/refresh (401) en visitantes anónimos, junto con fetchPriority en escudos visibles y separación de chunks vendor-react / vendor-icons.',
      },
      {
        category: 'added',
        text: 'Agregados meta description, theme-color, favicon.svg, robots.txt, llms.txt, cabecera Cross-Origin-Opener-Policy, HSTS preload y caché inmutable para assets en vercel.json.',
      },
    ],
  },
  {
    id: 'web-0.13.0',
    component: 'web',
    version: '0.13.0',
    date: '2026-12-09',
    title: 'URL Compartible por Partido, Resumen YouTube Prioritario e Iconografía Lucide',
    summary:
      'Cada partido cuenta ahora con su propia página dedicada y compartible (/partido/:id/:slug), priorización automática de resúmenes en YouTube activos y renovación integral de iconos vectoriales.',
    changes: [
      {
        category: 'added',
        text: 'Nueva ruta pública y página dedicada por partido (/partido/:id/:slug) con marcador en vivo por SSE, botón Compartir integrado en la ficha del partido (hoja nativa móvil o portapapeles con toast), pestañas sincronizadas por ?tab= y mini-tabla contextual.',
      },
      {
        category: 'changed',
        text: 'En partidos finalizados con resumen de YouTube activo, la pestaña Resumen aparece primero y se abre automáticamente sobre las estadísticas sin consumir cuota adicional.',
      },
      {
        category: 'changed',
        text: 'Migración de la iconografía de la aplicación (barra superior, pestañas, favoritos, eventos y formularios) a iconos SVG nítidos de lucide-react y tarjetas disciplinarias CSS.',
      },
      {
        category: 'fixed',
        text: 'Mejora de contraste en Modo Día (Soft Slate) para las etiquetas LOC/VIS y resultados G/E/P en la sección de partidos previos.',
      },
    ],
  },
  {
    id: 'api-0.7.1',
    component: 'api',
    version: '0.7.1',
    date: '2026-12-09',
    title: 'Detección de Resumen YouTube Activo en MatchDetailResponse (Cero Cuota)',
    summary:
      'Adjunta en el detalle del partido el resumen de YouTube ya cacheado o curado por Admin mediante lectura directa en PostgreSQL.',
    isLatestForComponent: true,
    changes: [
      {
        category: 'added',
        text: 'Nuevo campo opcional highlights en GET /api/v1/matches/{id}/details servido desde match_media_cache sin consumir cuota de YouTube Data API.',
      },
    ],
  },
  {
    id: 'web-0.12.1',
    component: 'web',
    version: '0.12.1',
    date: '2026-12-09',
    title: 'Corrección de superposición al hacer scroll en móviles',
    summary:
      'Ajuste de jerarquía de capas (z-index) en pantallas móviles para que la barra de perfil y tema pase siempre por debajo de la cabecera fija de ligas.',
    changes: [
      {
        category: 'fixed',
        text: 'Se elevó la cabecera móvil fija (.sidebar a z-index: 60) sobre la barra superior (.topbar en z-index: 10), evitando que el botón de perfil y controles se superpongan al deslizar.',
      },
      {
        category: 'fixed',
        text: 'Se protegió la visibilidad de la cabecera de marca en móviles cuando la barra lateral estaba colapsada previamente en escritorio.',
      },
      {
        category: 'added',
        text: 'Nueva prueba de regresión de scroll y capas en Chrome real (npm run test:ui) validando elementFromPoint en viewport móvil 390×844.',
      },
    ],
  },
  {
    id: 'web-0.12.0',
    component: 'web',
    version: '0.12.0',
    date: '2026-12-09',
    title: 'Preferencias Persistentes (12h/24h + Tema), Menú Agrupado, Dónde Ver y Resúmenes YouTube',
    summary:
      'Personalización sincronizada por cuenta de usuario, nueva navegación compacta por categorías en escritorio y móvil, canales oficiales en Chile/LATAM y resúmenes YouTube bajo demanda.',
    changes: [
      {
        category: 'added',
        text: 'Selector de formato horario 24h / 12h sincronizado junto al Tema Nocturno/Día directamente con tu cuenta de usuario y reflejado en partidos, eventos y sesiones.',
      },
      {
        category: 'added',
        text: 'Menú de perfil agrupado por categorías (Cuenta, Plataforma, Preferencias) en escritorio y móvil, eliminando el punto verde flotante al colapsar la barra lateral.',
      },
      {
        category: 'added',
        text: 'Guía "Dónde ver" (prioridad Chile 🇨🇱 y cobertura LATAM 🌎) en partidos próximos/en vivo y pestaña "▶ Resumen" en YouTube bajo demanda para partidos finalizados (con curación Admin).',
      },
      {
        category: 'changed',
        text: 'Simulador en vivo en un clic para cuentas ADMIN sin solicitar API Key y nueva suite de auditoría visual automática en Chrome real (npm run test:ui).',
      },
      {
        category: 'fixed',
        text: 'Corregida la cabecera móvil en una sola fila sin perfil duplicado, contraste WCAG en Modo Día sobre /favoritos, EN VIVO AHORA y contadores verdes de ligas, y eliminado warning de browsing-topics en Chrome.',
      },
    ],
  },
  {
    id: 'api-0.7.0',
    component: 'api',
    version: '0.7.0',
    date: '2026-12-09',
    title: 'Catálogo de Transmisión Chile / LATAM y Resúmenes YouTube con Caché DB',
    summary:
      'Exposición de canales oficiales por torneo y partido (con overrides administrativos) y motor híbrido bajo demanda para resúmenes en YouTube con caché permanente en PostgreSQL.',
    changes: [
      {
        category: 'added',
        text: 'BroadcastCatalogService resuelve señales de TV, Streaming y TV Abierta priorizando Chile y con respaldo Latinoamérica (MLS/Apple TV) dentro del Match Center.',
      },
      {
        category: 'added',
        text: 'YouTubeHighlightsService + migración Flyway V4 (match_media_cache): solo consulta partidos finalizados, guarda caché en PostgreSQL y ofrece fallback directo a YouTube.',
      },
      {
        category: 'added',
        text: 'Nuevos endpoints públicos y administrativos (/api/v1/matches/{id}/media y /api/v1/admin/matches/{id}/{media,broadcast}) documentados en Swagger.',
      },
    ],
  },
  {
    id: 'auth-0.3.0',
    component: 'auth',
    version: '0.3.0',
    date: '2026-12-09',
    title: 'Persistencia de Preferencias de Visualización (12h/24h y Tema)',
    summary:
      'Sincronización multi-dispositivo de preferencias personales de interfaz directamente en la cuenta PostgreSQL de cada usuario.',
    isLatestForComponent: true,
    changes: [
      {
        category: 'added',
        text: 'Migración Flyway V2__add_user_preferences.sql añadiendo columnas time_format y preferred_theme en users.',
      },
      {
        category: 'added',
        text: 'Nuevo endpoint PATCH /api/v1/me/preferences y soporte en UserProfileResponse / UpdateProfileRequest con pruebas de integración y Swagger.',
      },
    ],
  },
  {
    id: 'web-0.11.1',
    component: 'web',
    version: '0.11.1',
    date: '2026-12-09',
    title: 'Estabilización Visual: Drawer Móvil en Portal, Sidebar de Escritorio y Contraste Diurno',
    summary:
      'Correcciones de interfaz en producción tras pruebas de usuario: drawer móvil sobre todo el contenido, alineación del botón de colapso en escritorio y contraste WCAG en Modo Día Soft Slate.',
    changes: [
      {
        category: 'fixed',
        text: 'Drawer móvil de AccountNav renderizado en document.body mediante React createPortal (z-index: 2000 y bloqueo de scroll) para superponerse siempre sobre tarjetas y headers.',
      },
      {
        category: 'fixed',
        text: 'Corregida la especificidad de .conn-badge.mobile-conn-badge para ocultar el indicador móvil en escritorio y alinear limpiamente el título y el botón « en la barra lateral.',
      },
      {
        category: 'fixed',
        text: 'Ajustado el contraste del Modo Día ("Soft Slate") en encabezados de tabla, puntos, diferencia de goles, zonas, rachas, KPIs, badges y modal Match Center.',
      },
    ],
  },
  {
    id: 'web-0.11.0',
    component: 'web',
    version: '0.11.0',
    date: '2026-12-09',
    title: 'Modo Día Soft Slate, Drawer Móvil, Toasts de Alta Visibilidad y Responsividad Total',
    summary:
      'Rediseño integral de usabilidad y arquitectura de información: tema Día/Nocturno, menú lateral contraíble, notificaciones Toast con escudo en goles favoritos, tarjetas móviles y nuevo pie de página.',
    changes: [
      {
        category: 'added',
        text: 'Modo Día ("Soft Slate") y Modo Nocturno con paleta de alto contraste y persistencia automática.',
      },
      {
        category: 'added',
        text: 'Notificaciones Toast flotantes con acento Dorado/Ámbar + escudo del club para goles de equipos favoritos y Cian para acciones de cuenta.',
      },
      {
        category: 'added',
        text: 'Menú izquierdo de ligas contraíble en escritorio (270px ↔ 76px) y Drawer móvil desplegable de derecha a izquierda para cuenta, plataforma y tema.',
      },
      {
        category: 'added',
        text: 'Nuevo Pie de Página (AppFooter) con enlaces a los 3 repositorios GitHub, Novedades, API Docs y botón ↑ Subir, despejando la barra superior.',
      },
      {
        category: 'fixed',
        text: 'Corregido el tamaño del botón "Ir a iniciar sesión" en recuperación de contraseña, tarjetas full-responsive en Sesiones Activas y Administración de Usuarios, y unificación visual de /novedades.',
      },
    ],
  },
  {
    id: 'web-0.10.0',
    component: 'web',
    version: '0.10.0',
    date: '2026-12-08',
    title: 'Apartado público de Historial de Versiones y Novedades (/novedades)',
    summary:
      'Nueva vista interactiva accesible para cualquier visitante donde consultar el progreso histórico de Web, Core API y Auth API junto al estado real en vivo.',
    changes: [
      {
        category: 'added',
        text: 'Nueva ruta pública /novedades con tarjetas de versiones activas en vivo (Web, Core API y Auth API), timeline completo, filtros por servicio/categoría y buscador instantáneo.',
      },
      {
        category: 'added',
        text: 'Accesos directos desde la barra superior (Novedades), el pie de versión del sidebar y la cabecera de páginas de cuenta.',
      },
      {
        category: 'changed',
        text: 'Integración no intrusiva con GET /api/v1/health de ambos backends con respaldo automático si algún servicio no responde.',
      },
    ],
  },
  {
    id: 'web-0.9.3',
    component: 'web',
    version: '0.9.3',
    date: '2026-12-08',
    title: 'Guía principal de onboarding multi-dispositivo',
    summary:
      'Documentación pensada para que cualquier desarrollador pueda levantar los 3 repositorios desde cero en macOS, Linux o Windows.',
    changes: [
      {
        category: 'docs',
        text: 'README principal reescrito con diagrama de arquitectura, explicación sencilla de SSE + cookie HttpOnly + JWKS, mapa de las rutas SPA y guía en 5 pasos.',
      },
      {
        category: 'changed',
        text: '.env.example preparado por defecto para desarrollo local completo con pichanguinha-auth en :8082.',
      },
    ],
  },
  {
    id: 'api-0.6.2',
    component: 'api',
    version: '0.6.2',
    date: '2026-12-08',
    title: 'Swagger ultra-descriptivo en todos los DTOs y guía multi-dispositivo',
    summary:
      'Documentación interactiva OpenAPI 3 ampliada con contexto funcional en cada endpoint, servidor y esquema de respuesta.',
    changes: [
      {
        category: 'docs',
        text: 'Anotación @Schema completa con descripciones y ejemplos en los 9 DTOs de respuesta y todos los registros internos del Match Center.',
      },
      {
        category: 'docs',
        text: 'Guía paso a paso integrada en Swagger UI para probar endpoints públicos, favoritos con Bearer JWT y sincronización administrativa.',
      },
    ],
  },
  {
    id: 'auth-0.2.2',
    component: 'auth',
    version: '0.2.2',
    date: '2026-12-08',
    title: 'Swagger completo en Auth API y onboarding paso a paso',
    summary:
      'Todos los endpoints y 22 DTOs de autenticación documentados en detalle con su finalidad y efecto interno.',
    changes: [
      {
        category: 'docs',
        text: 'Anotaciones @Schema y @Operation ampliadas en AuthController, TwoFactorController, UserProfileController, AdminUserController, JwksController y HealthController.',
      },
      {
        category: 'docs',
        text: 'README didáctico para levantar PostgreSQL aislado (pichanguinha_auth) y probar recuperación de contraseña local sin cuenta de correo.',
      },
    ],
  },
  {
    id: 'web-0.9.2',
    component: 'web',
    version: '0.9.2',
    date: '2026-12-08',
    title: 'Estrategia de entornos Local, Pruebas (Staging) y Producción',
    summary:
      'Definición de aislamiento completo entre rama develop (Staging) y main (Producción) con dominio propio www.pichanguinha.dev.',
    changes: [
      {
        category: 'docs',
        text: 'Creación de docs/ENVIRONMENTS.md y actualización de DEPLOY.md con DNS Cloudflare (Solo DNS) y Vercel Preview.',
      },
    ],
  },
  {
    id: 'api-0.6.1',
    component: 'api',
    version: '0.6.1',
    date: '2026-12-08',
    title: 'Servidores OpenAPI multi-entorno y estrategia Staging',
    summary:
      'Selector de entornos en Swagger UI (auto-detectado, Producción y Local) junto a la guía de aislamiento de ambientes.',
    changes: [
      {
        category: 'docs',
        text: 'OpenApiConfig actualizado con servidores multi-entorno y respuestas RFC 7807 documentadas en equipos, favoritos y administración.',
      },
    ],
  },
  {
    id: 'auth-0.2.1',
    component: 'auth',
    version: '0.2.1',
    date: '2026-12-08',
    title: 'Despliegue productivo en auth.pichanguinha.dev + Resend y Swagger',
    summary:
      'Configuración productiva en Railway con PostgreSQL dedicado y envío de correos transaccionales vía Resend (mail.pichanguinha.dev).',
    changes: [
      {
        category: 'docs',
        text: 'Swagger UI inicial para los 6 controladores de autenticación, guía DEPLOY.md y separación de ambientes Local / Staging / Producción.',
      },
    ],
  },
  {
    id: 'web-0.9.1',
    component: 'web',
    version: '0.9.1',
    date: '2026-12-08',
    title: 'Content-Security-Policy para dominio propio *.pichanguinha.dev',
    summary:
      'Habilitación de comunicaciones seguras en Vercel hacia api.pichanguinha.dev y auth.pichanguinha.dev.',
    changes: [
      {
        category: 'changed',
        text: 'Actualizada la cabecera Content-Security-Policy (connect-src) en vercel.json para soportar el subdominio propio en producción.',
      },
    ],
  },
  {
    id: 'web-0.9.0',
    component: 'web',
    version: '0.9.0',
    date: '2026-12-06',
    title: 'Recuperación de contraseña y Verificación en Dos Pasos (2FA TOTP)',
    summary:
      'Protección adicional de cuentas mediante códigos temporales de 6 dígitos con QR generado localmente en el navegador.',
    changes: [
      {
        category: 'added',
        text: 'Panel 2FA en /perfil con generación de código QR local, clave manual Base32, 8 códigos de respaldo XXXX-XXXX, regeneración y desactivación protegida.',
      },
      {
        category: 'added',
        text: 'Paso automático de desafío 2FA en /login y flujo completo de /forgot-password + /reset-password con guía de requisitos.',
      },
    ],
  },
  {
    id: 'auth-0.2.0',
    component: 'auth',
    version: '0.2.0',
    date: '2026-12-06',
    title: 'Motor 2FA TOTP cifrado con AES-256-GCM y recuperación por correo',
    summary:
      'Implementación completa de segundo factor RFC 6238 y restablecimiento seguro de contraseñas sin enumeración de cuentas.',
    changes: [
      {
        category: 'added',
        text: 'TotpService con secretos cifrados en reposo (AES-256-GCM), códigos de respaldo Argon2id y desafío temporal de 5 minutos en /api/v1/auth/2fa/verify.',
      },
      {
        category: 'added',
        text: 'PasswordRecoveryService con tokens opacos de 30 min (SHA-256), envío por Resend o log local y revocación inmediata de sesiones al cambiar contraseña.',
      },
    ],
  },
  {
    id: 'web-0.8.0',
    component: 'web',
    version: '0.8.0',
    date: '2026-12-06',
    title: 'Equipos favoritos (★) integrados en tabla, Match Center y /favoritos',
    summary:
      'Seguimiento personalizado de clubes con actualización optimista, buscador debounced y agenda de partidos.',
    changes: [
      {
        category: 'added',
        text: 'Vista /favoritos con buscador de equipos en vivo, chips de clubes seguidos y agenda de partidos propios.',
      },
      {
        category: 'added',
        text: 'Botones ★ / ☆ discretos junto a cada club en StandingsTable y MatchCenterModal con reintento automático tras refresh de token.',
      },
    ],
  },
  {
    id: 'api-0.6.0',
    component: 'api',
    version: '0.6.0',
    date: '2026-12-06',
    title: 'Resource Server JWT RS256 vía JWKS y API de Equipos Favoritos',
    summary:
      'Validación stateless de sesiones emitidas por pichanguinha-auth sin compartir secretos ni base de usuarios.',
    changes: [
      {
        category: 'added',
        text: 'JwksJwtVerifier con caché de llaves públicas de /.well-known/jwks.json y recarga automática ante rotación de kid.',
      },
      {
        category: 'added',
        text: 'Migración Flyway V3 y nuevos endpoints /api/v1/teams y /api/v1/me/favorites/** con carga en lote sin consultas N+1.',
      },
    ],
  },
  {
    id: 'web-0.7.0',
    component: 'web',
    version: '0.7.0',
    date: '2026-12-06',
    title: 'Perfil de usuario, sesiones activas por dispositivo y panel Admin',
    summary:
      'Control completo de identidad desde la web: edición de perfil, historial de dispositivos conectados y gestión de usuarios.',
    changes: [
      {
        category: 'added',
        text: 'Vista /perfil para actualizar nombre, biografía y liga favorita, cambiar contraseña y revocar sesiones activas o cerrar todos los dispositivos.',
      },
      {
        category: 'added',
        text: 'Vista /admin/usuarios exclusiva para rol ADMIN con tabla paginada, búsqueda, cambio de rol y suspensión/reactivación.',
      },
    ],
  },
  {
    id: 'web-0.6.0',
    component: 'web',
    version: '0.6.0',
    date: '2026-12-06',
    title: 'Arquitectura multi-ruta con React Router v7 y sesiones persistentes',
    summary:
      'URLs limpias y compartibles para ligas (/liga/:code), partidos en vivo (/en-vivo) y sistema de cuentas que sobrevive al F5.',
    changes: [
      {
        category: 'added',
        text: 'Enrutamiento completo con guards (RequireAuth, RequireAdmin, GuestOnly) y carga diferida de páginas de cuenta sin cortar el stream SSE.',
      },
      {
        category: 'added',
        text: 'Access JWT guardado solo en memoria RAM y restauración transparente al recargar usando cookie HttpOnly.',
      },
    ],
  },
  {
    id: 'auth-0.1.0',
    component: 'auth',
    version: '0.1.0',
    date: '2026-12-06',
    title: 'Lanzamiento inicial del microservicio de identidad pichanguinha-auth',
    summary:
      'Base criptográfica dedicada con Argon2id, JWT RS256, rotación de cookies HttpOnly y detección de robo de sesión.',
    changes: [
      {
        category: 'added',
        text: 'Hashing de contraseñas Argon2id, firma asimétrica RSA-2048 publicada vía JWKS y rotación de refresh tokens por family_id.',
      },
      {
        category: 'added',
        text: 'Rate limiting por IP en endpoints de autenticación y respuestas de error estandarizadas RFC 7807.',
      },
    ],
  },
  {
    id: 'web-0.5.5',
    component: 'web',
    version: '0.5.5',
    date: '2026-12-06',
    title: 'Actualización automática de goles en la pestaña Eventos del Match Center',
    summary:
      'Cuando se anota un gol mientras observas el Match Center, los eventos se sincronizan sin resetear tu pestaña actual.',
    changes: [
      {
        category: 'fixed',
        text: 'Refresco silencioso en MatchCenterModal al cambiar marcador o estado vía SSE, con reintentos si el proveedor demora en publicar eventos y soporte para penales fallados (MISSED_PENALTY).',
      },
    ],
  },
  {
    id: 'api-0.5.2',
    component: 'api',
    version: '0.5.2',
    date: '2026-12-06',
    title: 'Invalidación inmediata de caché de eventos tras goles en vivo',
    summary:
      'El backend descarta automáticamente la caché del Match Center apenas cambia el marcador.',
    changes: [
      {
        category: 'fixed',
        text: 'MatchInsightsService reduce el TTL a 5 s cuando el marcador supera a los eventos de gol registrados y distingue correctamente penales fallados de penales convertidos.',
      },
    ],
  },
  {
    id: 'web-0.5.4',
    component: 'web',
    version: '0.5.4',
    date: '2026-12-02',
    title: 'Horarios relativos de inicio en tu zona horaria local',
    summary:
      'Los próximos partidos muestran cuenta regresiva y etiquetas claras como "Próximo a iniciar", "En 25 min", "Hoy" o "Mañana".',
    changes: [
      {
        category: 'added',
        text: 'Etiquetas temporales relativas actualizadas cada 30 s en tarjetas y Match Center con tooltip de hora exacta.',
      },
      {
        category: 'changed',
        text: 'Unificación de badges para partidos pospuestos, suspendidos y cancelados.',
      },
    ],
  },
  {
    id: 'api-0.5.1',
    component: 'api',
    version: '0.5.1',
    date: '2026-12-02',
    title: 'Consistencia inmediata de tablas tras el pitazo final',
    summary:
      'Evita caídas temporales en puntos y posiciones mientras el proveedor externo consolida su tabla oficial.',
    changes: [
      {
        category: 'fixed',
        text: 'StandingsReconciliationService mantiene los puntos y goles de partidos recién finalizados sin duplicarlos cuando el proveedor oficial se actualiza.',
      },
    ],
  },
  {
    id: 'api-0.5.0',
    component: 'api',
    version: '0.5.0',
    date: '2026-12-02',
    title: 'Integración de API-Football v3 (Plan Pro) y Bundesliga',
    summary:
      'Cobertura ampliada a 9 ligas con estadísticas avanzadas (incluyendo Goles Esperados xG), alineaciones y líderes.',
    changes: [
      {
        category: 'added',
        text: 'Soporte para API-Football v3 con feed en vivo en una sola llamada, Bundesliga (BL1), métricas xG, cronología VAR y tablas multi-grupo.',
      },
    ],
  },
  {
    id: 'web-0.5.2',
    component: 'web',
    version: '0.5.2',
    date: '2026-12-02',
    title: 'Precisión en tabla en vivo y soporte CSP para escudos oficiales',
    summary:
      'Eliminado el doble conteo según proveedor y autorizados escudos de media.api-sports.io.',
    changes: [
      {
        category: 'fixed',
        text: 'Detección automática de proveedores que ya proyectan marcadores en vivo dentro de su tabla oficial (v0.5.2) y soporte CSP para escudos de API-Football (v0.5.3).',
      },
    ],
  },
  {
    id: 'api-0.4.2',
    component: 'api',
    version: '0.4.2',
    date: '2026-12-02',
    title: 'Modo KICKOFF_WATCH, SSE asíncrono y optimización de consultas',
    summary:
      'Mayor estabilidad del servidor ante picos de partidos, telemetría en /health y eliminación de consultas N+1.',
    changes: [
      {
        category: 'added',
        text: 'Detección temprana de inicios de partido cada 60 s (KICKOFF_WATCH) y métricas de polling en /api/v1/health.',
      },
      {
        category: 'changed',
        text: 'Llamadas HTTP externas fuera de transacciones SQL, broadcasts SSE asíncronos y carga en lote de estadísticas (v0.4.1).',
      },
    ],
  },
  {
    id: 'web-0.5.1',
    component: 'web',
    version: '0.5.1',
    date: '2026-11-30',
    title: 'Suite de calidad CI/CD, ESLint, Vitest y seguridad HTTP',
    summary:
      'Integración continua automatizada en GitHub Actions, pruebas de componentes y cabeceras de seguridad en Vercel.',
    changes: [
      {
        category: 'added',
        text: 'ESLint 9, Vitest + React Testing Library, workflow CI y región accesible aria-live para goles en vivo.',
      },
      {
        category: 'changed',
        text: 'Cabeceras Strict-Transport-Security, Permissions-Policy y Content-Security-Policy estricta.',
      },
    ],
  },
  {
    id: 'web-0.5.0',
    component: 'web',
    version: '0.5.0',
    date: '2026-11-30',
    title: 'Tabla de posiciones proyectada en vivo (En vivo | Oficial)',
    summary:
      'Visualiza cómo cambia la tabla de tu liga minuto a minuto mientras se juegan los partidos.',
    changes: [
      {
        category: 'added',
        text: 'Selector En vivo | Oficial con indicadores de subida/bajada (▲/▼), puntos sumados (+3/+1), chips clickeables hacia el Match Center y scrollbar minimalista.',
      },
    ],
  },
  {
    id: 'web-0.4.0',
    component: 'web',
    version: '0.4.0',
    date: '2026-11-30',
    title: 'Match Center completo y Estadísticas de Liga',
    summary:
      'Modal de análisis profundo por partido (ataque, posesión, eventos, alineaciones y previa) más rankings de goleadores.',
    changes: [
      {
        category: 'added',
        text: 'MatchCenterModal con 4 pestañas (Estadísticas, Eventos, Alineaciones, Previa) y panel LeagueStatsPanel con KPIs y Top Goleadores / Asistidores.',
      },
    ],
  },
  {
    id: 'api-0.4.0',
    component: 'api',
    version: '0.4.0',
    date: '2026-11-30',
    title: 'API de Match Center, Goleadores y Tablas Multi-grupo',
    summary:
      'Endpoints enriquecidos con estadísticas agrupadas, alineaciones, forma reciente y zonas de clasificación.',
    changes: [
      {
        category: 'added',
        text: 'Nuevos endpoints /api/v1/matches/{id}/details y /api/v1/competitions/{code}/leaders con caché TTL.',
      },
      {
        category: 'added',
        text: 'Migración Flyway V2 con grupos/conferencias y zonas de clasificación (v0.3.0) + soporte de Primera División Chile, Liga Argentina y MLS (v0.2.0).',
      },
    ],
  },
  {
    id: 'web-0.3.0',
    component: 'web',
    version: '0.3.0',
    date: '2026-11-30',
    title: 'Conferencias/Grupos, Zonas de clasificación y Optimización de escudos',
    summary:
      'Soporte visual para ligas por zonas o grupos (MLS, Argentina, Libertadores), barras de clasificación y skeletons de carga.',
    changes: [
      {
        category: 'added',
        text: 'Pestañas por conferencia/zona/grupo, leyenda de clasificación/descenso, redimensionado rápido de escudos y skeletons shimmer.',
      },
    ],
  },
  {
    id: 'web-0.2.0',
    component: 'web',
    version: '0.2.0',
    date: '2026-11-30',
    title: 'Resiliencia SSE, barra En Vivo Ahora y diseño responsive móvil',
    summary:
      'Reconexión automática con backoff exponencial, filtros de estado y experiencia optimizada para pantallas pequeñas.',
    changes: [
      {
        category: 'added',
        text: 'Barra LiveNowStrip, filtros Todos/En vivo/Próximos/Finalizados, vista móvil por pestañas e indicador discreto de versión.',
      },
      {
        category: 'changed',
        text: 'Carga inicial paralela y cliente HTTP con AbortController + parseo de errores RFC 7807.',
      },
    ],
  },
  {
    id: 'web-0.1.0',
    component: 'web',
    version: '0.1.0',
    date: '2026-11-28',
    title: 'Lanzamiento inicial de Pichanguinha FC Web',
    summary:
      'Primera versión del tablero de marcadores en tiempo real en React 19 + TypeScript conectado por REST y SSE.',
    changes: [
      {
        category: 'added',
        text: 'Tablero en vivo por competición con actualización automática vía Server-Sent Events y despliegue inicial en Vercel.',
      },
    ],
  },
  {
    id: 'api-0.1.0',
    component: 'api',
    version: '0.1.0',
    date: '2026-11-28',
    title: 'Lanzamiento inicial de Pichanguinha FC Core API',
    summary:
      'Backend Java 25 + Spring Boot 4.2 con PostgreSQL 16, Flyway y streaming SSE de marcadores.',
    changes: [
      {
        category: 'added',
        text: 'Esquema SQL inicial, adaptadores de datos deportivos, polling adaptativo y difusión de eventos SSE.',
      },
    ],
  },
];
