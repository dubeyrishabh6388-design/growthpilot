# GrowthPilot — Technical SEO Rules Reference

GrowthPilot evaluates 18 distinct technical SEO rules across every crawled URL. Each finding is tagged with a rule key, severity, evidence object, and remediation recommendation.

| # | Rule Key | Severity | Penalty | Evaluation Logic | Recommendation |
|---|---|---|---|---|---|
| 1 | `HTTP_5XX_SERVER_ERROR` | `CRITICAL` | -10 pts | HTTP status code >= 500 | Inspect backend server error logs and resolve web server fault. |
| 2 | `HTTP_4XX_CLIENT_ERROR` | `HIGH` | -4 pts | HTTP status code >= 400 and < 500 (e.g. 404, 403, 410) | Fix or remove broken URL, or configure a permanent 301 redirect. |
| 3 | `REDIRECT_CHAIN_EXCESSIVE` | `MEDIUM` | -2 pts | Redirect chain contains > 2 hops | Consolidate multiple redirect hops into a single direct 301 redirect. |
| 4 | `REDIRECT_LOOP` | `CRITICAL` | -10 pts | Circular redirect or HTTP 310 detected | Resolve circular redirect destination immediately. |
| 5 | `MISSING_TITLE` | `HIGH` | -4 pts | `<title>` tag is missing or empty | Add a descriptive and unique title tag between 30 and 60 characters. |
| 6 | `TITLE_TOO_LONG` | `LOW` | -0.5 pt | `<title>` length > 60 characters | Shorten title tag to under 60 characters to prevent SERP truncation. |
| 7 | `DUPLICATE_TITLE` | `MEDIUM` | -2 pts | Exact title tag matches another indexable crawled page | Create unique title tags for every page to avoid keyword cannibalization. |
| 8 | `MISSING_META_DESCRIPTION` | `MEDIUM` | -2 pts | `<meta name="description">` missing or empty | Add an informative meta description between 70 and 160 characters. |
| 9 | `META_DESCRIPTION_TOO_LONG` | `LOW` | -0.5 pt | Meta description length > 160 characters | Reduce meta description length to 160 characters or less. |
| 10 | `DUPLICATE_META_DESCRIPTION` | `LOW` | -0.5 pt | Exact meta description matches another page | Write distinct meta descriptions tailored to each specific landing page. |
| 11 | `MISSING_H1` | `HIGH` | -4 pts | Zero `<h1>` heading elements detected | Include exactly one primary `<h1>` heading summarizing the main subject. |
| 12 | `MULTIPLE_H1` | `LOW` | -0.5 pt | More than one `<h1>` heading element on a page | Use only one `<h1>` per page; convert secondary headings to `<h2>` or `<h3>`. |
| 13 | `MISSING_CANONICAL` | `LOW` | -0.5 pt | No `<link rel="canonical">` element present | Add a self-referential canonical tag to prevent duplicate content issues. |
| 14 | `CANONICAL_MISMATCH` | `MEDIUM` | -2 pts | Canonical tag URL differs from both requested & final URL | Verify canonical URL points to the authoritative page. |
| 15 | `NOINDEX_PAGE` | `LOW` | -0.5 pt | `<meta name="robots">` contains `noindex` directive | Confirm whether this page was intentionally excluded from search indexes. |
| 16 | `IMAGE_MISSING_ALT` | `LOW` | -0.5 pt | One or more `<img>` tags lack an `alt` attribute | Add meaningful alt attributes for accessibility and image SEO. |
| 17 | `SLOW_PAGE_RESPONSE` | `MEDIUM` | -2 pts | Total response time exceeds 2000 ms (2.0s) | Optimize server latency, database queries, and content delivery networks. |
| 18 | `BROKEN_INTERNAL_LINK` | `HIGH` | -4 pts | Page hyperlinks to an internal URL returning HTTP 4xx/5xx | Update or remove broken hyperlink to prevent crawl budget waste. |

---

## Health Score Calculation Algorithm

$$\text{Health Score} = \max\left(0, \min\left(100, 100 - \sum \text{Penalties}\right)\right)$$

Where penalties are weighted by issue severity:
- `CRITICAL`: 10 points deduction per finding
- `HIGH`: 4 points deduction per finding
- `MEDIUM`: 2 points deduction per finding
- `LOW`: 0.5 point deduction per finding
