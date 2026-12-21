# 🐳 GrowthPilot Enterprise OS - Complete Docker Deployment

GrowthPilot is fully containerized with **Docker** and **Docker Compose**. The complete application stack (Frontend, Backend, Database, and Cache) runs in isolated, high-performance containers.

---

## 🏗 Architecture Overview

| Service | Container Name | Base Image | Port | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend** | `growthpilot-frontend` | `nginx:1.27-alpine` | `3000:3000` | React 18 + Vite SPA with Nginx reverse proxy |
| **Backend** | `growthpilot-backend` | `node:20-alpine` | `4000:4000` | Express API, Prisma ORM, BullMQ background workers |
| **Database** | `growthpilot-postgres` | `postgres:16-alpine` | `5432:5432` | PostgreSQL 16 with pre-seeded data (`init.sql`) |
| **Cache & Queue** | `growthpilot-redis` | `redis:7-alpine` | `6379:6379` | Redis 7 for task queuing and fast caching |

---

## 🚀 One-Command Launch

### Option 1: Using the Startup Scripts
- **Windows**: Double-click or run `start-docker.bat` in CMD / PowerShell.
- **macOS / Linux**: Run `chmod +x start-docker.sh && ./start-docker.sh`.

### Option 2: Using Standard Docker Compose
From the root repository directory, run:

```bash
docker compose up --build -d
```

To view live application logs:
```bash
docker compose logs -f
```

To stop all containers:
```bash
docker compose down
```

---

## 🌐 Access Points & Credentials

- **Frontend Application**: [http://localhost:3000](http://localhost:3000)
- **Backend API Server**: [http://localhost:4000/api/v1](http://localhost:4000/api/v1)
- **PostgreSQL Database**: `localhost:5432`
  - User: `postgres`
  - Password: `Root`
  - Database: `postgres`
- **Redis Queue**: `localhost:6379`

### Default Login
- **Email**: `demo@growth.com`
- **Password**: `Pass@1234`
- **Organization**: `Peocit Technology`
- **Role**: `ORG_ADMIN`

---

## 💾 Data Persistence

All database records, website crawler audits, SEO issues, competitor metrics, and Redis cache jobs are persisted on your host machine via named Docker volumes:
- `postgres_data` -> Preserves PostgreSQL tables and data
- `redis_data` -> Preserves Redis AOF persistence logs
- `./docker/init.sql` -> Pre-seeds initial database state on first container boot
