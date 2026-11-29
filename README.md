# Pichanguinha FC — Frontend (React + TypeScript)

Dashboard deportivo en tiempo real conectado al backend Spring Boot (`pichanguinha-fc`) mediante **REST + Server-Sent Events (SSE)**.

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
