# Guía de Despliegue y Entornos — Pichanguinha FC (Frontend)

Este repositorio corresponde al dashboard React + TypeScript + Vite que consume la API REST y el stream **SSE** del backend `pichanguinha-fc`.

---

## 1. Costos y enlaces oficiales

| Plataforma | Plan recomendado | Costo aprox. | Uso comercial | URL oficial |
| :--- | :--- | :--- | :--- | :--- |
| **Vercel** *(recomendado)* | **Hobby** (personal) / **Pro** (comercial) | **$0/mes** / **$20 USD/mes** | Solo en **Pro** | https://vercel.com/pricing |
| **Cloudflare Pages** *(alternativa)* | **Free** | **$0/mes** | Permitido | https://www.cloudflare.com/plans/developer-platform/ |
| **Railway** *(backend + PostgreSQL)* | **Hobby** | **$5 USD/mes** (incluye $5 de uso) | Permitido | https://railway.com/pricing |

---

## 2. Estrategia de archivos `.env` (Pruebas vs Producción)

Los archivos `.env` reales están ignorados en `.gitignore`. Solo se versionan las plantillas `*.example`:

| Entorno | Archivo / Configuración | `VITE_API_BASE_URL` | Notas |
| :--- | :--- | :--- | :--- |
| **Local / Pruebas** | `.env` (copiado desde `.env.example`) | `http://localhost:8080/api/v1` | Conecta al backend Spring Boot corriendo localmente |
| **Producción (Vercel)** | Vercel -> Settings -> Environment Variables (ver `.env.production.example`) | `https://TU-BACKEND.up.railway.app/api/v1` | Sin barra final `/`; nunca guardar secretos en variables `VITE_*` |

---

## 3. Flujo paso a paso para desplegar en Vercel

1. **Despliega primero el backend** (`pichanguinha-fc`) y PostgreSQL en Railway (ver `DEPLOY.md` del repositorio backend) y obtén su dominio HTTPS, por ejemplo:
   `https://pichanguinha-fc-production.up.railway.app`
2. Entra a https://vercel.com e inicia sesión con **GitHub**.
3. Haz clic en **Add New -> Project** y selecciona `RGZRDEV/pichanguinha-fc-web`.
4. Vercel detectará automáticamente **Vite** usando `vercel.json` (`npm run build` -> `dist/`).
5. En **Environment Variables**, crea:
   - **Key:** `VITE_API_BASE_URL`
   - **Value:** `https://TU-BACKEND.up.railway.app/api/v1`
   - **Environments:** Production *(y Preview si deseas probar PRs contra ese backend)*.
6. Pulsa **Deploy** y copia la URL asignada (ej. `https://pichanguinha-fc-web.vercel.app`).
7. **Actualiza CORS en Railway:** en el servicio backend, configura `CORS_ALLOWED_ORIGINS` con la URL exacta de tu despliegue en Vercel para que el navegador permita las peticiones REST y SSE.
