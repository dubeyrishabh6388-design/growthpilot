# ==============================================================================
# GrowthPilot Enterprise Backend Dockerfile
# Multi-stage production build for Node.js + Prisma + TypeScript
# ==============================================================================

# Stage 1: Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Install native compilation dependencies for bcrypt / crypto if needed
RUN apk add --no-cache python3 make g++ openssl

COPY package*.json ./
COPY prisma ./prisma/

# Install full dependencies including devDependencies for build
RUN npm install

COPY tsconfig.json ./
COPY src ./src/

# Generate Prisma Client and compile TypeScript
RUN npx prisma generate
RUN npm run build

# Stage 2: Production Runtime
FROM node:20-alpine AS runner

WORKDIR /app

# Install PostgreSQL client for health checks and netcat for Redis check
RUN apk add --no-cache openssl postgresql-client netcat-openbsd ffmpeg font-dejavu
RUN cp "$(find /usr/share/fonts -name DejaVuSans-Bold.ttf -print -quit)" /app/reel-bold.ttf
ENV REEL_FONT=/app/reel-bold.ttf

COPY package*.json ./
COPY prisma ./prisma/

# Install only production dependencies
RUN npm install --omit=dev

# Copy compiled artifacts from builder stage
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma/client ./node_modules/@prisma/client
COPY docker-entrypoint.sh ./

RUN chmod +x docker-entrypoint.sh

ENV NODE_ENV=production
ENV PORT=4000

EXPOSE 4000

ENTRYPOINT ["/bin/sh", "./docker-entrypoint.sh"]
