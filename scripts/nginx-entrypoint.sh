#!/bin/sh
# Render the nginx template at container start, then exec nginx.
#
# Env:
#   BACKEND_URL  full base URL of the FastAPI backend.
#                Default: http://backend:8000 (docker-compose service name).
#                Example (Render): https://my-portfolio-backend.onrender.com
#   PORT         listen port for nginx (Render injects PORT; default 8080).
#
# Why this exists: nginx resolves `proxy_pass http://host:port` at startup and
# refuses to boot if the host is missing. We instead render a variable upstream
# + a `resolver` taken from /etc/resolv.conf, so nginx starts standalone and
# resolves the backend at request time (works with Docker embedded DNS
# 127.0.0.11, Render DNS, and any other container/host resolver).
set -eu

TEMPLATE="${NGINX_TEMPLATE:-/etc/nginx/templates/default.conf.template}"
OUTPUT="${NGINX_CONFIG_OUT:-/etc/nginx/conf.d/default.conf}"

# --- Listen port -----------------------------------------------------------
NGINX_PORT="${PORT:-8080}"
case "$NGINX_PORT" in
  ''|*[!0-9]*)
    echo "[nginx-entrypoint] invalid PORT='$NGINX_PORT', falling back to 8080" >&2
    NGINX_PORT=8080
    ;;
esac

# --- Parse BACKEND_URL -----------------------------------------------------
BACKEND_URL="${BACKEND_URL:-http://backend:8000}"
case "$BACKEND_URL" in
  https://*) BACKEND_URL_SCHEME=https; _rest="${BACKEND_URL#https://}" ;;
  http://*)  BACKEND_URL_SCHEME=http;  _rest="${BACKEND_URL#http://}" ;;
  *)
    echo "[nginx-entrypoint] BACKEND_URL='$BACKEND_URL' has no scheme, assuming http://" >&2
    BACKEND_URL_SCHEME=http
    _rest="$BACKEND_URL"
    ;;
esac

# Drop any path / query / fragment and userinfo.
_rest="${_rest%%/*}"
_rest="${_rest%%\?*}"
_rest="${_rest##*@}"

case "$_rest" in
  *:*)
    BACKEND_HOST="${_rest%%:*}"
    BACKEND_PORT="${_rest##*:}"
    ;;
  *)
    BACKEND_HOST="$_rest"
    if [ "$BACKEND_URL_SCHEME" = "https" ]; then BACKEND_PORT=443; else BACKEND_PORT=80; fi
    ;;
esac

case "$BACKEND_PORT" in
  ''|*[!0-9]*)
    echo "[nginx-entrypoint] invalid port in BACKEND_URL='$BACKEND_URL', using scheme default" >&2
    if [ "$BACKEND_URL_SCHEME" = "https" ]; then BACKEND_PORT=443; else BACKEND_PORT=80; fi
    ;;
esac

if [ -z "$BACKEND_HOST" ]; then
  echo "[nginx-entrypoint] BACKEND_URL='$BACKEND_URL' has no host, falling back to backend:8000" >&2
  BACKEND_URL_SCHEME=http
  BACKEND_HOST=backend
  BACKEND_PORT=8000
fi

# --- Resolver from /etc/resolv.conf ---------------------------------------
NGINX_RESOLVER=""
if [ -r /etc/resolv.conf ]; then
  NGINX_RESOLVER="$(awk '/^[[:space:]]*nameserver[[:space:]]+/ { print $2; exit }' /etc/resolv.conf 2>/dev/null || true)"
fi
# Validate it is a usable IP address; fall back to Docker's embedded DNS.
case "$NGINX_RESOLVER" in
  *[!0-9a-fA-F:.]*|'') NGINX_RESOLVER="127.0.0.11" ;;
esac

echo "[nginx-entrypoint] port=${NGINX_PORT} backend=${BACKEND_URL_SCHEME}://${BACKEND_HOST}:${BACKEND_PORT} resolver=${NGINX_RESOLVER}"

export NGINX_PORT BACKEND_URL_SCHEME BACKEND_HOST BACKEND_PORT NGINX_RESOLVER

# Render only the placeholders we own (leaves nginx $variables untouched).
if command -v envsubst >/dev/null 2>&1; then
  envsubst '${NGINX_PORT} ${BACKEND_URL_SCHEME} ${BACKEND_HOST} ${BACKEND_PORT} ${NGINX_RESOLVER}' \
    < "$TEMPLATE" > "$OUTPUT"
else
  sed \
    -e "s|\${NGINX_PORT}|${NGINX_PORT}|g" \
    -e "s|\${BACKEND_URL_SCHEME}|${BACKEND_URL_SCHEME}|g" \
    -e "s|\${BACKEND_HOST}|${BACKEND_HOST}|g" \
    -e "s|\${BACKEND_PORT}|${BACKEND_PORT}|g" \
    -e "s|\${NGINX_RESOLVER}|${NGINX_RESOLVER}|g" \
    "$TEMPLATE" > "$OUTPUT"
fi

# Fail fast on a malformed rendered config (before daemonising).
nginx -t

exec nginx -g 'daemon off;'
