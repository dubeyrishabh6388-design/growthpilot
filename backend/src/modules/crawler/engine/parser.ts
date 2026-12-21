import * as cheerio from 'cheerio';
import { URL } from 'node:url';

export interface ParsedPageData {
  title: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  metaRobots: string | null;
  isNoindex: boolean;
  isNofollow: boolean;
  h1Headings: string[];
  h2Headings: string[];
  wordCount: number;
  totalImages: number;
  imagesMissingAlt: number;
  imagesMissingAltDetails: Array<{ src?: string; reason: string }>;
  internalLinks: string[];
  externalLinks: string[];
}

export function parseHtml(html: string, currentUrl: string, baseDomain: string): ParsedPageData {
  const $ = cheerio.load(html);

  // 1. Title tag
  const rawTitle = $('title').first().text();
  const title = rawTitle !== '' ? rawTitle.trim() : null;

  // 2. Meta description
  const rawDesc = $('meta[name="description" i]').attr('content');
  const metaDescription = rawDesc && rawDesc.trim() !== '' ? rawDesc.trim() : null;

  // 3. Canonical URL
  const rawCanonical = $('link[rel="canonical" i]').attr('href');
  let canonicalUrl: string | null = null;
  if (rawCanonical && rawCanonical.trim() !== '') {
    try {
      canonicalUrl = new URL(rawCanonical.trim(), currentUrl).toString();
    } catch {
      canonicalUrl = rawCanonical.trim();
    }
  }

  // 4. Meta robots
  const metaRobots = $('meta[name="robots" i]').attr('content')?.trim() || null;
  const isNoindex = metaRobots ? /noindex/i.test(metaRobots) : false;
  const isNofollow = metaRobots ? /nofollow/i.test(metaRobots) : false;

  // 5. Headings
  const h1Headings: string[] = [];
  $('h1').each((_, el) => {
    const text = $(el).text().trim();
    if (text) h1Headings.push(text);
  });

  const h2Headings: string[] = [];
  $('h2').each((_, el) => {
    const text = $(el).text().trim();
    if (text) h2Headings.push(text);
  });

  // 6. Word count
  const bodyText = $('body').text().replace(/\s+/g, ' ').trim();
  const wordCount = bodyText ? bodyText.split(' ').filter(Boolean).length : 0;

  // 7. Image audit
  let totalImages = 0;
  let imagesMissingAlt = 0;
  const imagesMissingAltDetails: Array<{ src?: string; reason: string }> = [];

  $('img').each((_, el) => {
    totalImages++;
    const alt = $(el).attr('alt');
    const src = $(el).attr('src');
    if (alt === undefined || alt === null || alt.trim() === '') {
      imagesMissingAlt++;
      if (imagesMissingAltDetails.length < 10) {
        imagesMissingAltDetails.push({
          src: src || 'unknown',
          reason: alt === undefined ? 'Missing alt attribute' : 'Empty alt attribute',
        });
      }
    }
  });

  // 8. Link extraction & classification
  const internalLinksSet = new Set<string>();
  const externalLinksSet = new Set<string>();
  const normalizedBase = baseDomain.toLowerCase().replace(/^www\./, '');

  $('a[href]').each((_, el) => {
    const href = $(el).attr('href')?.trim();
    if (!href) return;

    // Skip anchor-only, mailto, tel, javascript, data URLs
    if (
      href.startsWith('#') ||
      href.startsWith('mailto:') ||
      href.startsWith('tel:') ||
      href.startsWith('javascript:') ||
      href.startsWith('data:')
    ) {
      return;
    }

    try {
      const resolved = new URL(href, currentUrl);
      // Strip fragment
      resolved.hash = '';

      if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') {
        return;
      }

      const linkHost = resolved.hostname.toLowerCase().replace(/^www\./, '');

      if (linkHost === normalizedBase || linkHost.endsWith(`.${normalizedBase}`)) {
        internalLinksSet.add(resolved.toString());
      } else {
        externalLinksSet.add(resolved.toString());
      }
    } catch {
      // Ignore malformed href
    }
  });

  return {
    title,
    metaDescription,
    canonicalUrl,
    metaRobots,
    isNoindex,
    isNofollow,
    h1Headings,
    h2Headings,
    wordCount,
    totalImages,
    imagesMissingAlt,
    imagesMissingAltDetails,
    internalLinks: Array.from(internalLinksSet),
    externalLinks: Array.from(externalLinksSet),
  };
}
