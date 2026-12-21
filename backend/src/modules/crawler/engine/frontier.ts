import { URL } from 'node:url';

export interface FrontierItem {
  url: string;
  depth: number;
  referringUrl?: string;
}

export function normalizeUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);

    // Lowercase scheme and hostname
    parsed.protocol = parsed.protocol.toLowerCase();
    parsed.hostname = parsed.hostname.toLowerCase();

    // Strip default ports
    if ((parsed.protocol === 'http:' && parsed.port === '80') || (parsed.protocol === 'https:' && parsed.port === '443')) {
      parsed.port = '';
    }

    // Strip hash fragment
    parsed.hash = '';

    // Strip marketing tracking parameters
    const trackingParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'];
    for (const p of trackingParams) {
      parsed.searchParams.delete(p);
    }

    // Sort search parameters for deterministic URL matching
    parsed.searchParams.sort();

    // Normalize multiple consecutive slashes in path
    parsed.pathname = parsed.pathname.replace(/\/+/g, '/');

    // Normalize path trailing slash (keep single root slash, strip trailing slash on paths)
    let path = parsed.pathname;
    if (path.length > 1 && path.endsWith('/')) {
      parsed.pathname = path.slice(0, -1);
    }

    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

export class CrawlFrontier {
  private queue: FrontierItem[] = [];
  private visited: Set<string> = new Set();
  private enqueued: Set<string> = new Set();

  constructor(
    private readonly maxDepth: number = 3,
    private readonly pageCap: number = 100,
    private readonly allowedPaths: string[] = [],
    private readonly excludedPaths: string[] = []
  ) {}

  add(url: string, depth: number = 0, referringUrl?: string): boolean {
    if (depth > this.maxDepth) return false;
    if (this.visited.size + this.queue.length >= this.pageCap * 2) return false;

    const normalized = normalizeUrl(url);

    if (this.visited.has(normalized) || this.enqueued.has(normalized)) {
      return false;
    }

    // Path pattern filtering
    if (this.excludedPaths.length > 0) {
      for (const pattern of this.excludedPaths) {
        if (new RegExp(pattern).test(normalized)) {
          return false;
        }
      }
    }

    if (this.allowedPaths.length > 0) {
      const isAllowed = this.allowedPaths.some((pattern) => new RegExp(pattern).test(normalized));
      if (!isAllowed) return false;
    }

    this.enqueued.add(normalized);
    this.queue.push({ url: normalized, depth, referringUrl });
    return true;
  }

  next(): FrontierItem | undefined {
    const item = this.queue.shift();
    if (item) {
      this.visited.add(item.url);
    }
    return item;
  }

  hasMore(): boolean {
    return this.queue.length > 0 && this.visited.size < this.pageCap;
  }

  isVisited(url: string): boolean {
    return this.visited.has(normalizeUrl(url));
  }

  getVisitedCount(): number {
    return this.visited.size;
  }

  getQueueLength(): number {
    return this.queue.length;
  }
}
