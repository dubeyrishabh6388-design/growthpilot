export interface DataForSeoKeywordIntersectionItem {
  keyword: string;
  searchIntent?: string;
  searchVolume: number | null;
  keywordDifficulty: number | null;
  cpc: number | null;
  userRank: number | null;
  userUrl: string | null;
  competitorRank: number | null;
  competitorUrl: string | null;
  dataSource: 'DATAFORSEO_LIVE' | 'SYNTHETIC';
}

export interface DataForSeoRankedKeywordItem {
  keyword: string;
  searchIntent?: string;
  searchVolume: number | null;
  keywordDifficulty: number | null;
  cpc: number | null;
  rank: number | null;
  url: string | null;
  dataSource: 'DATAFORSEO_LIVE' | 'SYNTHETIC';
}

export interface DataForSeoCompetitorDiscoveryItem {
  domain: string;
  avgPosition: number;
  intersections: number;
  fullDomain: string;
}

export interface DataForSeoBacklinkIntersectionItem {
  referringDomain: string;
  domainAuthority: number | null;
  competitorLinksCount: number;
  userLinksCount: number;
  targetCompetitorUrl: string | null;
  dataSource: 'DATAFORSEO_LIVE' | 'SYNTHETIC';
}

export interface DataForSeoResponse<T> {
  success: boolean;
  code?: string;
  message?: string;
  items: T[];
  cost?: number;
  requestCount?: number;
}

export interface AdapterOptions {
  limit?: number;
  offset?: number;
  locationCode?: number;
  languageCode?: string;
  allowSyntheticFixtures?: boolean;
}

export class DataForSeoLabsAdapter {
  private login?: string;
  private password?: string;
  private baseUrl: string = 'https://api.dataforseo.com/v3';

  constructor(login?: string, password?: string) {
    this.login = login || process.env.DATAFORSEO_LOGIN;
    this.password = password || process.env.DATAFORSEO_PASSWORD || process.env.DATAFORSEO_API_KEY;
  }

  public isConfigured(): boolean {
    return Boolean(this.login && this.password);
  }

  private cleanDomain(raw: string): string {
    return raw
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '')
      .replace(/^www\./, '');
  }

  private getAuthHeader(): string {
    return 'Basic ' + Buffer.from(`${this.login}:${this.password}`).toString('base64');
  }

  /**
   * Fetches domain intersection comparing userDomain and competitorDomain.
   * Discovers shared and unshared ranking keywords.
   */
  public async getDomainIntersection(
    userDomain: string,
    competitorDomain: string,
    options: AdapterOptions = {}
  ): Promise<DataForSeoResponse<DataForSeoKeywordIntersectionItem>> {
    if (!this.isConfigured()) {
      if (options.allowSyntheticFixtures) {
        return this.generateSyntheticIntersection(userDomain, competitorDomain);
      }
      return {
        success: false,
        code: 'DATA_PROVIDER_NOT_CONFIGURED',
        message: 'DataForSEO provider credentials (DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD) are not configured. Cannot fetch live domain intersection.',
        items: [],
      };
    }

    try {
      const cleanUser = this.cleanDomain(userDomain);
      const cleanComp = this.cleanDomain(competitorDomain);
      const limit = Math.min(100, options.limit || 50);

      const response = await fetch(`${this.baseUrl}/dataforseo_labs/google/domain_intersection/live`, {
        method: 'POST',
        headers: {
          Authorization: this.getAuthHeader(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          {
            target1: cleanUser,
            target2: cleanComp,
            location_code: options.locationCode || 2840, // US
            language_code: options.languageCode || 'en',
            limit,
            order_by: ['keyword_data.keyword_info.search_volume,desc'],
          },
        ]),
      });

      if (!response.ok) {
        return {
          success: false,
          code: `HTTP_${response.status}`,
          message: `DataForSEO API error: ${response.status} ${response.statusText}`,
          items: [],
        };
      }

      const body: any = await response.json();
      const task = body?.tasks?.[0];
      if (!task || task.status_code !== 20000) {
        return {
          success: false,
          code: 'API_ERROR',
          message: task?.status_message || 'DataForSEO returned a non-successful status code',
          items: [],
        };
      }

      const rawItems = task.result?.[0]?.items || [];
      const cost = task.cost || 0;

      const items: DataForSeoKeywordIntersectionItem[] = rawItems.map((item: any) => {
        const kwData = item.keyword_data || {};
        const kwInfo = kwData.keyword_info || {};
        const firstDomain = item.first_domain_serp_element;
        const secondDomain = item.second_domain_serp_element;

        return {
          keyword: item.keyword,
          searchIntent: kwData.search_intent_info?.main_intent?.toUpperCase() || null,
          searchVolume: typeof kwInfo.search_volume === 'number' ? kwInfo.search_volume : null,
          keywordDifficulty: typeof kwData.keyword_properties?.keyword_difficulty === 'number' ? kwData.keyword_properties.keyword_difficulty : null,
          cpc: typeof kwInfo.cpc === 'number' ? kwInfo.cpc : null,
          userRank: firstDomain ? firstDomain.rank_absolute || firstDomain.rank_group : null,
          userUrl: firstDomain?.url || null,
          competitorRank: secondDomain ? secondDomain.rank_absolute || secondDomain.rank_group : null,
          competitorUrl: secondDomain?.url || null,
          dataSource: 'DATAFORSEO_LIVE',
        };
      });

      return {
        success: true,
        items,
        cost,
        requestCount: 1,
      };
    } catch (err: any) {
      return {
        success: false,
        code: 'NETWORK_ERROR',
        message: `Failed to query DataForSEO: ${err.message}`,
        items: [],
      };
    }
  }

  /**
   * Fetches top ranked keywords for a specific competitor domain.
   */
  public async getRankedKeywords(
    targetDomain: string,
    options: AdapterOptions = {}
  ): Promise<DataForSeoResponse<DataForSeoRankedKeywordItem>> {
    if (!this.isConfigured()) {
      if (options.allowSyntheticFixtures) {
        return this.generateSyntheticRankedKeywords(targetDomain);
      }
      return {
        success: false,
        code: 'DATA_PROVIDER_NOT_CONFIGURED',
        message: 'DataForSEO provider credentials are not configured.',
        items: [],
      };
    }

    try {
      const cleanTarget = this.cleanDomain(targetDomain);
      const limit = Math.min(100, options.limit || 50);

      const response = await fetch(`${this.baseUrl}/dataforseo_labs/google/ranked_keywords/live`, {
        method: 'POST',
        headers: {
          Authorization: this.getAuthHeader(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          {
            target: cleanTarget,
            location_code: options.locationCode || 2840,
            language_code: options.languageCode || 'en',
            limit,
          },
        ]),
      });

      if (!response.ok) {
        return {
          success: false,
          code: `HTTP_${response.status}`,
          message: `DataForSEO API error: ${response.status}`,
          items: [],
        };
      }

      const body: any = await response.json();
      const task = body?.tasks?.[0];
      if (!task || task.status_code !== 20000) {
        return {
          success: false,
          code: 'API_ERROR',
          message: task?.status_message || 'API error',
          items: [],
        };
      }

      const rawItems = task.result?.[0]?.items || [];
      const cost = task.cost || 0;

      const items: DataForSeoRankedKeywordItem[] = rawItems.map((item: any) => {
        const kwData = item.keyword_data || {};
        const kwInfo = kwData.keyword_info || {};
        const serp = item.ranked_serp_element?.serp_item;

        return {
          keyword: item.keyword_data?.keyword || item.keyword,
          searchIntent: kwData.search_intent_info?.main_intent?.toUpperCase() || null,
          searchVolume: typeof kwInfo.search_volume === 'number' ? kwInfo.search_volume : null,
          keywordDifficulty: typeof kwData.keyword_properties?.keyword_difficulty === 'number' ? kwData.keyword_properties.keyword_difficulty : null,
          cpc: typeof kwInfo.cpc === 'number' ? kwInfo.cpc : null,
          rank: serp ? serp.rank_absolute || serp.rank_group : null,
          url: serp?.url || null,
          dataSource: 'DATAFORSEO_LIVE',
        };
      });

      return {
        success: true,
        items,
        cost,
        requestCount: 1,
      };
    } catch (err: any) {
      return {
        success: false,
        code: 'NETWORK_ERROR',
        message: err.message,
        items: [],
      };
    }
  }

  /**
   * Discovers automated competitor domains using SERP keyword overlap.
   */
  public async getCompetitorDomains(
    targetDomain: string,
    options: AdapterOptions = {}
  ): Promise<DataForSeoResponse<DataForSeoCompetitorDiscoveryItem>> {
    if (!this.isConfigured()) {
      return {
        success: false,
        code: 'DATA_PROVIDER_NOT_CONFIGURED',
        message: 'DataForSEO provider credentials are not configured.',
        items: [],
      };
    }

    try {
      const cleanTarget = this.cleanDomain(targetDomain);
      const limit = Math.min(20, options.limit || 10);

      const response = await fetch(`${this.baseUrl}/dataforseo_labs/google/competitors_domain/live`, {
        method: 'POST',
        headers: {
          Authorization: this.getAuthHeader(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          {
            target: cleanTarget,
            location_code: options.locationCode || 2840,
            language_code: options.languageCode || 'en',
            limit,
          },
        ]),
      });

      if (!response.ok) {
        return {
          success: false,
          code: `HTTP_${response.status}`,
          message: `API HTTP error ${response.status}`,
          items: [],
        };
      }

      const body: any = await response.json();
      const task = body?.tasks?.[0];
      if (!task || task.status_code !== 20000) {
        return {
          success: false,
          code: 'API_ERROR',
          message: task?.status_message || 'DataForSEO error',
          items: [],
        };
      }

      const rawItems = task.result?.[0]?.items || [];
      const items: DataForSeoCompetitorDiscoveryItem[] = rawItems.map((item: any) => ({
        domain: item.domain,
        avgPosition: item.avg_position || 0,
        intersections: item.intersections || 0,
        fullDomain: item.full_domain || item.domain,
      }));

      return {
        success: true,
        items,
        cost: task.cost,
        requestCount: 1,
      };
    } catch (err: any) {
      return {
        success: false,
        code: 'NETWORK_ERROR',
        message: err.message,
        items: [],
      };
    }
  }

  /**
   * Fetches referring domains that link to competitorDomain but NOT userDomain (Link Intersect).
   */
  public async getBacklinkDomainIntersection(
    userDomain: string,
    competitorDomain: string,
    options: AdapterOptions = {}
  ): Promise<DataForSeoResponse<DataForSeoBacklinkIntersectionItem>> {
    if (!this.isConfigured()) {
      if (options.allowSyntheticFixtures) {
        return this.generateSyntheticBacklinkIntersection(userDomain, competitorDomain);
      }
      return {
        success: false,
        code: 'DATA_PROVIDER_NOT_CONFIGURED',
        message: 'DataForSEO credentials not configured.',
        items: [],
      };
    }

    try {
      const cleanUser = this.cleanDomain(userDomain);
      const cleanComp = this.cleanDomain(competitorDomain);
      const limit = Math.min(100, options.limit || 50);

      const response = await fetch(`${this.baseUrl}/backlinks/domain_intersection/live`, {
        method: 'POST',
        headers: {
          Authorization: this.getAuthHeader(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          {
            targets: {
              '1': cleanUser,
              '2': cleanComp,
            },
            exclude_targets: ['1'], // Exclude referring domains that already link to target 1 (user)
            limit,
            order_by: ['rank,desc'],
          },
        ]),
      });

      if (!response.ok) {
        return {
          success: false,
          code: `HTTP_${response.status}`,
          message: `API error ${response.status}`,
          items: [],
        };
      }

      const body: any = await response.json();
      const task = body?.tasks?.[0];
      if (!task || task.status_code !== 20000) {
        return {
          success: false,
          code: 'API_ERROR',
          message: task?.status_message || 'API error',
          items: [],
        };
      }

      const rawItems = task.result?.[0]?.items || [];
      const items: DataForSeoBacklinkIntersectionItem[] = rawItems.map((item: any) => ({
        referringDomain: item.domain,
        domainAuthority: typeof item.rank === 'number' ? item.rank : null,
        competitorLinksCount: item.backlinks || 1,
        userLinksCount: 0,
        targetCompetitorUrl: `https://${cleanComp}`,
        dataSource: 'DATAFORSEO_LIVE',
      }));

      return {
        success: true,
        items,
        cost: task.cost,
        requestCount: 1,
      };
    } catch (err: any) {
      return {
        success: false,
        code: 'NETWORK_ERROR',
        message: err.message,
        items: [],
      };
    }
  }

  // =========================================================================
  // Deterministic Synthetic Fixtures (strictly tagged SYNTHETIC for test suites)
  // =========================================================================

  private generateSyntheticIntersection(
    userDomain: string,
    competitorDomain: string
  ): DataForSeoResponse<DataForSeoKeywordIntersectionItem> {
    const cleanUser = this.cleanDomain(userDomain);
    const cleanComp = this.cleanDomain(competitorDomain);

    const items: DataForSeoKeywordIntersectionItem[] = [
      {
        keyword: 'enterprise cloud orchestration',
        searchIntent: 'COMMERCIAL',
        searchVolume: 5400,
        keywordDifficulty: 48,
        cpc: 8.50,
        userRank: 14,
        userUrl: `https://${cleanUser}/solutions/cloud-orchestration`,
        competitorRank: 2,
        competitorUrl: `https://${cleanComp}/cloud-orchestration`,
        dataSource: 'SYNTHETIC',
      },
      {
        keyword: 'kubernetes multi-cloud cost',
        searchIntent: 'INFORMATIONAL',
        searchVolume: 3200,
        keywordDifficulty: 35,
        cpc: 6.20,
        userRank: null, // User unranked -> MISSING_KEYWORD
        userUrl: null,
        competitorRank: 3,
        competitorUrl: `https://${cleanComp}/blog/k8s-cost-optimization`,
        dataSource: 'SYNTHETIC',
      },
      {
        keyword: 'cloud infrastructure automation tool',
        searchIntent: 'TRANSACTIONAL',
        searchVolume: 1900,
        keywordDifficulty: 52,
        cpc: 12.00,
        userRank: 12, // Page 2 -> Striking distance RANKING_OPPORTUNITY
        userUrl: `https://${cleanUser}/products/automation`,
        competitorRank: 4,
        competitorUrl: `https://${cleanComp}/platform/automation`,
        dataSource: 'SYNTHETIC',
      },
      {
        keyword: 'hybrid cloud deployment architecture',
        searchIntent: 'INFORMATIONAL',
        searchVolume: 2800,
        keywordDifficulty: 65,
        cpc: 9.40,
        userRank: 4,
        userUrl: `https://${cleanUser}/resources/hybrid-architecture`,
        competitorRank: 8,
        competitorUrl: `https://${cleanComp}/architecture-guide`,
        dataSource: 'SYNTHETIC',
      },
      {
        keyword: 'multi-cloud governance framework',
        searchIntent: 'COMMERCIAL',
        searchVolume: 1200,
        keywordDifficulty: 28,
        cpc: 7.10,
        userRank: null, // MISSING_KEYWORD
        userUrl: null,
        competitorRank: 5,
        competitorUrl: `https://${cleanComp}/governance-framework`,
        dataSource: 'SYNTHETIC',
      },
    ];

    return {
      success: true,
      items,
      cost: 0,
      requestCount: 0,
    };
  }

  private generateSyntheticRankedKeywords(targetDomain: string): DataForSeoResponse<DataForSeoRankedKeywordItem> {
    const clean = this.cleanDomain(targetDomain);
    const items: DataForSeoRankedKeywordItem[] = [
      {
        keyword: 'enterprise cloud orchestration',
        searchIntent: 'COMMERCIAL',
        searchVolume: 5400,
        keywordDifficulty: 48,
        cpc: 8.50,
        rank: 2,
        url: `https://${clean}/cloud-orchestration`,
        dataSource: 'SYNTHETIC',
      },
      {
        keyword: 'kubernetes multi-cloud cost',
        searchIntent: 'INFORMATIONAL',
        searchVolume: 3200,
        keywordDifficulty: 35,
        cpc: 6.20,
        rank: 3,
        url: `https://${clean}/blog/k8s-cost-optimization`,
        dataSource: 'SYNTHETIC',
      },
    ];

    return {
      success: true,
      items,
      cost: 0,
      requestCount: 0,
    };
  }

  private generateSyntheticBacklinkIntersection(
    _userDomain: string,
    competitorDomain: string
  ): DataForSeoResponse<DataForSeoBacklinkIntersectionItem> {
    const cleanComp = this.cleanDomain(competitorDomain);
    const items: DataForSeoBacklinkIntersectionItem[] = [
      {
        referringDomain: 'cloudcomputing-digest.org',
        domainAuthority: 68,
        competitorLinksCount: 4,
        userLinksCount: 0,
        targetCompetitorUrl: `https://${cleanComp}/cloud-orchestration`,
        dataSource: 'SYNTHETIC',
      },
      {
        referringDomain: 'devops-weekly-newsletter.io',
        domainAuthority: 54,
        competitorLinksCount: 2,
        userLinksCount: 0,
        targetCompetitorUrl: `https://${cleanComp}/blog/k8s-cost-optimization`,
        dataSource: 'SYNTHETIC',
      },
      {
        referringDomain: 'enterprise-tech-trends.com',
        domainAuthority: 72,
        competitorLinksCount: 5,
        userLinksCount: 0,
        targetCompetitorUrl: `https://${cleanComp}/governance-framework`,
        dataSource: 'SYNTHETIC',
      },
    ];

    return {
      success: true,
      items,
      cost: 0,
      requestCount: 0,
    };
  }
}
