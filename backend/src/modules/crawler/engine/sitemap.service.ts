import { XMLParser } from 'fast-xml-parser';
import { fetchWithProtection } from './fetcher.js';

export interface SitemapExtractionResult {
  urls: string[];
  sitemapsFound: string[];
  errors: string[];
}

export class SitemapService {
  private parser: XMLParser;

  constructor(
    private readonly baseUrl: string,
    private readonly allowLocalTest: boolean = false
  ) {
    this.parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      trimValues: true,
    });
  }

  /**
   * Fetches and parses all discovered sitemaps (including sitemap indexes)
   */
  async extractUrls(candidateSitemapUrls: string[] = []): Promise<SitemapExtractionResult> {
    const urls: Set<string> = new Set();
    const sitemapsFound: Set<string> = new Set();
    const errors: string[] = [];

    const parsedBase = new URL(this.baseUrl);
    const domain = parsedBase.hostname;

    // Default candidate if none passed
    const toExplore = new Set<string>(candidateSitemapUrls);
    toExplore.add(`${parsedBase.protocol}//${parsedBase.host}/sitemap.xml`);

    const processedSitemaps = new Set<string>();

    for (const sitemapUrl of toExplore) {
      if (processedSitemaps.has(sitemapUrl)) continue;
      processedSitemaps.add(sitemapUrl);

      try {
        const fetchRes = await fetchWithProtection(sitemapUrl, {
          timeoutMs: 8000,
          targetDomain: domain,
          allowLocalTest: this.allowLocalTest,
        });

        if (fetchRes.statusCode < 200 || fetchRes.statusCode >= 300 || !fetchRes.body) {
          continue;
        }

        sitemapsFound.add(sitemapUrl);
        const parsedXml = this.parser.parse(fetchRes.body);

        // Case 1: Sitemap Index (<sitemapindex><sitemap><loc>)
        if (parsedXml.sitemapindex && parsedXml.sitemapindex.sitemap) {
          const sitemapNodes = Array.isArray(parsedXml.sitemapindex.sitemap)
            ? parsedXml.sitemapindex.sitemap
            : [parsedXml.sitemapindex.sitemap];

          for (const node of sitemapNodes) {
            if (node.loc && typeof node.loc === 'string') {
              toExplore.add(node.loc.trim());
            }
          }
        }

        // Case 2: URL Set (<urlset><url><loc>)
        if (parsedXml.urlset && parsedXml.urlset.url) {
          const urlNodes = Array.isArray(parsedXml.urlset.url)
            ? parsedXml.urlset.url
            : [parsedXml.urlset.url];

          for (const node of urlNodes) {
            if (node.loc && typeof node.loc === 'string') {
              const loc = node.loc.trim();
              try {
                const parsedLoc = new URL(loc);
                if (
                  parsedLoc.hostname === domain ||
                  parsedLoc.hostname.endsWith(`.${domain}`)
                ) {
                  urls.add(loc);
                }
              } catch {
                // Ignore malformed URL inside sitemap
              }
            }
          }
        }
      } catch (err: any) {
        errors.push(`Error parsing ${sitemapUrl}: ${err.message}`);
      }
    }

    return {
      urls: Array.from(urls),
      sitemapsFound: Array.from(sitemapsFound),
      errors,
    };
  }
}
