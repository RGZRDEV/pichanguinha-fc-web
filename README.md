# Pichanguinha FC — Frontend Web (React 19 + TypeScript)

Dashboard deportivo en tiempo real conectado al backend de fútbol (`pichanguinha-fc`) y al microservicio de identidad (`pichanguinha-auth`) mediante **REST + Server-Sent Events (SSE)**.

## Entornos en Vivo

| Recurso | URL en Producción | Plataforma |
| :--- | :--- | :--- |
| **Aplicación Web** | https://www.pichanguinha.dev | Vercel (`pichanguinha.dev` → `308`) |
| **Core API + SSE** | https://api.pichanguinha.dev/api/v1/health | Railway (`Postgres`) |
| **Swagger UI (Core)** | https://api.pichanguinha.dev/swagger-ui.html | Railway |
| **Auth API (`RS256` / 2FA)** | https://auth.pichanguinha.dev/api/v1/health | Railway (`PostgresAuth` + Resend) |
| **Swagger UI (Auth)** | https://auth.pichanguinha.dev/swagger-ui.html | Railway |

- **Core Backend:** https://github.com/RGZRDEV/pichanguinha-fc
- **Auth Microservice:** https://github.com/RGZRDEV/pichanguinha-auth
- **Guía de despliegue (Vercel + Cloudflare + CSP):** [`DEPLOY.md`](./DEPLOY.md)
- **Estrategia de entornos (Local / Staging / Producción):** [`docs/ENVIRONMENTS.md`](./docs/ENVIRONMENTS.md)

## Funcionalidades Principales

- **Marcadores y tablas en vivo vía SSE:** seguimiento de 9 ligas (`PL`, `CLI`, `CHI`, `ARG`, `MLS`, `PD`, `CL`, `SA`, `BL1`), proyección en vivo de tablas con grupos/zonas, etiquetas relativas de horario (`Próximo a iniciar`, `En X min`, `Hoy · HH:mm`, `Mañana · HH:mm`) y **Match Center** interactivo con cronología de goles, estadísticas (`xG`), alineaciones y previa.
- **Arquitectura de rutas (`React Router v7`):** `/` (`DashboardPage`), `/en-vivo`, `/liga/:code`, `/login`, `/register` (medidor de fortaleza), `/forgot-password`, `/reset-password`, `/favoritos`, `/perfil` y `/admin/usuarios`.
- **Sesiones persistentes (`HttpOnly; SameSite=Lax`) + Bearer JWT en memoria:** renovación silenciosa al recargar (`F5`) y reintento único en `401` mediante `refreshSessionOnce()`.
- **Favoritos (`★`):** buscador de clubes, página dedicada `/favoritos` con agenda de partidos y botones `★`/`☆` rápidos en tablas y Match Center.
- **Seguridad avanzada:** verificación en dos pasos (**2FA TOTP** con QR generado 100% en cliente vía `qrcode` y 8 códigos de respaldo), gestión de sesiones activas y recuperación de contraseña por correo (`mail.pichanguinha.dev`).

## Stack Tecnológico

- **Frontend:** React 19 + TypeScript 5.8 + React Router v7 + Vite 6 + `qrcode`
- **Calidad y pruebas:** ESLint + Vitest + Testing Library + JSDOM
- **Despliegue:** Vercel + Cloudflare DNS + Railway (`pichanguinha-fc` y `pichanguinha-auth`)

## Ejecución Local

1. Copia `.env.example` a `.env` (ignorado por Git):
   ```env
   VITE_API_BASE_URL=http://localhost:8080/api/v1
   VITE_AUTH_API_BASE_URL=http://localhost:8082/api
   ```
2. Instala dependencias, ejecuta validaciones y arranca el servidor de desarrollo:
   ```bash
   npm install
   npm run lint
   npm run test
   npm run build
   npm run dev
   ```

Abre `http://localhost:5173`.
