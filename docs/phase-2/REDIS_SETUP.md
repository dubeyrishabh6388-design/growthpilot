# GrowthPilot — Redis 7 Infrastructure Setup Guide

**Phase:** Phase 2 (Asynchronous Queue Subsystem)  
**Target Engine:** Redis 7 (or compatible high-performance Redis server)  
**Client Library:** `ioredis` (v5.4.1) & `bullmq` (v5.41.0)  
**Default Host/Port:** `127.0.0.1:6379`

---

## 1. Environment Options for Windows

Redis does not maintain official native Windows binaries since v3.2. For Windows 10/11 development and production environments, the recommended options are:

### Option 1: Docker (Recommended for Containerized Stacks)
```bash
docker-compose up -d redis
```
Configured in `docker-compose.yml`:
- Image: `redis:7-alpine`
- Port: `6379:6379`
- Persistence: Append-only file (`--appendonly yes`) mapped to named volume `redis_data`.

### Option 2: Memurai for Windows (Native Production Engine)
Memurai is a 100% Redis-compatible cache and message broker compiled natively for Windows:
```powershell
winget install Memurai.MemuraiDeveloper
```
Runs automatically as a Windows service on port `6379`.

### Option 3: WSL 2 (Ubuntu on Windows)
```bash
sudo apt update
sudo apt install redis-server
sudo service redis-server start
```

### Option 4: In-Memory Mock Adapter (For Automated Testing)
GrowthPilot includes a mock Redis adapter (`ioredis-mock`) used automatically during headless CI/CD and unit testing when `NODE_ENV=test`, allowing full queue verification in isolated environments without needing an external Redis daemon.

---

## 2. Environment Variables Configuration

In `backend/.env`:
```env
# Redis Configuration
REDIS_HOST="127.0.0.1"
REDIS_PORT=6379
REDIS_PASSWORD=""
REDIS_DB=0
REDIS_URL="redis://127.0.0.1:6379"

# Queue Concurrency Settings
CRAWLER_CONCURRENCY=2
SYNC_CONCURRENCY=3
EXPORT_CONCURRENCY=2
SOCIAL_CONCURRENCY=4
```

---

## 3. Persistence & Disaster Recovery

BullMQ persists job states in Redis hash maps, sorted sets, and streams. To prevent job loss:
1. **Append-Only File (AOF):** Configured with `appendfsync everysec` so at most 1 second of queue data is lost on unexpected power loss.
2. **Snapshotting (RDB):** Periodic snapshots stored to `dump.rdb`.
3. **Database Dual-Write:** Critical job milestones (e.g. crawl initiated, sync completed, report generated) are persisted into PostgreSQL tables (`crawl_runs`, `sync_runs`, `report_runs`) alongside BullMQ states. If Redis crashes completely, PostgreSQL retains the definitive business audit trail.
