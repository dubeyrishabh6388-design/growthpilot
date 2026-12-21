# GrowthPilot — PostgreSQL Database Setup Guide

**Phase:** Phase 1 (Database & Persistent Backend Foundation)  
**PostgreSQL Version:** 16+ (Verified on PostgreSQL 18.6 x64)  
**ORM:** Prisma 6.19.3 with `@prisma/client`  
**Connection URL:** `postgresql://postgres:Root@localhost:5432/growthpilot?schema=public`

---

## 1. Overview

GrowthPilot requires a robust PostgreSQL database to persist all multi-tenant marketing intelligence assets, user identities, crawl audits, keywords, campaigns, and compliance logs.

Two supported provisioning methods are provided:
1. **Dedicated Local Dev Cluster (Pre-configured):** Runs on port 5433 using the host's installed PostgreSQL binaries without touching or conflicting with any default port 5432 services.
2. **Docker Compose:** Production and containerized environments.

---

## 2. Option A: Dedicated Local Cluster (Port 5433)

GrowthPilot includes a dedicated cluster configuration in `backend/dev-db`.

### Start Database Server
```powershell
& "C:\Program Files\PostgreSQL\18\bin\postgres.exe" -D "C:\Users\rishabh\.gemini\antigravity\scratch\growthpilot\backend\dev-db" -p 5433
```
*Alternatively, start using `pg_ctl`:*
```powershell
& "C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe" -D "C:\Users\rishabh\.gemini\antigravity\scratch\growthpilot\backend\dev-db" -l "backend/dev-db/pg.log" start
```

### Stop Database Server
```powershell
& "C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe" -D "C:\Users\rishabh\.gemini\antigravity\scratch\growthpilot\backend\dev-db" stop
```

---

## 3. Option B: Docker Compose Setup

For team environments or CI/CD pipelines with Docker:

```bash
# Start PostgreSQL container
docker-compose up -d postgres

# Check container health
docker-compose ps
```

The container maps port `5433:5432` with username `growthpilot`, password `growthpilot_secret`, and database `growthpilot_db`.

---

## 4. Environment Variables Configuration

In `backend/.env`:
```env
PORT=4000
NODE_ENV=development
DATABASE_URL="postgresql://growthpilot:growthpilot_secret@127.0.0.1:5433/growthpilot_db?schema=public"
JWT_SECRET="growthpilot_super_secret_jwt_key_2026_dev"
JWT_REFRESH_SECRET="growthpilot_super_secret_refresh_key_2026_dev"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"
CORS_ORIGIN="http://localhost:3000"
```

---

## 5. Backup & Restore Procedures

### Database Dump (Backup)
```powershell
$env:PGPASSWORD = "growthpilot_secret"
& "C:\Program Files\PostgreSQL\18\bin\pg_dump.exe" -h 127.0.0.1 -p 5433 -U growthpilot -F c -b -v -f "growthpilot_backup.dump" growthpilot_db
```

### Database Restore
```powershell
$env:PGPASSWORD = "growthpilot_secret"
& "C:\Program Files\PostgreSQL\18\bin\pg_restore.exe" -h 127.0.0.1 -p 5433 -U growthpilot -d growthpilot_db -v "growthpilot_backup.dump"
```
