# GrowthPilot — Functional Specification Document (FRD)
*Detailed Functional Behavior and Traceable Requirement Specifications*

---

## 1. Identity, Workspace & Access Management

### 1.1 Authentication & Session Lifecycle
- **FR-AUTH-01:** Users sign in with email/password (hashed using Argon2id/bcrypt) or supported SSO. Account recovery sends time-bound cryptographic reset tokens.
- **FR-AUTH-02:** Access tokens are short-lived (15 minutes). Refresh tokens are rotated with sliding expiration (7 days) and stored securely (HttpOnly, Secure, SameSite cookies). Token revocation invalidates all user sessions immediately on logout or password change.

### 1.2 Organizations & Workspaces
- **FR-ORG-01:** Organizations have a unique ID, slug, display name, logo URL, default timezone (e.g. `UTC`), base currency (e.g. `USD`), and settings JSON.
- **FR-ORG-02:** Admins invite team members via email, assign designated workspace roles, deactivate members, and inspect activity logs.
- **FR-ORG-03:** Organizations organize assets hierarchically: `Organization` -> `Brand` -> `Website`.

### 1.3 Role-Based Access Control (RBAC)
- **FR-RBAC-01:** Every protected API endpoint verifies identity and validates permission against the target tenant resource.
- **FR-RBAC-02:** Standard roles:
  1. **Platform Owner:** Global administration and cross-tenant configuration.
  2. **Organization Admin:** Workspace settings, user invitations, integrations, and asset administration.
  3. **Marketing Manager:** Campaigns, tasks, content approvals, budget reviews, and executive reporting.
  4. **SEO Specialist:** Crawl configurations, SEO issues, keyword research, rankings, and backlinks.
  5. **Content Manager:** Content briefs, drafts, editorial calendar, and review submissions.
  6. **Social Manager:** Social accounts, composition, post queue, scheduling, and channel insights.
  7. **Paid Ads Specialist:** Ad account connection, performance reviews, budget pacing, and alerts.
  8. **Analyst:** Analytics dashboards, custom views, and data exports (read-only data access).
  9. **Approver:** Reviewing and approving/rejecting briefs, posts, and change requests.
  10. **Executive / Viewer:** Read-only high-level dashboards and finalized reports.

### 1.4 Audit Logging
- **FR-AUD-01:** All sensitive actions (role modification, credential update, crawler start, publish, export, budget recommendation review) log: `actor_id`, `organization_id`, `action`, `entity_type`, `entity_id`, `outcome` (`SUCCESS`/`FAILURE`), `ip_address`, `user_agent`, `metadata`, and `occurred_at`.

---

## 2. Website Portfolio Management
- **FR-WEB-01:** Register websites with URL, normalized domain, brand link, default language, target market/region, owner, and tags.
- **FR-WEB-02:** URL validation normalizes protocols (`https://`), strips tracking fragments, validates DNS, and rejects duplicate domains within the same organization.
- **FR-WEB-03:** Domain ownership verification via DNS TXT record or HTML meta tag.
- **FR-WEB-04:** Website dashboard displays health score, crawl status, last crawl date, connected integrations, and 30-day KPI delta.
- **FR-WEB-05:** Websites can be archived (soft-deleted), retaining all historical crawls, metrics, and audit logs.
- **FR-WEB-06:** Portfolio search and filter by brand, owner, market, status, and custom tags.

---

## 3. SEO Crawler & Technical Intelligence
- **FR-SEO-01:** Execute manual and scheduled crawls. Configurable depth (1 to 5), page cap (10 to 5,000 pages for MVP), allowed/excluded path regexes, and user-agent string.
- **FR-SEO-02:** Strict `robots.txt` compliance, rate limiting (1 to 5 req/sec), concurrency controls, and SSRF defense (blocking private IPs).
- **FR-SEO-03:** Inspect and store URL, HTTP status code, canonical tag, title tag, meta description, H1/H2 headings, robots directives (`noindex`, `nofollow`), internal/external links, and load latency.
- **FR-SEO-04:** Automatic issue detection engine:
  - *Broken Links:* 4xx/5xx internal/external links.
  - *Redirect Chains:* Redirect loops or >2 hops.
  - *Metadata Gaps:* Missing/empty or duplicate title and meta description tags.
  - *Heading Gaps:* Missing H1 or multiple H1 tags.
  - *Canonical Issues:* Missing canonical, non-self canonical, or canonical pointing to 4xx/redirect.
  - *Indexability:* `noindex` headers/meta or blocked by `robots.txt`.
  - *Image Assets:* Missing `alt` attributes and oversized images.
- **FR-SEO-05:** Each finding records: `rule_key`, `severity` (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`), `url`, `evidence_data` (JSON), `recommendation`, `first_seen_at`, and `last_seen_at`.
- **FR-SEO-06:** Filter issues by severity, issue type, URL pattern, resolution status, assignee, and discovery date.
- **FR-SEO-07:** Direct conversion of SEO issues into assigned remediation tasks with priority and due date.
- **FR-SEO-08:** Subsequent crawls validate whether previous issues were resolved; resolved issues are marked `RESOLVED`, but if broken again, reopened with full historical link.
- **FR-SEO-09:** Crawl control: pause, cancel, timeout handling, retries with backoff, and full crawl logs.
- **FR-SEO-10:** PageSpeed Insights / CrUX API observation integration (FCP, LCP, CLS, FID/INP).
- **FR-SEO-11:** Export audit summary and findings table to CSV or PDF report.

---

## 4. Google Search Console & Keyword Intelligence
- **FR-GSC-01:** Google OAuth connection and property selection (URL-prefix or domain properties).
- **FR-GSC-02:** Incremental synchronization of clicks, impressions, CTR, and average position aggregated by date, search query, landing page, country, and device.
- **FR-GSC-03:** Performance trend charts, top-performing queries, rising queries, top landing pages, and country/device breakdowns.
- **FR-GSC-04:** Keyword portfolio tracking: target keyword, target URL, search intent (`INFORMATIONAL`, `NAVIGATIONAL`, `COMMERCIAL`, `TRANSACTIONAL`), priority, and tags.
- **FR-KW-01 / KW-02:** Rank observation ingestion (via ranking provider or manual rank checks), disclosing date, device, location, and rank position.
- **FR-KW-03:** Heuristic flags for keyword cannibalization (multiple URLs ranking for same query) and significant position drop warnings.
- **FR-GSC-05:** Visibility into sync status, data lag (GSC typically has a 48-72h lag window), and coverage constraints.

---

## 5. Backlink Management
- **FR-BL-01:** Import backlink records via licensed provider API or CSV upload mapping.
- **FR-BL-02:** Track source URL, referring domain, target URL, anchor text, link attributes (`dofollow`, `nofollow`, `sponsored`, `ugc`), discovery date, and provider source.
- **FR-BL-03:** Lifecycle state: `ACTIVE`, `LOST`, `REDIRECTED`, `UNKNOWN`.
- **FR-BL-04:** Search and filter by target page, source domain, anchor text, attribute, and status.
- **FR-BL-05:** Outreach prospect pipeline: prospect domain, contact person, email, outreach stage (`IDENTIFIED`, `CONTACTED`, `IN_DISCUSSION`, `PLACED`, `REJECTED`), owner, next action date, and notes.
- **FR-BL-06:** Alerts when referring domains drop below threshold or when high-value backlinks target 404 pages.
- **FR-BL-08:** Ethical and safe backlink governance: source citation for all metrics; strictly no automated toxic labeling or programmatic disavow generation.

---

## 6. Content Marketing & Editorial Operations
- **FR-CONT-01:** Content briefs: topic, target audience, search intent, primary/secondary keywords, target URL, structural outline, call to action (CTA), assignee, and delivery deadline.
- **FR-CONT-02:** Rich text / Markdown draft editor with version history snapshotting, inline reviewer comments, and attachment uploads.
- **FR-CONT-03:** Configurable SEO and editorial checklist (e.g. target keyword in title, H1 present, word count range, meta description length, CTA verified).
- **FR-CONT-04:** Explicit editorial lifecycle state machine:
  `DRAFT` -> `IN_REVIEW` -> `CHANGES_REQUESTED` -> `APPROVED` -> `SCHEDULED` -> `PUBLISHED` -> `ARCHIVED`.
- **FR-CONT-05:** Interactive editorial calendar (Month, Week, List views) with drag-and-drop rescheduling and channel filters.
- **FR-CONT-06:** Link content pieces directly to campaigns, target websites, channels, and measurable KPIs.
- **FR-CONT-07 / CONT-08:** AI-assisted drafting (outlines, meta tags, titles, intro paragraphs), strictly labeled as `AI_DRAFT` and requiring human approval before advancing.
- **FR-CONT-09:** Publication tracking: record published canonical URL, publish date, author, and revision updates.

---

## 7. Social Media Management
- **FR-SOC-01:** Connect official social accounts (LinkedIn, Meta/Facebook/Instagram, X, YouTube, Pinterest) via OAuth; display granted permissions, expiration, and channel status.
- **FR-SOC-02:** Multi-channel post composer: channel selection, post text, media attachments, link previews, hashtags, campaign tagging, and scheduled timestamp.
- **FR-SOC-03:** Platform validation engine: character limits (e.g. 280 for X, 3000 for LinkedIn), image aspect ratios, video durations, and required hashtags.
- **FR-SOC-04:** Live platform previews rendering accurate desktop/mobile mockups for selected networks.
- **FR-SOC-05:** Mandatory approval workflow: unauthorized users cannot schedule directly without signoff from an authorized Social Manager or Approver.
- **FR-SOC-06:** Scheduled publishing: automated API dispatch where official APIs permit; for unsupported channels, provide structured manual handoff reminders and export packets.
- **FR-SOC-07:** Post status tracking: `DRAFT`, `PENDING_APPROVAL`, `APPROVED`, `SCHEDULED`, `PUBLISHED`, `FAILED`. On failure, capture raw provider error and flag retry eligibility.
- **FR-SOC-09:** Sync organic post performance (reach, impressions, likes, comments, shares, video views).

---

## 8. Google Ads / Paid Media
- **FR-ADS-01:** Connect Google Ads customer accounts via OAuth and approved developer token.
- **FR-ADS-02:** Hierarchical navigation: Customer Account -> Campaign -> Ad Group.
- **FR-ADS-03:** Daily sync of campaign metrics: impressions, clicks, cost (micros converted to currency), conversions, conversion value, and search terms.
- **FR-ADS-04:** Calculated KPIs: CTR (`clicks / impressions`), CPC (`cost / clicks`), Conversion Rate (`conversions / clicks`), ROAS (`conversion_value / cost`).
- **FR-ADS-05:** Comparison date ranges (e.g. last 30 days vs previous 30 days, Year-over-Year).
- **FR-ADS-06:** Spend and budget pacing anomaly alerts (e.g. daily burn rate > 130% of scheduled budget).
- **FR-ADS-07:** Evidence-backed recommendations (e.g., negative keyword additions, budget reallocation) with metric justification.
- **FR-ADS-08:** Strict MVP rule: **Reporting-only**. Writing budgets or changing campaign status in Google Ads is strictly prohibited in MVP.

---

## 9. Google Analytics 4 (GA4) & Attribution
- **FR-GA-01:** Connect GA4 properties and map them directly to registered websites.
- **FR-GA-02:** Ingest daily metrics: total users, new users, sessions, page views, bounce rate / engagement rate, key conversion events, and purchase revenue.
- **FR-GA-03:** Dimension breakdowns: Default Channel Grouping, Source/Medium, Landing Page, Country, and Device Category.
- **FR-GA-04:** UTM campaign tracking guidelines and URL builder with parameter validation.
- **FR-GA-05 / GA-06:** Transparent attribution disclosure: explicitly label GA4 attribution model (e.g., Data-Driven Attribution) and never merge GA4 clicks with Google Ads or GSC clicks without distinct column labels.

---

## 10. AI Marketing Assistant & Recommendations
- **FR-AI-01:** Context-aware Q&A: users ask questions about their marketing performance; responses cite exact date ranges, accounts, and metrics. All context is filtered strictly by the user's workspace permissions.
- **FR-AI-02:** Draft generation for content briefs, meta titles/descriptions, social captions, and executive report summaries.
- **FR-AI-03:** Structured optimization recommendations:
  - `impact_hypothesis` (Expected uplift)
  - `effort` (`LOW`, `MEDIUM`, `HIGH`)
  - `confidence` (`0.0 - 1.0`)
  - `evidence_data` (Specific metrics supporting the recommendation)
  - `suggested_action`
- **FR-AI-04:** Recommendation workflow: user can `ACCEPT` (convert to task), `DISMISS`, or `EDIT`.
- **FR-AI-05:** Zero autonomous writes: AI cannot execute external API calls, spend money, or publish posts.

---

## 11. Campaigns, Tasks & Approvals
- **FR-CAMP-01:** Multi-channel campaigns with start/end dates, total budget, target KPIs, channel allocation, and designated campaign lead.
- **FR-TASK-01:** Task entity: `title`, `description`, `owner_id`, `assignee_id`, `priority` (`URGENT`, `HIGH`, `MEDIUM`, `LOW`), `status` (`BACKLOG`, `TODO`, `IN_PROGRESS`, `BLOCKED`, `IN_REVIEW`, `DONE`, `CANCELLED`), `due_date`, `labels`, and polymorphic links to SEO issues, content items, or campaigns.
- **FR-APPR-01:** Unified approval queue: items pending review (content briefs, social posts, recommendations), with actions: `APPROVE`, `REJECT`, `REQUEST_CHANGES`, mandatory reviewer comment, and timestamp.

---

## 12. Dashboards & Multi-Format Reporting
- **FR-DASH-01:** 8 Dedicated Dashboards:
  1. **Executive Dashboard:** High-level blended KPI overview (organic traffic, paid spend, conversions, blended ROAS, critical SEO issues, overdue tasks, source data freshness).
  2. **SEO Dashboard:** Audit score, severity breakdown, crawl trends, GSC clicks/impressions, top queries, keyword ranking changes.
  3. **Backlink Dashboard:** Referring domain counts, gained vs lost links, top target pages, outreach pipeline stages.
  4. **Content Operations Dashboard:** Briefs by stage, editorial calendar roadmap, publishing velocity, content author performance.
  5. **Social Dashboard:** Scheduled vs published posts, cross-channel reach, engagement rate, top-performing posts.
  6. **Paid Media Dashboard:** Spend, impressions, clicks, CPC, ROAS, budget pacing gauge, campaign comparison.
  7. **Website Analytics Dashboard:** GA4 sessions, user acquisition channels, top landing pages, conversion funnel.
  8. **Operations Dashboard:** Background job health, sync latency, crawler queue, external API quota consumption, audit events.
- **FR-REP-01:** Reusable report templates: select specific widgets, date filters, and custom notes.
- **FR-REP-02:** High-fidelity PDF generation with clean corporate layout and CSV data exports preserving raw dimensions and definitions.
- **FR-REP-03:** Scheduled recurring report runs delivered to authorized team email lists.
