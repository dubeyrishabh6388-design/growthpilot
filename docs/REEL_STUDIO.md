# GrowthPilot · Social Media → Reel Studio

BR-010, BR-014, BR-015 · FR-SOC-01, FR-APPR-01, FR-RBAC-01 · RULE-01, RULE-04, RULE-05

## Start locally in dry run

Use an existing local GrowthPilot PostgreSQL database, Redis 7, Node 22 and FFmpeg/ffprobe with libx264 and drawtext. Set FFMPEG_PATH and FFPROBE_PATH to absolute executable paths if unavailable on PATH. Windows uses Arial Bold. On Linux set REEL_FONT to a readable bold TTF if DejaVu Sans Bold is outside the standard Debian font path. The backend Dockerfile includes these dependencies.

1. Set DATABASE_URL and Redis settings for local development only. Use a strong JWT_SECRET. Set REEL_ORG_ID in backend/.env to the existing Trycorane organization ID. The feature denies access and starts no consumers without this ID. Leave REEL_LIVE unset or false. No Meta credentials are needed. Do not use the shared demo organization for real content.
2. Optional solo approval requires REEL_OWNER_ID equal to the verified Trycorane owner's user ID and an active ORG_ADMIN membership there. Leave unset for two-person review. No global role changes are needed.
3. In backend run the following against the **local development database**. The SQL command applies only the new table and indexes, once, to an existing pre-Reel schema. Skip it if already applied. For Prisma migration-managed environments use the team's migration workflow instead. Earlier migration history has an unrelated encoding problem. For a new disposable database use Prisma db push instead of the SQL command and create an isolated workspace.

```powershell
npm ci
npx prisma generate
npx prisma db execute --schema prisma/schema.prisma --file prisma/migrations/20261221000000_reel_studio/migration.sql
npm run dev
```

4. In frontend run npm ci and npm run dev. Open http://localhost:3000 and select Social Media → Reel Studio. Confirm DRY RUN. The API starts workers when Redis is reachable at startup. Restart the backend if Redis was unavailable.
5. Choose a template or import. Images are JPEG/PNG up to 10 MiB and 24 MP. MP4 must contain H.264, 3–90 seconds, up to 64 MiB and 8.85 MP. Each side must be 320–8192 pixels. Imported photos become JPEG. Imported video fits the vertical canvas and retains audio if present. Templates are silent. Rendered media is revalidated against the same limits.
6. Review the processed output, @trycorane, caption and IST time. Approval queues the exact revision. Rescheduling returns to READY and requires fresh approval. Cancel before delivery starts. The existing calendar lists Instagram entries separately. A simulated item never becomes live.

## Operations

The API and workers share REEL_DIR (default backend/private-reels when started from backend). Keep it private and durable. Back up media alongside PostgreSQL and plan retention for original and processed files. The main Compose file mounts a named volume. Worker ticks run every five seconds. One renderer per worker process uses two encoder threads and a 120-second FFmpeg timeout. Stale processing is marked failed. A fresh draft is required after a render failure.

Live delivery has not been verified. Reserve it for a separately approved photo and Reel test. Server-only settings for that future test are REEL_IG_ID (numeric Instagram account), REEL_GRAPH_VERSION, REEL_META_TOKEN (system-user credential), REEL_PUBLIC_ORIGIN (public HTTPS origin) and REEL_SIGNING_KEY (at least 32 random characters). Store these in server secrets. Never send credentials to a browser. Keep signed query strings out of upstream logs. The adapter verifies the username and gives Meta a 30-minute URL for the approved derivative only. Network requests begin at the slot, so actual publication may be later. Unstarted deliveries over 15 minutes late require review.

For NEEDS_REVIEW inspect the original container and account before further action. Do not resubmit an uncertain publish. Check the persisted provider media ID and real Instagram permalink. No recurring posts are created.

## Tests

Use only disposable PostgreSQL and Redis instances with the current schema, FFmpeg and ffprobe. In backend set NODE_ENV=test and REEL_TEST_DB=isolated. Leave live settings unset. The integration test creates temporary tenant records and BullMQ schedulers. The live state machine uses an injected provider.

```powershell
npm run build
node --test --test-concurrency=1 --test-force-exit dist/tests/native.test.js dist/tests/phase5.test.js dist/tests/reel-media.test.js dist/tests/reels.test.js
```

## Changed files

- frontend/src/pages/SocialMediaPage.tsx, ReelStudio.tsx, ReelStudio.css
- frontend/src/services/apiClient.ts and frontend/nginx.conf
- backend/src/modules/reels/controller.ts, media.ts, policy.ts, worker.ts, meta.ts
- backend/src/index.ts and backend/src/workers/index.ts
- backend/src/tests/reel-media.test.ts and backend/src/tests/reels.test.ts
- backend/prisma/schema.prisma and backend/prisma/migrations/20261221000000_reel_studio/migration.sql
- backend/package.json, backend/package-lock.json, backend/Dockerfile, docker-compose.yml, .gitignore
- docs/REEL_STUDIO.md
