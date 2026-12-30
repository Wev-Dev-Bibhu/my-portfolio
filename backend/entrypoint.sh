#!/bin/sh
set -e

echo "Starting portfolio backend (env=${ENVIRONMENT:-development})..."
exec "$@"
