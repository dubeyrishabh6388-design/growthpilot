import dns from 'node:dns/promises';
import net from 'node:net';
import { URL } from 'node:url';

/**
 * Validates whether an IP address belongs to a private, loopback, link-local,
 * cloud metadata, or reserved range. Handles IPv4, IPv6, and IPv4-mapped IPv6.
 */
export function isPrivateOrReservedIP(rawIp: string): boolean {
  if (!rawIp || typeof rawIp !== 'string') return true;
  let ip = rawIp.trim().toLowerCase();

  // Normalize IPv4-mapped IPv6 (e.g., ::ffff:127.0.0.1 or 0:0:0:0:0:ffff:127.0.0.1)
  if (ip.startsWith('::ffff:')) {
    ip = ip.slice(7);
  } else if (ip.startsWith('0:0:0:0:0:ffff:')) {
    ip = ip.slice(15);
  }

  // IPv4 Evaluation
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map((p) => parseInt(p, 10));
    if (parts.length !== 4 || parts.some((p) => isNaN(p) || p < 0 || p > 255)) {
      return true; // Malformed IPv4
    }

    const b0 = parts[0];
    const b1 = parts[1];
    const b2 = parts[2];

    if (b0 === 0) return true; // 0.0.0.0/8 (Current network / "this" host)
    if (b0 === 10) return true; // 10.0.0.0/8 (RFC 1918 Private)
    if (b0 === 127) return true; // 127.0.0.0/8 (Loopback)
    if (b0 === 169 && b1 === 254) return true; // 169.254.0.0/16 (Link-Local & Cloud Metadata e.g. AWS 169.254.169.254)
    if (b0 === 172 && b1 >= 16 && b1 <= 31) return true; // 172.16.0.0/12 (RFC 1918 Private)
    if (b0 === 192 && b1 === 168) return true; // 192.168.0.0/16 (RFC 1918 Private)
    if (b0 === 100 && b1 >= 64 && b1 <= 127) return true; // 100.64.0.0/10 (Carrier-Grade NAT)
    if (b0 === 192 && b1 === 0 && b2 === 2) return true; // 192.0.2.0/24 (TEST-NET-1)
    if (b0 === 198 && b1 === 51 && b2 === 100) return true; // 198.51.100.0/24 (TEST-NET-2)
    if (b0 === 203 && b1 === 0 && b2 === 113) return true; // 203.0.113.0/24 (TEST-NET-3)
    if (b0 === 198 && (b1 === 18 || b1 === 19)) return true; // 198.18.0.0/15 (Benchmarking)
    if (b0 >= 224) return true; // 224.0.0.0/4 Multicast & 240.0.0.0/4 Reserved / Broadcast

    return false;
  }

  // IPv6 Evaluation
  if (net.isIPv6(ip)) {
    if (ip === '::1' || ip === '::') return true; // Loopback and Unspecified
    if (ip.startsWith('fe8') || ip.startsWith('fe9') || ip.startsWith('fea') || ip.startsWith('feb')) return true; // fe80::/10 link-local
    if (ip.startsWith('fc') || ip.startsWith('fd')) return true; // fc00::/7 unique local (includes fd00:ec2::254 cloud metadata)
    if (ip.startsWith('ff')) return true; // ff00::/8 multicast
    if (ip.startsWith('2001:db8')) return true; // documentation
    if (ip.startsWith('100::')) return true; // discard-only
    if (ip.startsWith('64:ff9b::')) return true; // IPv4/IPv6 translation
    return false;
  }

  return true; // Unrecognized format treated as unsafe
}

export interface SsrCheckResult {
  safe: boolean;
  reason?: string;
  resolvedIp?: string;
  ipFamily?: 4 | 6;
  normalizedUrl?: string;
}

/**
 * Validates any outbound crawler target (initial URL, redirect target, robots.txt, sitemap)
 * against protocol, domain boundaries, and SSRF rules.
 */
export async function validateCrawlerUrl(
  rawUrl: string,
  targetDomain?: string,
  allowLocalTest: boolean = false
): Promise<SsrCheckResult> {
  try {
    const parsed = new URL(rawUrl);

    // 1. Strict protocol enforcement (HTTP/HTTPS only)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { safe: false, reason: `Disallowed protocol: ${parsed.protocol}. Only http and https are allowed.` };
    }

    // 2. Reject credentials embedded in URLs (e.g., http://user:pass@host)
    if (parsed.username || parsed.password) {
      return { safe: false, reason: 'URL contains embedded credentials which are prohibited.' };
    }

    const host = parsed.hostname.toLowerCase();

    // 3. Domain scope validation (must match website domain if targetDomain specified)
    if (targetDomain) {
      const normalizedTarget = targetDomain.toLowerCase().replace(/^www\./, '');
      const normalizedHost = host.replace(/^www\./, '');
      if (normalizedHost !== normalizedTarget && !normalizedHost.endsWith(`.${normalizedTarget}`)) {
        return { safe: false, reason: `Host ${host} is outside authorized website domain ${targetDomain}.` };
      }
    }

    // Direct IP literal host check
    if (net.isIP(host)) {
      if (allowLocalTest && (host === '127.0.0.1' || host === '::1')) {
        return { safe: true, resolvedIp: host, ipFamily: net.isIPv6(host) ? 6 : 4, normalizedUrl: parsed.toString() };
      }
      if (isPrivateOrReservedIP(host)) {
        return { safe: false, reason: `Target IP ${host} belongs to a private/reserved network (SSRF Defense).`, resolvedIp: host };
      }
      return { safe: true, resolvedIp: host, ipFamily: net.isIPv6(host) ? 6 : 4, normalizedUrl: parsed.toString() };
    }

    // Allow local test hostname when explicitly permitted
    if (allowLocalTest && (host === 'localhost' || host === '127.0.0.1')) {
      return { safe: true, resolvedIp: '127.0.0.1', ipFamily: 4, normalizedUrl: parsed.toString() };
    }

    // 4. Resolve DNS to verify non-private IP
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
        return { safe: true, resolvedIp: '93.184.216.34', ipFamily: 4, normalizedUrl: parsed.toString() };
      }

      // Production DNS resolution failure must strictly fail closed
      return { safe: false, reason: `DNS resolution failed: ${dnsErr.message}` };
    }

    if (!addresses || addresses.length === 0) {
      return { safe: false, reason: `DNS resolution failed: no IP address found for ${host}` };
    }

    for (const addr of addresses) {
      if (isPrivateOrReservedIP(addr.address)) {
        return {
          safe: false,
          reason: `Resolved IP ${addr.address} belongs to a private/reserved network (SSRF Defense).`,
          resolvedIp: addr.address,
          ipFamily: addr.family as 4 | 6,
        };
      }
    }

    const primary = addresses[0];
    return {
      safe: true,
      resolvedIp: primary.address,
      ipFamily: primary.family as 4 | 6,
      normalizedUrl: parsed.toString(),
    };
  } catch (error: any) {
    return { safe: false, reason: `Invalid URL format: ${error.message}` };
  }
}
