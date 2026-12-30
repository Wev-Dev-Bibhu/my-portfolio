# syntax=docker/dockerfile:1

# ── Stage 1: Build the Vite + React + shadcn app ────────────────────────────
FROM node:20-alpine AS build

WORKDIR /app

# Install dependencies first so Docker layer caching survives source edits.
COPY package.json package-lock.json* ./
RUN npm ci

COPY . .
RUN npm run build

# ── Stage 2: Serve the static bundle with nginx ─────────────────────────────
FROM nginx:1.27-alpine

# Backend to proxy /api/ to. Override at runtime on Render / other hosts.
# Docker Compose's default (http://backend:8000) works unchanged.
ENV BACKEND_URL=http://backend:8000

# Remove default nginx static assets
RUN rm -rf /usr/share/nginx/html/*

# Copy built assets from the build stage
COPY --from=build /app/dist /usr/share/nginx/html

# Copy the SPA nginx config template (gzip, security headers, SPA fallback,
# /health, /api/ proxy) and the entrypoint that renders it at container start.
# The proxy upstream is a runtime variable + resolver, so nginx boots even when
# the backend host does not exist (standalone deploy on Render).
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY scripts/nginx-entrypoint.sh /usr/local/bin/nginx-entrypoint.sh

# Fix permissions for the non-root nginx user (UID 101)
RUN chmod 755 /usr/local/bin/nginx-entrypoint.sh \
    && chown -R nginx:nginx /usr/share/nginx/html \
    && chmod -R 755 /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -qO- "http://127.0.0.1:${PORT:-8080}/health" || exit 1

ENTRYPOINT ["/usr/local/bin/nginx-entrypoint.sh"]
