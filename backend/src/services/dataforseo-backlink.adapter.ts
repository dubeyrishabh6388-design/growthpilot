export interface DataForSeoBacklinkItem {
  sourceUrl: string;
  sourceDomain: string;
  targetUrl: string;
  anchorText?: string;
  relAttribute?: string;
  attributes?: string[];
  firstSeen?: Date;
  lastSeen?: Date;
  dofollow?: boolean;
}

export interface DataForSeoFetchResult {
  success: boolean;
  code?: string;
  message?: string;
  totalCount?: number;
  items: DataForSeoBacklinkItem[];
}

export class DataForSeoBacklinkAdapter {
  private login?: string;
  private password?: string;
  private baseUrl: string = 'https://api.dataforseo.com/v3';

  constructor(login?: string, password?: string) {
    this.login = login || process.env.DATAFORSEO_LOGIN;
    this.password = password || process.env.DATAFORSEO_PASSWORD || process.env.DATAFORSEO_API_KEY;
  }

  /**
   * Checks if valid credentials have been provided in the environment.
   */
  public isConfigured(): boolean {
    return Boolean(this.login && this.password);
  }

  /**
   * Fetches live backlinks from DataForSEO v3 Backlinks API.
   * Returns structured DATA_PROVIDER_NOT_CONFIGURED when credentials are missing.
   * Never injects fake or synthetic data.
   */
  public async fetchBacklinks(
    targetDomain: string,
    options: { limit?: number; offset?: number } = {}
  ): Promise<DataForSeoFetchResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        code: 'DATA_PROVIDER_NOT_CONFIGURED',
        message:
          'DataForSEO provider credentials (DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD) are not configured. Use CSV import or configure API keys.',
        items: [],
      };
    }

    try {
      const authHeader = 'Basic ' + Buffer.from(`${this.login}:${this.password}`).toString('base64');
      const cleanDomain = targetDomain.replace(/^https?:\/\//, '').replace(/\/.*$/, '');

      const response = await fetch(`${this.baseUrl}/backlinks/backlinks/live`, {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          {
            target: cleanDomain,
            limit: Math.min(100, options.limit || 50),
            offset: options.offset || 0,
            order_by: ['first_seen,desc'],
          },
        ]),
      });

      if (!response.ok) {
        return {
          success: false,
          code: `HTTP_${response.status}`,
          message: `DataForSEO API responded with HTTP status ${response.status}: ${response.statusText}`,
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

      const result = task.result?.[0];
      const rawItems = result?.items || [];
      const totalCount = result?.total_count || rawItems.length;

      const items: DataForSeoBacklinkItem[] = rawItems.map((item: any) => {
        const isDofollow = Boolean(item.dofollow);
        const relAttribute = isDofollow ? 'dofollow' : 'nofollow';
        const attributes: string[] = [];
        if (isDofollow) attributes.push('dofollow');
        if (item.is_nofollow) attributes.push('nofollow');
        if (item.is_sponsored) attributes.push('sponsored');
        if (item.is_ugc) attributes.push('ugc');

        return {
          sourceUrl: item.url_from,
          sourceDomain: item.domain_from || (item.url_from ? new URL(item.url_from).hostname : 'unknown'),
          targetUrl: item.url_to,
          anchorText: item.anchor || '',
          relAttribute,
          attributes: attributes.length > 0 ? attributes : [relAttribute],
          firstSeen: item.first_seen ? new Date(item.first_seen) : new Date(),
          lastSeen: item.last_seen ? new Date(item.last_seen) : new Date(),
          dofollow: isDofollow,
        };
      });

      return {
        success: true,
        totalCount,
        items,
      };
    } catch (err: any) {
      return {
        success: false,
        code: 'NETWORK_ERROR',
        message: `Failed to connect to DataForSEO: ${err.message}`,
        items: [],
      };
    }
  }
}
