# Guía de Despliegue y Entornos — `pichanguinha-fc-web` (Vercel + Cloudflare)

Este repositorio corresponde a la aplicación React + TypeScript + Vite que se comunica con `pichanguinha-fc` (`https://api.pichanguinha.dev`) y `pichanguinha-auth` (`https://auth.pichanguinha.dev`).

> Para la coordinación completa entre Local, Staging (`develop`) y Producción (`main`), revisa [`docs/ENVIRONMENTS.md`](./docs/ENVIRONMENTS.md).

---

## 1. Dominios, DNS y Same-Site Cookies

Al operar todo bajo el dominio raíz **`pichanguinha.dev`** (`www.pichanguinha.dev`, `api.pichanguinha.dev`, `auth.pichanguinha.dev`):
- Todos los servicios comparten el mismo *site* (`pichanguinha.dev`), permitiendo cookies **`HttpOnly; Secure; SameSite=Lax`** nativas entre `www.pichanguinha.dev` y `auth.pichanguinha.dev`.
- En **Cloudflare → DNS → Registros**, todos los registros apuntando a Vercel (`@` y `www`) y Railway (`api` y `auth`) deben estar en **Solo DNS (nube gris)** para que Vercel y Railway administren sus certificados TLS directamente.

---

## 2. Política CSP y Rewrites (`vercel.json`)

[`vercel.json`](./vercel.json) define:
1. Rewrite SPA `/(.*) -> /index.html` para todas las rutas de `React Router v7`.
2. Cabeceras estrictas (`X-Frame-Options: DENY`, `HSTS`, `nosniff`, `Permissions-Policy`) y `Content-Security-Policy`:
   - `connect-src 'self' https://*.pichanguinha.dev https://*.up.railway.app` (habilita REST, SSE y Auth en producción y staging).
   - `img-src` autorizado para escudos oficiales (`api-sports.io`, `espncdn.com`, `football-data.org`).

---

## 3. Variables de Entorno en Vercel (Producción vs Preview/Staging)

Las variables `VITE_*` se inyectan en tiempo de build; **nunca** coloques claves secretas aquí.

| Variable | Local (`.env`) | Vercel **Preview** (`develop` → Staging) | Vercel **Production** (`main`) |
| :--- | :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `http://localhost:8080/api/v1` | URL del servicio `pichanguinha-fc` Staging + `/api/v1` | `https://api.pichanguinha.dev/api/v1` |
| `VITE_AUTH_API_BASE_URL` | `http://localhost:8082/api` | URL del servicio `pichanguinha-auth` Staging + `/api` | `https://auth.pichanguinha.dev/api` |

*(En Vercel → **Settings → Environment Variables**, asigna cada conjunto exactamente a su scope `Production` o `Preview` correspondiente.)*
