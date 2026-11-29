# Pichanguinha FC — Frontend (React + TypeScript)

Dashboard deportivo en tiempo real conectado al backend Spring Boot (`pichanguinha-fc`) mediante **REST + Server-Sent Events (SSE)**.

## 🌐 Demo en Producción

- **Visitar la aplicación en vivo:** https://pichanguinha-fc-web.vercel.app
- **Estado de la API Backend (Railway):** https://pichanguinha-fc-production.up.railway.app/api/v1/health
- **Repositorio Backend:** https://github.com/RGZRDEV/pichanguinha-fc

### Funcionalidades principales
- Marcadores y estadísticas de partidos en tiempo real vía **SSE** (Premier League, CONMEBOL Libertadores, La Liga, Champions League y Serie A).
- Vista consolidada **En Vivo** con contador dinámico de partidos activos.
- Tablas de posiciones con actualización automática desde PostgreSQL.
- Panel desplegable de estadísticas por partido (posesión, remates, al arco, córners, tarjetas).

## Stack tecnológico

- **Frontend:** React 19 + TypeScript 5.8 + Vite 6
- **Comunicación:** Fetch REST API + `EventSource` (SSE)
- **Despliegue:** Vercel (Frontend) + Railway + PostgreSQL 16 (Backend)

## Ejecución local

1. Copia `.env.example` a `.env` (si aún no existe):
   ```powershell
   Copy-Item .env.example .env
   ```
2. Instala dependencias y levanta el servidor de desarrollo:
   ```powershell
   npm install
   npm run dev
   ```

Abre `http://localhost:5173`. Asegúrate de tener el backend corriendo en `http://localhost:8080`.

## Despliegue en producción

Revisa [`DEPLOY.md`](./DEPLOY.md) y `.env.production.example` para desplegar en **Vercel** (o Cloudflare Pages) conectado al backend en **Railway**.
