FROM node:22-bookworm-slim AS ui
WORKDIR /ui
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates ffmpeg fonts-dejavu-core redis-server redis-tools && rm -rf /var/lib/apt/lists/*
COPY backend/package*.json ./
COPY backend/prisma/schema.prisma ./prisma/
RUN npm ci && ./node_modules/.bin/prisma generate
COPY backend/tsconfig.json ./
COPY backend/src ./src
RUN npm run build
COPY --from=ui /ui/dist ./web
COPY backend/reel-audio/ ./reel-audio/
COPY backend/reel-campaigns/ ./reel-campaigns/
COPY backend/reel-review/ ./reel-review/
COPY deploy/free/start.sh deploy/free/bootstrap.cjs ./
COPY deploy/free/simulations.sql deploy/free/schedule.sql ./
RUN mkdir private-reels && chown node:node private-reels
ENV NODE_ENV=production GP_FREE_HOST=true
USER node
CMD ["sh","start.sh"]
