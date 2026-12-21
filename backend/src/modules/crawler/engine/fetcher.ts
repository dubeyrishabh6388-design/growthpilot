import { Agent } from 'undici';
import { validateCrawlerUrl, isPrivateOrReservedIP } from './ssrf.guard.js';

export interface FetchOptions {
  timeoutMs?: number;
  maxRedirects?: number;
  maxBodyBytes?: number;
  userAgent?: string;
  targetDomain?: string;
  allowLocalTest?: boolean;
}

export interface RedirectHop {
  fromUrl: string;
  toUrl: string;
  statusCode: number;
}

export interface FetchResult {
  url: string;
  finalUrl: string;
  statusCode: number;
  statusText: string;
  headers: Record<string, string>;
  contentType: string;
  isHtml: boolean;
  body: string;
  responseTimeMs: number;
  redirectChain: RedirectHop[];
  contentLength: number;
  error?: string;
}

const DEFAULT_USER_AGENT = 'GrowthPilotBot/1.0 (+https://growthpilot.io/bot; SEO Crawler)';
const DEFAULT_TIMEOUT_MS = 10000;
const MAX_REDIRECTS = 5;
const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2 MB

// In-memory host request timestamp registry for per-host rate limiting
const hostLastRequestMap = new Map<string, number>();

export async function rateLimitHost(hostname: string, delayMs: number = 200): Promise<void> {
  const lastTime = hostLastRequestMap.get(hostname) || 0;
  const now = Date.now();
  const elapsed = now - lastTime;
  if (elapsed < delayMs) {
    await new Promise((resolve) => setTimeout(resolve, delayMs - elapsed));
  }
  hostLastRequestMap.set(hostname, Date.now());
}

/**
 * Downloads an HTTP resource with full redirect chain tracking, SSRF validation,
 * socket-level pinned IP enforcement (eliminating DNS rebinding),
 * size capping, and timeout protection.
 */
export async function fetchWithProtection(
  initialUrl: string,
  options: FetchOptions = {}
): Promise<FetchResult> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRedirects = options.maxRedirects ?? MAX_REDIRECTS;
  const maxBodyBytes = options.maxBodyBytes ?? MAX_BODY_BYTES;
  const userAgent = options.userAgent ?? DEFAULT_USER_AGENT;
  const targetDomain = options.targetDomain;
  const allowLocalTest = options.allowLocalTest ?? false;

  const redirectChain: RedirectHop[] = [];
  let currentUrl = initialUrl;
  let hops = 0;

  const startTime = Date.now();

  while (hops <= maxRedirects) {
    // 1. SSRF Validation for the current hop
    const ssrfCheck = await validateCrawlerUrl(currentUrl, targetDomain, allowLocalTest);
    if (!ssrfCheck.safe) {
      return {
        url: initialUrl,
        finalUrl: currentUrl,
        statusCode: 403,
        statusText: 'SSRF Target Blocked',
        headers: {},
        contentType: '',
        isHtml: false,
        body: '',
        responseTimeMs: Date.now() - startTime,
        redirectChain,
        contentLength: 0,
        error: `SSRF Blocked: ${ssrfCheck.reason}`,
      };
    }

    const pinnedIp = ssrfCheck.resolvedIp!;
    const pinnedFamily = ssrfCheck.ipFamily || 4;

    // 2. Host Rate Limiting
    const parsed = new URL(currentUrl);
    await rateLimitHost(parsed.hostname, 150);

    // 3. Configure socket-level dispatcher that pins the connection to the validated IP.
    // - The socket connects strictly to pinnedIp (preventing DNS rebinding).
    // - The original hostname is preserved for the HTTP Host header and TLS SNI (servername).
    // - Full TLS certificate verification is enforced (rejectUnauthorized is true by default).
    const dispatcher = new Agent({
      connect: {
        lookup: (_hostname, _opts, callback) => {
          // Defense-in-depth: Re-verify at the socket layer that the target IP is safe
          if (!allowLocalTest && isPrivateOrReservedIP(pinnedIp)) {
            return callback(
              new Error(`SSRF Blocked at socket layer: ${pinnedIp} is a private/reserved address`),
              []
            );
          }
          callback(null, [{ address: pinnedIp, family: pinnedFamily }]);
        },
      },
    });

    // 4. Initiate request with AbortController
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await (fetch as any)(currentUrl, {
        method: 'GET',
        headers: {
          'User-Agent': userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
        },
        redirect: 'manual', // Manually intercept every redirect
        signal: controller.signal,
        dispatcher,
      });

      clearTimeout(timeoutId);

      const statusCode = response.status;
      const headersRecord: Record<string, string> = {};
      response.headers.forEach((val: string, key: string) => {
        headersRecord[key.toLowerCase()] = val;
      });

      const contentType = headersRecord['content-type'] || '';
      const isHtml = contentType.includes('text/html') || contentType.includes('application/xhtml+xml');

      // 5. Handle HTTP Redirects (301, 302, 303, 307, 308)
      if ([301, 302, 303, 307, 308].includes(statusCode)) {
        await dispatcher.destroy();

        const locationHeader = headersRecord['location'];
        if (!locationHeader) {
          return {
            url: initialUrl,
            finalUrl: currentUrl,
            statusCode,
            statusText: response.statusText,
            headers: headersRecord,
            contentType,
            isHtml: false,
            body: '',
            responseTimeMs: Date.now() - startTime,
            redirectChain,
            contentLength: 0,
            error: 'Redirect response missing Location header',
          };
        }

        // Resolve relative redirect URL against current URL
        const nextUrl = new URL(locationHeader, currentUrl).toString();
        redirectChain.push({
          fromUrl: currentUrl,
          toUrl: nextUrl,
          statusCode,
        });

        // Detect immediate redirect loops
        if (redirectChain.some((h, idx) => idx < redirectChain.length - 1 && h.fromUrl === nextUrl)) {
          return {
            url: initialUrl,
            finalUrl: nextUrl,
            statusCode: 310,
            statusText: 'Too Many Redirects / Redirect Loop Detected',
            headers: headersRecord,
            contentType,
            isHtml: false,
            body: '',
            responseTimeMs: Date.now() - startTime,
            redirectChain,
            contentLength: 0,
            error: 'Redirect loop detected',
          };
        }

        hops++;
        if (hops > maxRedirects) {
          return {
            url: initialUrl,
            finalUrl: nextUrl,
            statusCode: 310,
            statusText: 'Too Many Redirects',
            headers: headersRecord,
            contentType,
            isHtml: false,
            body: '',
            responseTimeMs: Date.now() - startTime,
            redirectChain,
            contentLength: 0,
            error: `Exceeded maximum redirect limit (${maxRedirects} hops)`,
          };
        }

        currentUrl = nextUrl;
        continue;
      }

      // 6. Read body if HTML or text-based, respecting size limits
      let bodyText = '';
      let bytesRead = 0;

      if (isHtml || contentType.includes('text/') || contentType.includes('xml')) {
        const buffer = await response.arrayBuffer();
        bytesRead = buffer.byteLength;
        if (bytesRead > maxBodyBytes) {
          bodyText = Buffer.from(buffer.slice(0, maxBodyBytes)).toString('utf-8');
        } else {
          bodyText = Buffer.from(buffer).toString('utf-8');
        }
      }

      await dispatcher.destroy();

      return {
        url: initialUrl,
        finalUrl: currentUrl,
        statusCode,
        statusText: response.statusText,
        headers: headersRecord,
        contentType,
        isHtml,
        body: bodyText,
        responseTimeMs: Date.now() - startTime,
        redirectChain,
        contentLength: bytesRead,
      };
    } catch (err: any) {
      clearTimeout(timeoutId);
      await dispatcher.destroy().catch(() => {});
      const isTimeout = err.name === 'AbortError' || err.message?.includes('aborted');
      return {
        url: initialUrl,
        finalUrl: currentUrl,
        statusCode: isTimeout ? 408 : 500,
        statusText: isTimeout ? 'Request Timeout' : 'Network Error',
        headers: {},
        contentType: '',
        isHtml: false,
        body: '',
        responseTimeMs: Date.now() - startTime,
        redirectChain,
        contentLength: 0,
        error: isTimeout ? `Request timed out after ${timeoutMs}ms` : err.message,
      };
    }
  }

  return {
    url: initialUrl,
    finalUrl: currentUrl,
    statusCode: 310,
    statusText: 'Too Many Redirects',
    headers: {},
    contentType: '',
    isHtml: false,
    body: '',
    responseTimeMs: Date.now() - startTime,
    redirectChain,
    contentLength: 0,
    error: 'Max redirects exceeded',
  };
}
