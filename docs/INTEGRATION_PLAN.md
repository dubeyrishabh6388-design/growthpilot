# GrowthPilot — Integration Plan & Provider Adapters
*External Provider Architecture, OAuth Lifecycles, and Mock Adapter Strategy*

---

## 1. Provider Adapter Architecture

All external integrations implement a standardized TypeScript interface `ProviderAdapter`:

```typescript
export interface ProviderAdapter<TConfig, TSyncResult> {
  providerName: string;
  validateConnection(credentials: EncryptedCredentials): Promise<ConnectionHealth>;
  refreshToken(refreshToken: string): Promise<TokenRefreshResult>;
  syncData(config: SyncConfig): Promise<TSyncResult>;
  handleRateLimit(error: unknown): RateLimitPolicy;
}
```

---

## 2. Supported Providers & Scopes

| Provider | Purpose | Required OAuth Scopes | Limitations / Quota Caveats |
| :--- | :--- | :--- | :--- |
| **Google Search Console** | Organic queries, clicks, impressions, CTR, position | `https://www.googleapis.com/auth/webmasters.readonly` | 48-72h data lag; anonymized low-volume queries |
| **Google Analytics 4** | Sessions, users, conversions, revenue by channel | `https://www.googleapis.com/auth/analytics.readonly` | Property permissions; attribution model variances |
| **Google Ads API** | Ad spend, clicks, impressions, conversions, pacing | `https://www.googleapis.com/auth/adwords` | Developer Token approval required; **MVP is strictly Read-Only** |
| **PageSpeed / CrUX** | Performance diagnostics, Core Web Vitals | API Key (`pagespeedonline.googleapis.com`) | Field data requires sufficient URL traffic volume |
| **Ahrefs / Semrush** | Referring domains, backlinks, competitor tracking | Enterprise API Key | Paid subscription cost; rate limits per tier |
| **Meta Graph API** | Facebook/Instagram publishing and page insights | `pages_manage_posts`, `pages_read_engagement` | Meta App Review required; token expiration policies |
| **LinkedIn API** | LinkedIn company page publishing and analytics | `w_organization_social`, `r_organization_social` | Organization Admin role required |
| **OpenAI / Claude API**| Content outlines, drafts, SEO recommendations | Secret Key (`api.openai.com` / `anthropic`) | Token usage budgets; prompt privacy policies |

---

## 3. Mock Adapter Strategy & Test Fixtures

When real external credentials are not configured (e.g. local development, testing, staging), GrowthPilot seamlessly swaps the live client for a **Mock Provider Adapter**:
- Generates mathematically consistent and realistic time-series metrics.
- Flags all generated data with `source_metadata: { is_mock: true, fixture: "standard_enterprise_site" }`.
- Preserves the identical database entity structure and response shapes.
- UI displays an amber badge: `Mock Provider Active (Development Mode)` so users and testers are never misled into believing fake metrics are live provider data.

---

## 4. Error Normalization Taxonomy

External errors are mapped to internal canonical error codes:
- `PROVIDER_AUTH_EXPIRED`: OAuth token is invalid or revoked. Alert user to reconnect.
- `PROVIDER_QUOTA_EXCEEDED`: API quota exhausted. Apply backoff and queue retry after reset window.
- `PROVIDER_UPSTREAM_OUTAGE`: 5xx received from provider. Exponential backoff with jitter.
- `PROVIDER_CAPABILITY_UNSUPPORTED`: Channel does not support automated API publishing. Handoff to manual workflow.
