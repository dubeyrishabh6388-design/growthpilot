# GrowthPilot — Database Migration Guide

**Phase:** Phase 1 (Database Migration & Persistence)  
**Tools:** Prisma CLI (`v6.19.3`), PostgreSQL 18.6

---

## 1. Migration Philosophy & Rules
1. **Never use `prisma migrate reset`** in staging or production environments.
2. All schema changes must be versioned in `backend/prisma/migrations/`.
3. Before applying migrations, inspect the diff with `prisma migrate diff`.
4. Ensure `DATABASE_URL` points to the intended target database.

---

## 2. Standard Development Workflow

### Apply Migrations to Development Database
```bash
cd backend
npx prisma db push
# or for strict migration history:
npx prisma migrate dev --name <migration_name>
```

### Regenerate Prisma Client
Whenever `schema.prisma` is modified, regenerate the type definitions:
```bash
cd backend
npx prisma generate
```

### Validate Schema Syntax
```bash
cd backend
npx prisma validate
```

---

## 3. Production Deployment Migration

In automated deployment pipelines (CI/CD):
```bash
cd backend
npx prisma migrate deploy
```

---

## 4. Rollback Strategy

1. **Down Migrations:** If a new column or table must be reverted, author a compensating migration:
   ```bash
   npx prisma migrate diff --from-schema-datamodel prisma/schema.prisma --to-empty --script
   ```
2. **Data Preservation:** In case of emergency rollback, take a point-in-time snapshot with `pg_dump` prior to applying any migration.
