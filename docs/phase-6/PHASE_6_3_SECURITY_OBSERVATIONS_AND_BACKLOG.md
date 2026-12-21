# GrowthPilot — Phase 6.3 Security Observations & Technical Backlog

**Document Created:** 2026-11-13  
**Status:** Documented for Next Release Cycle  
**Scope:** Phase 6 Architecture & Security Backlog  

---

## 1. Security Observations

### Observation A — Test-Only DNS Fallback IP in `secure-crawler.ts`
- **Location:** [`backend/src/utils/secure-crawler.ts#L74-L76`](file:///C:/Users/rishabh/.gemini/antigravity/scratch/growthpilot/backend/src/utils/secure-crawler.ts#L74-L76)
- **Current Behavior:** In the event that DNS resolution fails during testing and the target hostname contains the string `'acme'` or `'test'`, `validateSafeUrl` returns a fallback public IP (`93.184.216.34`, the verified public IP of `example.com`).
- **Risk Assessment:** **Low / Informational**. Because `93.184.216.34` is a verified public, non-reserved IP, this fallback poses zero SSRF risk (outbound connections cannot reach internal or cloud metadata endpoints).
- **Required Remediation:** Before production deployment, gate this fallback strictly behind an explicit test-only flag such as `allowLocalTest` (e.g. `if (allowLocalTest && (host.includes('acme') || host.includes('test')))`).
- **Rule:** Do not change crawler code during Phase 6.3 closure.

---

### Observation B — Phase 6.2 Recommendation Engine Gemini JSON Truncation
- **Location:** [`backend/src/services/recommendation-engine.service.ts`](file:///C:/Users/rishabh/.gemini/antigravity/scratch/growthpilot/backend/src/services/recommendation-engine.service.ts)
- **Current Behavior:** In `processCandidates`, when live Gemini AI generation is invoked, if the model response exceeds the token limit or returns malformed/truncated JSON, `JSON.parse` throws an unhandled error: `"Failed to parse Gemini response as JSON"`, causing the BullMQ recommendation worker job to fail.
- **Risk Assessment:** **Low / Reliability**.
- **Required Remediation:** Adopt the defensive parsing and deterministic fallback pattern implemented in Phase 6.3 (`CompetitorGapService.generateStrategicNarrative`), where JSON parsing is wrapped in a `try/catch` and gracefully falls back to deterministic structured candidate templates.
- **Rule:** Do not modify Phase 6.2 code during Phase 6.3 closure.

---

## 2. External Credential Dependencies

### DataForSEO Labs API
- **Status:** **Awaiting External Credentials** (`DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD`).
- **Current Behavior:** When credentials are unset, the `DataForSeoLabsAdapter` safely returns:
  ```json
  {
    "success": false,
    "code": "DATA_PROVIDER_NOT_CONFIGURED",
    "message": "DataForSEO provider credentials are not configured.",
    "items": []
  }
  ```
  No fake, random, or mock data is injected into production.
- **Action Required:** Once external credentials are acquired, set `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` in the environment to activate live competitive domain intersection and SERP keyword discovery.
