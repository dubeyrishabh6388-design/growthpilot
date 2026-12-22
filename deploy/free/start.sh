#!/bin/sh
set -eu
export REEL_LIVE=false REEL_ORG_ID=trycorane-vm REEL_OWNER_ID=trycorane-vm-owner
export FRONTEND_URL="${RENDER_EXTERNAL_URL:?}" REDIS_HOST=127.0.0.1 REDIS_PORT=6379
unset REDIS_URL REEL_META_TOKEN
: "${JWT_SECRET:?}" "${JWT_REFRESH_SECRET:?}" "${SOCIAL_ENCRYPTION_KEY:?}" "${TOKEN_ENCRYPTION_KEY:?}"
: "${GP_STORAGE_PROJECT:?}" "${GP_STORAGE_SECRET:?}" "${GP_OWNER_PASSWORD:?}"
redis-server --bind 127.0.0.1 --dir /tmp --save '' --appendonly no --daemonize yes
redis-cli ping
node bootstrap.cjs
exec node dist/index.js
