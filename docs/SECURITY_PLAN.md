# GrowthPilot — Security, Privacy & Governance Plan
*Security Architecture, Threat Modeling, and Risk Controls*

---

## 1. Core Security Controls

### 1.1 Credential & Token Protection
- **Encryption at Rest:** All OAuth access and refresh tokens, API keys, and service secrets are encrypted in PostgreSQL using AES-256-GCM envelope encryption with a unique salt per tenant and key rotation support.
- **No Token Leakage:** Provider tokens are strictly stripped from all API response serializers and excluded from application logs.
- **Password Hashing:** Passwords are hashed using `argon2id` (memory cost 65536 KiB, time cost 3, parallelism 4) with fallback to `bcrypt` (12 rounds).

### 1.2 Multi-Tenant Data Isolation
- **Defense in Depth:**
  1. Service Layer Enforcement: Every Prisma query includes an explicit `where: { organization_id }` filter derived from the verified session token.
  2. Route Middleware: Validates that the active user belongs to the requested workspace with sufficient role privileges.
  3. No Client Trust: Request parameters indicating tenant IDs are cross-checked against the cryptographically signed JWT.

### 1.3 SSRF (Server-Side Request Forgery) Defense for SEO Crawler
- **Pre-Flight DNS Resolution:** The crawler resolves hostnames via DNS before initiating HTTP requests.
- **Private IP Blocking:** The resolved IP is inspected against reserved CIDR ranges:
  - `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`
  - `127.0.0.0/8` (Loopback)
  - `169.254.0.0/16` (Cloud link-local metadata services e.g. AWS/GCP instance metadata)
  - `::1` (IPv6 loopback) and `fc00::/7` (IPv6 private)
- **Domain Allowlist:** Crawls are strictly bounded to the registered hostname of the website entity. Any cross-domain redirect outside the target domain is rejected.
- **Resource Caps:** Hard limits on max depth (5), max pages (5,000), response size (5MB per HTML file), and request timeout (10 seconds).

---

## 2. Action Risk Matrix & Controls

| Action | Risk Category | Enforced Controls |
| :--- | :--- | :--- |
| **Data Ingestion / Sync** | External Quota / Latency | Scoped API credentials, rate-limiting worker, sync log with error capture. |
| **Content Drafting** | Information Integrity | Explicit `AI_DRAFT` badge, version snapshots, reviewer attribution. |
| **Social Publishing** | Brand Reputation | Mandatory role permission, multi-user approval gate, explicit confirmation modal. |
| **Google Ads Writes** | Financial Liability | **Disabled in MVP (Strictly Read-Only)**. Future releases require dual-authorization, budget ceilings, and audit trails. |
| **Website Deletion** | Data Loss | Soft delete (`ARCHIVED`), retained historical logs, confirmation prompt with typed domain name. |
| **Data Export** | Data Exfiltration | Scoped to active tenant, rate-limited per user, logged in `audit_logs`. |

---

## 3. Privacy, Governance & Retention
- **Prompt Sanitization:** Context sent to LLM APIs is scrubbed of personally identifiable information (PII) and secret keys.
- **Audit Logging:** Implements non-repudiation audit logging for all authentication events, permission alterations, publish events, and export runs.
- **Data Retention Policies:** Raw crawler HTML bodies are pruned after 30 days, retaining only structural metadata and detected findings.
