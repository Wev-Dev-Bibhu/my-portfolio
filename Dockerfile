# syntax=docker/dockerfile:1

# ── Stage 1: Build the Vite + React + shadcn app ────────────────────────────
FROM node:20-alpine AS build

WORKDIR /app

# Install dependencies first so Docker layer caching survives source edits.
COPY package.json package-lock.json* ./
RUN npm ci

COPY . .
RUN npm run build

# ── Stage 2: All-in-one runtime — nginx + bundled FastAPI backend ───────────
# One container serves the React SPA on $PORT and proxies /api/ to the FastAPI
# backend running on 127.0.0.1:8000 inside the same container.
#
#   • Render (single web service): deploy this Dockerfile, set ADMIN_USERNAME /
#     ADMIN_PASSWORD / ADMIN_SECRET_KEY (and optionally a disk at /app/data).
#     No BACKEND_URL needed.
#   • docker-compose: sets BACKEND_URL=http://backend:8000, so the separate
#     `backend` service is used and the bundled backend is not started.
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PORT=8080 \
    ENVIRONMENT=production \
    DATABASE_URL=sqlite:////app/data/portfolio.db \
    UPLOAD_DIR=/app/data/uploads

RUN apt-get update \
    && apt-get install -y --no-install-recommends nginx gettext-base \
    && rm -rf /var/lib/apt/lists/* /etc/nginx/sites-enabled/default /etc/nginx/conf.d/default.conf \
    && rm -rf /usr/share/nginx/html/* \
    && mkdir -p /app/data/uploads

# Copy built frontend assets
COPY --from=build /app/dist /usr/share/nginx/html

# nginx template (gzip, security headers, SPA fallback, /health, /api/ proxy)
# and the entrypoint that renders it + starts the bundled backend.
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY scripts/nginx-entrypoint.sh /usr/local/bin/nginx-entrypoint.sh
RUN chmod 755 /usr/local/bin/nginx-entrypoint.sh

# Install backend dependencies, then copy only the app package (no tests, no
# local database / uploads).
COPY backend/requirements.txt /app/backend/requirements.txt
RUN pip install --no-cache-dir -r /app/backend/requirements.txt

COPY backend/app /app/backend/app

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD python -c "import os,urllib.request; urllib.request.urlopen('http://127.0.0.1:%s/health' % os.environ.get('PORT','8080'), timeout=3)" || exit 1

ENTRYPOINT ["/usr/local/bin/nginx-entrypoint.sh"]
