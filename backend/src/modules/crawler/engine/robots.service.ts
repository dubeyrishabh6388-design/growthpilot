import robotsParser, { Robot } from 'robots-parser';
import { fetchWithProtection } from './fetcher.js';

export interface RobotsCheckResult {
  allowed: boolean;
  crawlDelay?: number;
  sitemaps: string[];
  robotsFound: boolean;
  content?: string;
}

export class RobotsService {
  private robotInstance: Robot | null = null;
  private sitemaps: string[] = [];
  private robotsFound: boolean = false;
  private content: string = '';

  constructor(
    private readonly baseUrl: string,
    private readonly userAgent: string = 'GrowthPilotBot',
    private readonly allowLocalTest: boolean = false
  ) {}

  /**
   * Initializes and parses robots.txt from the website root
   */
  async init(): Promise<void> {
    try {
      const parsed = new URL(this.baseUrl);
      const robotsUrl = `${parsed.protocol}//${parsed.host}/robots.txt`;

      const result = await fetchWithProtection(robotsUrl, {
        timeoutMs: 5000,
        userAgent: this.userAgent,
        targetDomain: parsed.hostname,
        allowLocalTest: this.allowLocalTest,
      });

      if (result.statusCode >= 200 && result.statusCode < 300 && result.body) {
        this.content = result.body;
        this.robotInstance = robotsParser(robotsUrl, result.body);
        this.sitemaps = this.robotInstance.getSitemaps() || [];
        this.robotsFound = true;
      } else {
        // If 404 or missing, permissive fallback
        this.robotInstance = robotsParser(robotsUrl, 'User-agent: *\nAllow: /');
        this.robotsFound = false;
      }
    } catch {
      this.robotsFound = false;
    }
  }

  /**
   * Checks whether a specific URL is allowed to be crawled
   */
  isAllowed(url: string): boolean {
    if (!this.robotInstance) return true;
    const allowed = this.robotInstance.isAllowed(url, this.userAgent);
    return allowed !== false;
  }

  /**
   * Discovered sitemap URLs referenced in robots.txt
   */
  getSitemaps(): string[] {
    return this.sitemaps;
  }

  /**
   * Returns any declared Crawl-Delay in seconds
   */
  getCrawlDelay(): number | undefined {
    return this.robotInstance?.getCrawlDelay(this.userAgent);
  }

  isRobotsFound(): boolean {
    return this.robotsFound;
  }
}
