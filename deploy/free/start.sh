#!/bin/sh
set -eu
export REEL_ORG_ID=trycorane-vm REEL_OWNER_ID=trycorane-vm-owner
export FRONTEND_URL="${RENDER_EXTERNAL_URL:?}" REDIS_HOST=127.0.0.1 REDIS_PORT=6379
unset REDIS_URL REEL_META_TOKEN
: "${JWT_SECRET:?}" "${JWT_REFRESH_SECRET:?}" "${SOCIAL_ENCRYPTION_KEY:?}" "${TOKEN_ENCRYPTION_KEY:?}"
: "${GP_STORAGE_PROJECT:?}" "${GP_STORAGE_SECRET:?}" "${GP_OWNER_PASSWORD:?}"
# BR-010/015 FR-SOC-01 RULE-01/04/05. Clones stay dry. Set REEL_LIVE=false to pause.
if [ "$RENDER_EXTERNAL_URL" = 'https://growthpilot-trycorane-493901.onrender.com' ] && [ "${REEL_LIVE-true}" = true ]; then
  export REEL_LIVE=true REEL_PUBLIC_ORIGIN="$RENDER_EXTERNAL_URL"
  REEL_SIGNING_KEY=$(node -p 'require("node:crypto").createHmac("sha256",process.env.JWT_SECRET).update("growthpilot:reel-delivery:v1").digest("hex")')
  export REEL_SIGNING_KEY
else
  export REEL_LIVE=false
fi
redis-server --bind 127.0.0.1 --dir /tmp --save '' --appendonly no --daemonize yes
redis-cli ping
node bootstrap.cjs
exec node dist/index.js
