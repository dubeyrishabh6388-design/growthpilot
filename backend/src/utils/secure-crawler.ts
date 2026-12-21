import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import { URL } from 'node:url';
import { isPrivateOrReservedIP } from '../modules/crawler/engine/ssrf.guard.js';

export interface SecureCrawlerOptions {
  timeoutMs?: number;
  maxHops?: number;
  maxSizeBytes?: number;
  allowLocalTest?: boolean;
  userAgent?: string;
  method?: string;
  headers?: Record<string, string>;
}

export interface SecureCrawlerResult {
  ok: boolean;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  finalUrl: string;
  resolvedIp?: string;
  hopCount: number;
  error?: string;
}

/**
 * Validates a target URL against SSRF rules:
 * - Protocol must be http: or https:
 * - Credentials in URL are strictly prohibited
 * - Resolves all DNS entries and verifies non-private, non-reserved, non-cloud-metadata IPs
 */
export async function validateSafeUrl(
  rawUrl: string,
  allowLocalTest: boolean = false
): Promise<{ safe: boolean; reason?: string; resolvedIp?: string; family?: 4 | 6; normalizedUrl?: string }> {
  try {
    const parsed = new URL(rawUrl);

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { safe: false, reason: `Disallowed protocol: ${parsed.protocol}. Only http and https are permitted.` };
    }

    if (parsed.username || parsed.password) {
      return { safe: false, reason: 'URL contains embedded credentials which are prohibited.' };
    }

    const host = parsed.hostname.toLowerCase();

    // Check if hostname is directly an IP literal
    if (net.isIP(host)) {
      if (allowLocalTest && (host === '127.0.0.1' || host === '::1')) {
        return { safe: true, resolvedIp: host, family: net.isIPv6(host) ? 6 : 4, normalizedUrl: parsed.toString() };
      }
      if (isPrivateOrReservedIP(host)) {
        return { safe: false, reason: `Target IP ${host} belongs to a private/reserved network (SSRF Protection).`, resolvedIp: host };
      }
      return { safe: true, resolvedIp: host, family: net.isIPv6(host) ? 6 : 4, normalizedUrl: parsed.toString() };
    }

    // Localhost handling for controlled test suites
    if (allowLocalTest && (host === 'localhost')) {
      return { safe: true, resolvedIp: '127.0.0.1', family: 4, normalizedUrl: parsed.toString() };
    }

    // DNS preflight resolution
    let addresses: Array<{ address: string; family: number }> = [];
    try {
      addresses = await dns.lookup(host, { all: true });
    } catch (dnsErr: any) {
      // Allow fallback ONLY when explicit test-only configuration is active and never in production
      const isTestOnlyFallbackAllowed =
        allowLocalTest &&
        process.env.ALLOW_LOCAL_CRAWLER_TESTS === 'true' &&
        process.env.NODE_ENV !== 'production';

      if (isTestOnlyFallbackAllowed && (host === 'mock-crawler-test.local' || host === 'test.local')) {
        return { safe: true, resolvedIp: '93.184.216.34', family: 4, normalizedUrl: parsed.toString() };
      }

      // Production DNS resolution failure must strictly fail closed
      return { safe: false, reason: `DNS resolution failed for ${host}: ${dnsErr.message}` };
    }

    if (!addresses || addresses.length === 0) {
      return { safe: false, reason: `DNS resolution failed: no IP address found for ${host}` };
    }

    for (const addr of addresses) {
      if (isPrivateOrReservedIP(addr.address)) {
        return {
          safe: false,
          reason: `Resolved IP ${addr.address} belongs to a private/reserved network (SSRF Protection).`,
          resolvedIp: addr.address,
          family: addr.family as 4 | 6,
        };
      }
    }

    const primary = addresses[0];
    return {
      safe: true,
      resolvedIp: primary.address,
      family: primary.family as 4 | 6,
      normalizedUrl: parsed.toString(),
    };
  } catch (err: any) {
    return { safe: false, reason: `Invalid URL format: ${err.message}` };
  }
}

/**
 * Executes an HTTP/HTTPS crawl request with Socket-Level IP Pinning:
 * 1. Preflight validates the URL and resolves its public IP.
 * 2. Creates a dedicated HTTP/HTTPS agent with custom socket lookup pinned strictly to the verified IP.
 * 3. Enforces SNI and TLS certificate verification against the target hostname.
 * 4. Manually intercepts every redirect hop, re-validating SSRF rules at every step.
 * 5. Enforces hard timeout and response-size limits.
 */
export async function secureCrawlerFetch(
  initialUrl: string,
  options: SecureCrawlerOptions = {}
): Promise<SecureCrawlerResult> {
  const timeoutMs = options.timeoutMs ?? 15000;
  const maxHops = options.maxHops ?? 5;
  const maxSizeBytes = options.maxSizeBytes ?? 4 * 1024 * 1024; // 4 MB limit
  const allowLocalTest = options.allowLocalTest ?? false;
  const userAgent = options.userAgent ?? 'GrowthPilot-CompetitorCrawler/1.0 (+https://growthpilot.dev/bot)';

  let currentUrl = initialUrl;
  let hopCount = 0;

  while (hopCount <= maxHops) {
    const validation = await validateSafeUrl(currentUrl, allowLocalTest);
    if (!validation.safe || !validation.resolvedIp) {
      return {
        ok: false,
        status: 403,
        statusText: 'Forbidden by SSRF Guard',
        headers: {},
        body: '',
        finalUrl: currentUrl,
        resolvedIp: validation.resolvedIp,
        hopCount,
        error: validation.reason || 'SSRF policy blocked the request',
      };
    }

    const parsedUrl = new URL(currentUrl);
    const isHttps = parsedUrl.protocol === 'https:';
    const resolvedIp = validation.resolvedIp;
    const ipFamily = validation.family ?? (net.isIPv6(resolvedIp) ? 6 : 4);

    // Create a pinned agent where DNS resolution is strictly bypassed and pinned to the verified IP
    const customLookup = (
      _hostname: string,
      lookupOptions: any,
      callback: (err: NodeJS.ErrnoException | null, address: any, family?: number) => void
    ) => {
      if (typeof lookupOptions === 'function') {
        callback = lookupOptions;
        lookupOptions = {};
      }
      if (lookupOptions && lookupOptions.all) {
        callback(null, [{ address: resolvedIp, family: ipFamily }]);
      } else {
        callback(null, resolvedIp, ipFamily);
      }
    };

    const agent = isHttps
      ? new https.Agent({
          lookup: customLookup as any,
          keepAlive: false,
          rejectUnauthorized: true,
          servername: parsedUrl.hostname,
        })
      : new http.Agent({
          lookup: customLookup as any,
          keepAlive: false,
        });

    try {
      const hopResult = await new Promise<{
        statusCode: number;
        statusText: string;
        headers: Record<string, string>;
        body: string;
        redirectLocation?: string;
      }>((resolve, reject) => {
        const client = isHttps ? https : http;
        const port = parsedUrl.port ? parseInt(parsedUrl.port, 10) : (isHttps ? 443 : 80);

        const req = client.request(
          {
            protocol: parsedUrl.protocol,
            hostname: parsedUrl.hostname,
            port,
            path: `${parsedUrl.pathname}${parsedUrl.search}`,
            method: options.method ?? 'GET',
            agent,
            headers: {
              'User-Agent': userAgent,
              Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
              'Accept-Language': 'en-US,en;q=0.9',
              ...(options.headers || {}),
            },
          },
          (res) => {
            const statusCode = res.statusCode || 500;
            const statusText = res.statusMessage || '';
            const headers: Record<string, string> = {};
            for (const [k, v] of Object.entries(res.headers)) {
              if (v) headers[k.toLowerCase()] = Array.isArray(v) ? v.join(', ') : v;
            }

            // Check for redirect status codes
            if ([301, 302, 303, 307, 308].includes(statusCode)) {
              const location = res.headers.location;
              res.resume(); // consume response data to free memory
              return resolve({
                statusCode,
                statusText,
                headers,
                body: '',
                redirectLocation: location,
              });
            }

            let totalBytes = 0;
            const chunks: Buffer[] = [];

            res.on('data', (chunk: Buffer) => {
              totalBytes += chunk.length;
              if (totalBytes > maxSizeBytes) {
                req.destroy(new Error(`Response size limit exceeded (${maxSizeBytes} bytes).`));
                return;
              }
              chunks.push(chunk);
            });

            res.on('end', () => {
              const body = Buffer.concat(chunks).toString('utf-8');
              resolve({
                statusCode,
                statusText,
                headers,
                body,
              });
            });

            res.on('error', (err) => {
              reject(err);
            });
          }
        );

        req.setTimeout(timeoutMs, () => {
          req.destroy(new Error(`Request timed out after ${timeoutMs}ms.`));
        });

        req.on('error', (err) => {
          reject(err);
        });

        req.end();
      });

      if (hopResult.redirectLocation) {
        hopCount++;
        if (hopCount > maxHops) {
          return {
            ok: false,
            status: hopResult.statusCode,
            statusText: 'Too Many Redirects',
            headers: hopResult.headers,
            body: '',
            finalUrl: currentUrl,
            resolvedIp,
            hopCount,
            error: `Maximum redirect limit of ${maxHops} exceeded`,
          };
        }

        try {
          currentUrl = new URL(hopResult.redirectLocation, currentUrl).toString();
          continue; // Re-validate the redirect destination URL against SSRF
        } catch (err: any) {
          return {
            ok: false,
            status: 400,
            statusText: 'Invalid Redirect Header',
            headers: hopResult.headers,
            body: '',
            finalUrl: currentUrl,
            resolvedIp,
            hopCount,
            error: `Malformed Location header: ${err.message}`,
          };
        }
      }

      return {
        ok: hopResult.statusCode >= 200 && hopResult.statusCode < 300,
        status: hopResult.statusCode,
        statusText: hopResult.statusText,
        headers: hopResult.headers,
        body: hopResult.body,
        finalUrl: currentUrl,
        resolvedIp,
        hopCount,
      };
    } catch (err: any) {
      return {
        ok: false,
        status: 502,
        statusText: 'Bad Gateway',
        headers: {},
        body: '',
        finalUrl: currentUrl,
        resolvedIp,
        hopCount,
        error: err.message || 'Network error during request',
      };
    }
  }

  return {
    ok: false,
    status: 508,
    statusText: 'Loop Detected',
    headers: {},
    body: '',
    finalUrl: currentUrl,
    hopCount,
    error: 'Exceeded maximum redirect traversal depth',
  };
}
