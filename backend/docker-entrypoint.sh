#!/bin/sh
set -e

echo "🚀 [GrowthPilot Backend] Starting initialization..."

DB_HOST_VAL="${DB_HOST:-postgres}"
DB_PORT_VAL="${DB_PORT:-5432}"
DB_USER_VAL="${DB_USER:-postgres}"
REDIS_HOST_VAL="${REDIS_HOST:-redis}"
REDIS_PORT_VAL="${REDIS_PORT:-6379}"

# Wait for PostgreSQL
echo "⏳ Waiting for PostgreSQL at ${DB_HOST_VAL}:${DB_PORT_VAL}..."
while ! pg_isready -h "${DB_HOST_VAL}" -p "${DB_PORT_VAL}" -U "${DB_USER_VAL}" > /dev/null 2>&1; do
  echo "PostgreSQL is not ready yet - waiting 2s..."
  sleep 2
done
echo "✅ PostgreSQL is connected and operational."

# Wait for Redis
echo "⏳ Waiting for Redis at ${REDIS_HOST_VAL}:${REDIS_PORT_VAL}..."
while ! nc -z "${REDIS_HOST_VAL}" "${REDIS_PORT_VAL}" > /dev/null 2>&1; do
  echo "Redis is not ready yet - waiting 2s..."
  sleep 2
done
echo "✅ Redis is connected and operational."

# Push Prisma Schema (ensures all tables exist)
echo "📦 Syncing Prisma database schema..."
npx prisma generate
npx prisma db push --skip-generate || true

echo "🚀 Launching GrowthPilot Enterprise API Server..."
exec node dist/index.js
