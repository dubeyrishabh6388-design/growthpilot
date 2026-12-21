# GrowthPilot — Phase 1 Test Execution & Verification Report

**Date:** 2026-11-12  
**Test Harness:** Native Node.js Test Runner (`node:test`, `node:assert/strict`)  
**Target Environment:** Node.js v22.21, PostgreSQL 18.6, Prisma 6.19  
**Execution Command:** `node --test dist/tests/native.test.js dist/tests/phase1.test.js`

---

## 1. Test Results Summary

| Test Suite | Total Tests | Passed | Failed | Skipped | Pass Rate |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Cryptography & SSRF Safety** | 5 | 5 | 0 | 0 | 100% |
| **Multi-Tenancy & Data Integrity** | 3 | 3 | 0 | 0 | 100% |
| **PostgreSQL & Prisma Database Layer** | 4 | 4 | 0 | 0 | 100% |
| **Authentication & Token Rotation** | 5 | 5 | 0 | 0 | 100% |
| **Tenant Isolation & Real RBAC** | 3 | 3 | 0 | 0 | 100% |
| **Regression API Contracts & Persistence**| 5 | 5 | 0 | 0 | 100% |
| **TOTAL** | **25** | **25** | **0** | **0** | **100%** |

---

## 2. Test Execution Details

### Suite 1: PostgreSQL & Prisma Database Layer
- `ok 1 - Database Connection & Query Raw (SELECT 1)` (3.8ms)
- `ok 2 - Multi-Entity CRUD & Relational Integrity (User -> Org -> Brand -> Website)` (336.0ms)
- `ok 3 - Unique Constraint Violation Handling (Duplicate Slug P2002 error)` (8.2ms)
- `ok 4 - Atomic Transaction Rollback on Failure (Prisma $transaction rollback)` (4.8ms)

### Suite 2: Authentication & Refresh Token Rotation
- `ok 1 - Valid Login returns short-lived Access Token & Database-Backed Refresh Token` (156.5ms)
- `ok 2 - Invalid Password Rejection (HTTP 401)` (95.7ms)
- `ok 3 - Refresh Token Rotation (Issues new pair & revokes old token in DB)` (15.1ms)
- `ok 4 - Token Reuse Detection (Revoking family on attempted replay)` (2.8ms)
- `ok 5 - Logout Revokes Session & Invalidates Refresh Token` (10.1ms)

### Suite 3: Tenant Isolation & Real RBAC
- `ok 1 - Member access to their own organization resources succeeds (HTTP 200)` (7.1ms)
- `ok 2 - Cross-Tenant Denial: Attempting to access another organization is blocked (HTTP 403)` (3.8ms)
- `ok 3 - Unauthenticated access to protected routes is blocked (HTTP 401)` (5.5ms)

### Suite 4: Regression API Contracts & Database Persistence
- `ok 1 - Health Check reports live PostgreSQL 18 connection` (3.9ms)
- `ok 2 - GET /websites returns database-seeded websites with crawl stats` (5.2ms)
- `ok 3 - GET /content-items returns database-backed articles` (6.6ms)
- `ok 4 - POST /content-items creates article and versions in PostgreSQL` (12.1ms)
- `ok 5 - GET /audit-logs returns immutable records from database` (43.5ms)

---

## 3. Verification Conclusion
All 25 automated tests executed against the live PostgreSQL 18.6 instance passed without warnings or failures. Total test run execution time: **1.62 seconds**.
