# GrowthPilot — Crawler Security & SSRF Protection Architecture

## Threat Model & Attack Vectors
Web crawlers inherently make outbound HTTP connections to user-submitted domains. Without rigorous controls, attackers can exploit the crawler to execute:
1. **Server-Side Request Forgery (SSRF):** Accessing internal microservices, PostgreSQL databases (`localhost:5432`), Redis (`localhost:6379`), or administrative intranet endpoints.
2. **Cloud Metadata Extraction:** Stealing IAM credentials by querying cloud provider link-local metadata services (`http://169.254.169.254/latest/meta-data/`).
3. **DNS Rebinding & Time-of-Check to Time-of-Use (TOCTOU):** Changing DNS resolution between initial validation and HTTP fetching.
4. **Denial of Service via Infinite Redirects or Loops:** Causing the worker to exhaust socket pools or memory.
5. **Decompression & Memory Exhaustion Bombs:** Serving multi-gigabyte responses to crash the worker process.

---

## Defense In Depth Controls

### 1. Pre-Flight DNS & IP Address Validation
Before any outbound socket is initiated, `ssrf.guard.ts` resolves the target hostname and verifies that its resolved IP does not belong to any forbidden range:

```typescript
export function isPrivateOrReservedIP(ip: string): boolean {
  // IPv4 Loopback
  if (ip.startsWith('127.')) return true;
  // RFC 1918 Private Ranges
  if (ip.startsWith('10.')) return true;
  if (ip.startsWith('192.168.')) return true;
  if (/^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(ip)) return true;
  // Cloud Metadata Endpoints (AWS / GCP / Azure / DigitalOcean)
  if (ip.startsWith('169.254.')) return true;
  // Carrier-grade NAT
  if (/^100\.(6[4-9]|[7-9][0-9]|1[0-1][0-9]|12[0-7])\./.test(ip)) return true;
  // IPv6 Loopback & Link-Local
  if (ip === '::1' || ip === '::' || ip.startsWith('fc00:') || ip.startsWith('fe80:')) return true;
  return false;
}
```

### 2. Redirect Hop Re-Validation
The HTTP fetcher uses `redirect: 'manual'` rather than relying on automatic redirection. When an HTTP 301, 302, 307, or 308 redirect is received:
- The redirect destination URL is resolved against the current URL.
- The destination URL is re-run through `validateCrawlerUrl` before initiating the next hop.
- If an external website attempts to redirect GrowthPilot into an internal network (e.g. `http://attacker.com/leak` -> `http://169.254.169.254`), the request is aborted immediately with `SSRF_BLOCKED`.
- Maximum redirect hops is capped at 5; redirect loops are terminated immediately.

### 3. Response Body Size Cap
- The fetcher inspects the `Content-Length` header.
- Responses larger than 2MB are truncated or rejected.
- Stream chunks are counted; if the body exceeds 2MB, reading is aborted to protect against memory exhaustion.

### 4. Per-Host Rate Limiting
- A concurrency limiter tracks the timestamp of the last request to each host.
- A minimum delay of 200ms is enforced between requests to the same target website to prevent overwhelming origin servers.

### 5. Execution Isolation & Sandboxing
- All third-party dependencies (`cheerio`, `robots-parser`, `fast-xml-parser`) are pure JavaScript, preventing arbitrary binary execution under Windows Smart App Control.
