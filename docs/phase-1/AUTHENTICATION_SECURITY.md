# GrowthPilot — Authentication & Security Architecture

**Phase:** Phase 1 Implementation  
**Auditor:** Lead Security & DevOps Engineer  
**Standards:** OWASP Top 10, NIST 800-63B, Strict Tenant Isolation

---

## 1. Authentication Engine

### Password Hashing
- **Algorithm:** `bcrypt` with 10 salt rounds (12 in production).
- **Security Guarantee:** Passwords are never stored in plaintext. Raw passwords never appear in application logs or database dumps.

### Access Token vs Refresh Token Architecture

| Property | Access Token | Refresh Token |
| :--- | :--- | :--- |
| **Format** | Signed JWT (HS256) | Signed JWT (HS256) |
| **Lifespan** | **15 minutes** (Short-lived) | **7 days** (Long-lived) |
| **Storage (Client)** | In-memory / Authorization Header | Secure Storage / Secure Cookie |
| **Storage (Server)** | Stateless (Verified by signature) | **Hashed (SHA-256) in `refresh_tokens` table** |
| **Payload Claims** | `userId`, `email`, `organizationId`, `role` | `userId`, `tokenId`, `family` |
| **Rotation** | N/A | **Rotated on every use (Single-use semantics)** |

---

## 2. Refresh Token Rotation & Automatic Compromise Detection

When a client calls `POST /api/v1/auth/refresh`:
1. The incoming refresh token is verified for signature and expiration.
2. The SHA-256 hash of the token is queried in `refresh_tokens`.
3. **Compromise / Token Reuse Detection:**
   - If the token is already marked as `is_revoked: true`, a security breach is detected (an attacker attempted to replay an old token).
   - The system immediately invokes `UserRepository.revokeTokenFamily(family)`, invalidating **all** active tokens for that user session.
   - HTTP 401 Unauthorized (`TOKEN_REUSE_DETECTED`) is returned.
4. **Legitimate Rotation:**
   - The current token is marked `is_revoked: true`.
   - A new refresh token is issued within the same `family`.
   - Its SHA-256 hash is saved to the database.
   - A new 15-minute access token is issued.

---

## 3. Database-Backed Role-Based Access Control (RBAC)

Authorization is validated at two distinct layers:
1. **Tenant Isolation Layer (`tenantGuard` middleware):**
   - Extracts target `organizationId` from parameters, headers, or request body.
   - Verifies that the requesting user possesses an active `Membership` record for that organization in PostgreSQL.
   - Prevents horizontal privilege escalation across tenant accounts (returns HTTP 403 `FORBIDDEN_CROSS_TENANT`).
2. **Role Guard (`requireRoles` middleware):**
   - Validates that the user's role satisfies the required permissions (`PLATFORM_OWNER`, `ORG_ADMIN`, `MARKETING_MANAGER`, etc.).
