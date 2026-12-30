#!/bin/sh
# Render the nginx template at container start, then exec nginx.
#
# Deployment modes
# ────────────────
# 1. All-in-one (default, used on Render): BACKEND_URL is unset → this script
#    starts the bundled FastAPI backend (uvicorn on 127.0.0.1:8000) inside the
#    same container and nginx proxies /api/ to it. Single Render web service.
# 2. Split (docker-compose): BACKEND_URL is set (default in compose:
#    http://backend:8000) → no local backend is started, nginx proxies /api/ to
#    that external backend service.
#
# Env:
#   BACKEND_URL  optional external backend base URL (http/https).
#                On Render, leave it unset to use the bundled backend.
#                If it points at this frontend's own URL, it is ignored with a
#                warning and the bundled backend is used instead.
#   PORT         listen port for nginx (Render injects PORT; default 8080).
#
# Why this exists: nginx resolves `proxy_pass http://host:port` at startup and
# refuses to boot if the host is missing. We instead render a variable upstream
# + a `resolver` taken from /etc/resolv.conf, so nginx starts standalone and
# resolves the backend at request time.
set -eu

TEMPLATE="${NGINX_TEMPLATE:-/etc/nginx/templates/default.conf.template}"
OUTPUT="${NGINX_CONFIG_OUT:-/etc/nginx/conf.d/default.conf}"
BACKEND_DIR="${BACKEND_DIR:-/app/backend}"
LOCAL_BACKEND=0

# --- Listen port -----------------------------------------------------------
NGINX_PORT="${PORT:-8080}"
case "$NGINX_PORT" in
  ''|*[!0-9]*)
    echo "[nginx-entrypoint] invalid PORT='$NGINX_PORT', falling back to 8080" >&2
    NGINX_PORT=8080
    ;;
esac

# --- Detect self-pointing BACKEND_URL (would cause a 508 proxy loop) --------
if [ -n "${BACKEND_URL:-}" ] && [ -n "${RENDER_EXTERNAL_URL:-}" ]; then
  _self_host="$(printf '%s' "$RENDER_EXTERNAL_URL" | sed -E 's#^[a-zA-Z]+://##; s#/.*$##; s#:.*$##')"
  _backend_host_only="$(printf '%s' "$BACKEND_URL" | sed -E 's#^[a-zA-Z]+://##; s#/.*$##; s#:.*$##')"
  if [ "$_self_host" = "$_backend_host_only" ]; then
    echo "[nginx-entrypoint] WARNING: BACKEND_URL points at this frontend service itself; ignoring it and using the bundled backend." >&2
    unset BACKEND_URL
  fi
fi

# --- Bundled backend mode (single-container deploy, e.g. Render) ------------
if [ -z "${BACKEND_URL:-}" ]; then
  LOCAL_BACKEND=1
  BACKEND_INTERNAL_PORT="${BACKEND_INTERNAL_PORT:-8000}"
  BACKEND_URL="http://127.0.0.1:${BACKEND_INTERNAL_PORT}"
fi

# --- Parse BACKEND_URL -----------------------------------------------------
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
  echo "[nginx-entrypoint] BACKEND_URL='$BACKEND_URL' has no host, falling back to bundled backend" >&2
  LOCAL_BACKEND=1
  BACKEND_URL_SCHEME=http
  BACKEND_HOST=127.0.0.1
  BACKEND_PORT="${BACKEND_INTERNAL_PORT:-8000}"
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

echo "[nginx-entrypoint] port=${NGINX_PORT} backend=${BACKEND_URL_SCHEME}://${BACKEND_HOST}:${BACKEND_PORT} resolver=${NGINX_RESOLVER} local_backend=${LOCAL_BACKEND}"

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

if [ "$LOCAL_BACKEND" = "1" ]; then
  # Start the bundled FastAPI backend, then nginx in the foreground.
  mkdir -p "${UPLOAD_DIR:-/app/data/uploads}" 2>/dev/null || true
  ENVIRONMENT="${ENVIRONMENT:-production}" \
  DATABASE_URL="${DATABASE_URL:-sqlite:////app/data/portfolio.db}" \
  UPLOAD_DIR="${UPLOAD_DIR:-/app/data/uploads}"
  export ENVIRONMENT DATABASE_URL UPLOAD_DIR
  echo "[nginx-entrypoint] starting bundled backend on 127.0.0.1:${BACKEND_INTERNAL_PORT:-8000}"
  ( cd "$BACKEND_DIR" && exec uvicorn app.main:app --host 127.0.0.1 --port "${BACKEND_INTERNAL_PORT:-8000}" ) &
  BACKEND_PID=$!

  nginx -g 'daemon off;' &
  NGINX_PID=$!

  trap 'kill -TERM "$BACKEND_PID" "$NGINX_PID" 2>/dev/null || true; wait || true; exit 0' TERM INT

  # If nginx exits, stop the backend and exit with nginx's status.
  wait "$NGINX_PID" || STATUS=$?
  kill -TERM "$BACKEND_PID" 2>/dev/null || true
  exit "${STATUS:-0}"
fi

exec nginx -g 'daemon off;'
