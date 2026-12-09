# ⚽ Pichanguinha FC Web — Guía Principal y Onboarding del Ecosistema

> **¿Qué es Pichanguinha FC?**
> Una plataforma web moderna de marcadores de fútbol en tiempo real, Match Center completo, tablas de posiciones con reconciliación al instante, seguimiento de equipos favoritos, Modo Día ("Soft Slate") / Nocturno, notificaciones Toast en vivo y gestión segura de cuentas (`Argon2id` + `JWT RS256` + `2FA TOTP`). Este repositorio (**`pichanguinha-fc-web`**) es la interfaz en **React 19 + TypeScript** que conecta todo el ecosistema.

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite)](https://vite.dev/)
[![Production](https://img.shields.io/badge/Live-www.pichanguinha.dev-16a34a)](https://www.pichanguinha.dev)

---

## 🧭 Tabla de Contenidos

1. [¿Cómo funciona toda la solución? (Los 3 repositorios)](#-cómo-funciona-toda-la-solución-los-3-repositorios)
2. [Recorrido paso a paso en lenguaje sencillo](#-recorrido-paso-a-paso-en-lenguaje-sencillo)
3. [Mapa completo de rutas de la aplicación](#-mapa-completo-de-rutas-de-la-aplicación)
4. [Herramientas necesarias para levantar en otro dispositivo](#-herramientas-necesarias-para-levantar-en-otro-dispositivo)
5. [Guía paso a paso para levantar TODO el proyecto desde cero](#-guía-paso-a-paso-para-levantar-todo-el-proyecto-desde-cero)
6. [Manejo seguro de variables de entorno en Vite](#-manejo-seguro-de-variables-de-entorno-en-vite)
7. [Ambientes, URLs y Swagger UI (Local, Pruebas y Producción)](#-ambientes-y-urls-local-pruebas-y-producción)
8. [Scripts de calidad, pruebas y flujo Git](#-scripts-de-calidad-pruebas-y-flujo-git)
9. [Solución de problemas comunes (Troubleshooting)](#-solución-de-problemas-comunes-troubleshooting)

---

## 🧩 ¿Cómo funciona toda la solución? (Los 3 repositorios)

Si clonas este proyecto por primera vez, notarás que **Pichanguinha FC** está organizado en **3 repositorios hermanos** que colaboran entre sí:

| Repositorio | ¿Qué es y qué finalidad tiene? | Tecnología | Puerto local |
| :--- | :--- | :--- | :---: |
| **`pichanguinha-fc-web`** *(este repo)* | **La cara visible (Frontend):** muestra partidos, Match Center, tablas, favoritos y formularios de cuenta. Nunca guarda contraseñas ni consulta bases de datos directamente. | React 19, TypeScript, Vite, React Router v7 | **`:5173`** |
| **[`pichanguinha-fc`](../pichanguinha-fc)** | **El motor de fútbol (Backend Core):** descarga partidos de 9 ligas, calcula estadísticas y tablas, y envía goles en vivo al navegador mediante **SSE (Server-Sent Events)**. | Java 25, Spring Boot 4.2, PostgreSQL + Flyway | **`:8080`** |
| **[`pichanguinha-auth`](../pichanguinha-auth)** | **El guardián de identidad (Microservicio Auth):** registra usuarios, hashea contraseñas con `Argon2id`, administra cookies `HttpOnly`, 2FA TOTP y correos de recuperación, y firma tokens `JWT RS256`. | Java 25, Spring Boot 4.2, PostgreSQL aislado + Resend | **`:8082`** |

```mermaid
flowchart TB
    Browser["🌐 pichanguinha-fc-web (React :5173 / www.pichanguinha.dev)"]
    Core["⚽ pichanguinha-fc (Core API :8080 / api.pichanguinha.dev)"]
    Auth["🔐 pichanguinha-auth (Auth API :8082 / auth.pichanguinha.dev)"]
    DbCore[("🐘 Postgres DB: pichanguinha_fc")]
    DbAuth[("🐘 Postgres DB: pichanguinha_auth")]

    Browser -->|"Marcadores REST + Goles en vivo (SSE) + Favoritos (Bearer JWT)"| Core
    Browser -->|"Login / Registro / 2FA / Refresh (Cookie HttpOnly)"| Auth
    Auth -.->|"Llave pública RSA (/.well-known/jwks.json)"| Core
    Core <--> DbCore
    Auth <--> DbAuth
```

---

## 🔄 Recorrido paso a paso en lenguaje sencillo

1. **Cómo llegan los goles sin recargar la página:** apenas abres la web, `useLiveStream` abre una conexión persistente `EventSource` contra `pichanguinha-fc` (`/api/v1/stream/matches`). Cada vez que el backend detecta un gol o cambio de minuto, empuja un pequeño JSON por esa tubería y React actualiza el marcador al instante.
2. **Cómo funciona el inicio de sesión y por qué no se pierde al presionar `F5`:**
   - Al iniciar sesión, el navegador llama a `pichanguinha-auth` (`/api/v1/auth/login`).
   - El servidor responde con un **`accessToken` (JWT)** de 15 minutos —que React guarda únicamente en memoria RAM para mayor seguridad— y deja en tu navegador una **cookie `HttpOnly` llamada `pichanguinha_refresh`** válida por 30 días (invisible para JavaScript).
   - Cuando recargas la página con `F5`, la memoria RAM se limpia, pero automáticamente al arrancar la web envía la cookie a `POST /api/v1/auth/refresh` y recupera un `accessToken` fresco sin molestarte.
3. **Cómo sabe el servidor de fútbol que eres tú cuando marcas un favorito `★`:**
   - Al presionar la estrella `★`, React envía el `accessToken` al backend de fútbol (`PUT /api/v1/me/favorites/teams/{id}`).
   - `pichanguinha-fc` **no** tiene acceso a tus contraseñas ni a la base de `pichanguinha-auth`. En su lugar, verifica la firma digital `RS256` del token usando la llave pública publicada en `/.well-known/jwks.json`.

---

## 🗺️ Mapa completo de rutas de la aplicación

| Ruta URL | ¿Qué muestra? | Acceso |
| :--- | :--- | :--- |
| **`/`** | Tablero principal: partidos por liga, filtros y barra de estado SSE en vivo. | Público |
| **`/en-vivo`** | Vista filtrada exclusivamente con los partidos que se están jugando ahora mismo. | Público |
| **`/liga/:code`** | Vista dedicada de una competición (`PL`, `CHI`, `CLI`, `ARG`, `MLS`, `PD`, `CL`, `SA`, `BL1`) con tabla de posiciones, zonas y goleadores. | Público |
| **`/novedades`** | Historial interactivo de versiones y mejoras lanzadas en Web, Core API y Auth API, con estado y versión en vivo. | Público |
| **`/login`** | Inicio de sesión (incluye paso automático de verificación 2FA si la cuenta lo tiene activo). | Solo invitados |
| **`/register`** | Creación de cuenta nueva con medidor visual de fortaleza de contraseña. | Solo invitados |
| **`/forgot-password`** | Solicitud de enlace para restablecer contraseña olvidada. | Público |
| **`/reset-password`** | Formulario para fijar nueva contraseña usando el `token` del correo/consola. | Público |
| **`/favoritos`** | Buscador de clubes, chips de seguimiento y agenda personalizada de partidos favoritos. | Requiere sesión |
| **`/perfil`** | Edición de perfil, cambio de contraseña, sesiones activas (dispositivos) y configuración 2FA con QR. | Requiere sesión |
| **`/admin/usuarios`** | Panel paginado de cuentas para cambiar roles (`USER` ↔ `ADMIN`) y suspender/reactivar usuarios. | Solo rol **`ADMIN`** |

---

## 🛠️ Herramientas necesarias para levantar en otro dispositivo

### Si solo quieres correr el frontend (apuntando a API ya levantada)
- **Git** (`git --version`)
- **Node.js 20 LTS o superior** + **npm** (`node -v && npm -v`) — recomendado instalar desde [nodejs.org](https://nodejs.org/) o con `nvm install 20`.

### Si quieres levantar TODA la solución localmente (Web + Fútbol + Auth + PostgreSQL)
Además de Git y Node.js 20+, necesitas:
- **Java (JDK) 25 LTS** (`java -version`) — SDKMAN en macOS/Linux (`sdk install java 25.0.5.1.2-amzn`) o `winget install EclipseAdoptium.Temurin.25.JDK` en Windows.
- **Docker Desktop** (Windows/macOS) u **OrbStack** (macOS) con `docker compose version`.

---

## 🚀 Guía paso a paso para levantar TODO el proyecto desde cero

Sigue este orden exacto la primera vez que configures un computador nuevo:

### Paso 1 — Clonar los 3 repositorios dentro de una carpeta común `pichanguinha/`

```bash
mkdir pichanguinha && cd pichanguinha
git clone https://github.com/RGZRDEV/pichanguinha-fc.git
git clone https://github.com/RGZRDEV/pichanguinha-auth.git
git clone https://github.com/RGZRDEV/pichanguinha-fc-web.git
```

### Paso 2 — Levantar PostgreSQL y preparar las 2 bases de datos aisladas (**Terminal 1**)

#### macOS / Linux
```bash
cd pichanguinha/pichanguinha-fc
cp .env.example .env
docker compose up -d

# Crear la segunda base aislada para pichanguinha-auth (solo la primera vez):
docker exec -it pichanguinha-postgres psql -U pichanguinha -d pichanguinha_fc -c "CREATE DATABASE pichanguinha_auth;"
```

#### Windows (`PowerShell`)
```powershell
cd pichanguinha\pichanguinha-fc
Copy-Item .env.example .env
docker compose up -d

# Crear la segunda base aislada para pichanguinha-auth (solo la primera vez):
docker exec -it pichanguinha-postgres psql -U pichanguinha -d pichanguinha_fc -c "CREATE DATABASE pichanguinha_auth;"
```

### Paso 3 — Levantar el servicio de Identidad `pichanguinha-auth` en `:8082` (**Terminal 2**)

#### macOS / Linux
```bash
cd pichanguinha/pichanguinha-auth
cp .env.example .env
./gradlew bootRun
```

#### Windows (`PowerShell`)
```powershell
cd pichanguinha\pichanguinha-auth
Copy-Item .env.example .env
.\gradlew.bat bootRun
```

Espera a ver `Started PichanguinhaAuthApplication` (puerto `8082`).

### Paso 4 — Levantar el backend de fútbol `pichanguinha-fc` en `:8080` (**Terminal 3**)

#### macOS / Linux
```bash
cd pichanguinha/pichanguinha-fc
./gradlew bootRun
```

#### Windows (`PowerShell`)
```powershell
cd pichanguinha\pichanguinha-fc
.\gradlew.bat bootRun
```

Espera a ver `Started PichanguinhaFcApplication` (puerto `8080`, descargará las ligas iniciales con `espn` sin necesitar API key).

### Paso 5 — Instalar dependencias y levantar `pichanguinha-fc-web` en `:5173` (**Terminal 4**)

#### macOS / Linux
```bash
cd pichanguinha/pichanguinha-fc-web
cp .env.example .env
npm install
npm run dev
```

#### Windows (`PowerShell`)
```powershell
cd pichanguinha\pichanguinha-fc-web
Copy-Item .env.example .env
npm install
npm run dev
```

Abre **[`http://localhost:5173`](http://localhost:5173)** en tu navegador. ¡Ya tienes todo el ecosistema funcionando completo en tu computador!

<details>
<summary><b>⚡ Opción rápida: levantar SOLO el frontend (sin login ni favoritos)</b></summary>

Si solo quieres revisar la interfaz visual y marcadores sin levantar `pichanguinha-auth`, asegúrate de dejar vacía la variable de auth en `pichanguinha-fc-web/.env`:
```env
VITE_API_BASE_URL=http://localhost:8080/api/v1
VITE_AUTH_API_BASE_URL=
```
La web seguirá mostrando partidos, Match Center y tablas (con aviso elegante en `/login` indicando que el servicio de cuentas no está configurado).

</details>

---

## ⚙️ Manejo seguro de variables de entorno en Vite

> ⚠️ **Regla de oro de seguridad en Frontend:** en proyectos React + Vite, cualquier variable que empiece por **`VITE_`** se incrusta literalmente dentro del código JavaScript compilado y cualquier persona puede leerla en el navegador (*Inspeccionar elemento / Network*). **Jamás pongas contraseñas, tokens privados ni claves de API en el `.env` del frontend.**

| Variable | ¿Para qué sirve? | Valor en Local (`.env.example`) | Valor en Producción (Vercel) |
| :--- | :--- | :--- | :--- |
| **`VITE_API_BASE_URL`** | URL base del backend core de fútbol (`pichanguinha-fc`). Debe terminar en `/api/v1`. | `http://localhost:8080/api/v1` | `https://api.pichanguinha.dev/api/v1` |
| **`VITE_AUTH_API_BASE_URL`** | URL base del microservicio de cuentas (`pichanguinha-auth`). **Importante:** termina en `/api` (sin `/v1`), porque internamente los clientes agregan `/v1/auth/...`, `/v1/me/...`, etc. Si queda vacía, el modo cuentas se desactiva limpiamente. | `http://localhost:8082/api` | `https://auth.pichanguinha.dev/api` *(o `/auth-api` si usas proxy same-origin)* |

---

## 🌍 Ambientes, URLs y Swagger UI (Local, Pruebas y Producción)

Para no arriesgar datos reales de usuarios al desarrollar nuevas funciones, el ecosistema separa estrictamente **3 ambientes**:

| Ambiente | Rama Git | Web | Core API (+ Swagger UI) | Auth API (+ Swagger UI) |
| :--- | :--- | :--- | :--- | :--- |
| **1. Local (tu dispositivo)** | `feat/*`, `fix/*`, `docs/*` | [`http://localhost:5173`](http://localhost:5173) | [`localhost:8080/swagger-ui.html`](http://localhost:8080/swagger-ui.html) | [`localhost:8082/swagger-ui.html`](http://localhost:8082/swagger-ui.html) |
| **2. Pruebas / Staging** | **`develop`** | Vercel **Preview** (`develop`) | Railway `staging` (`/swagger-ui.html`) | Railway `staging` (`/swagger-ui.html`) |
| **3. Producción** | **`main`** (tags `vX.Y.Z`) | **[`https://www.pichanguinha.dev`](https://www.pichanguinha.dev)** | [`api.pichanguinha.dev/swagger-ui.html`](https://api.pichanguinha.dev/swagger-ui.html) | `https://auth.pichanguinha.dev` *(Swagger apagado por seguridad salvo `APP_SWAGGER_ENABLED=true`)* |

📖 **Documentación complementaria en este repositorio:**
- [Aislamiento de Entornos Local / Staging / Producción (`docs/ENVIRONMENTS.md`)](./docs/ENVIRONMENTS.md)
- [Guía de Despliegue en Vercel + Cloudflare DNS + CSP (`DEPLOY.md`)](./DEPLOY.md)
- [Historial de Versiones (`CHANGELOG.md`)](./CHANGELOG.md)

---

## ✅ Scripts de calidad, pruebas y flujo Git

```bash
npm run lint     # Verificación estática con ESLint + TypeScript
npm run test     # Suite automatizada con Vitest + React Testing Library
npm run build    # Verificación de tipos (tsc -b) + bundle de producción en dist/
npm run preview  # Previsualizar localmente el build compilado de dist/
```

Flujo Git obligatorio: `rama feat/* o fix/* o docs/* desde develop` → `lint + test + build` en verde → merge `--no-ff` a `develop` (Staging) → merge `--no-ff` a `main` + tag SemVer anotado `vX.Y.Z` (Producción).

---

## 🛟 Solución de problemas comunes (Troubleshooting)

| Síntoma / Error | Causa probable | Solución |
| :--- | :--- | :--- |
| Las páginas `/login` o `/register` dicen que el servicio de cuentas no está disponible | `VITE_AUTH_API_BASE_URL` está vacío en `.env` o no reiniciaste `npm run dev` tras editar `.env`. | Verifica `VITE_AUTH_API_BASE_URL=http://localhost:8082/api` en `.env` y reinicia `npm run dev`. |
| Error de CORS en la consola del navegador al loguearse o cargar partidos | Los backends no tienen `http://localhost:5173` permitido en sus variables de CORS. | Revisa `CORS_ALLOWED_ORIGINS=http://localhost:5173` en `pichanguinha-fc/.env` y `APP_CORS_ALLOWED_ORIGINS=http://localhost:5173` en `pichanguinha-auth/.env`. |
| `Error: Port 5173 is already in use` al ejecutar `npm run dev` | `vite.config.ts` usa `strictPort: true` para garantizar que CORS coincida siempre con `:5173`. | Cierra la otra ventana/proceso que esté usando el puerto `5173` y vuelve a ejecutar `npm run dev`. |
| La sesión desaparece al presionar `F5` en local | `APP_AUTH_COOKIE_SECURE` quedó en `true` dentro de `pichanguinha-auth/.env`, o la URL de Auth termina en `/api/v1` en vez de `/api`. | En local HTTP usa `APP_AUTH_COOKIE_SECURE=false` y verifica `VITE_AUTH_API_BASE_URL=http://localhost:8082/api`. |
| En Vercel Producción la consola dice `Refused to connect... Content-Security-Policy` | Un dominio nuevo de API o imágenes no está autorizado en `vercel.json`. | Agrega el dominio correspondiente en `connect-src` o `img-src` dentro de `vercel.json` y vuelve a desplegar. |
