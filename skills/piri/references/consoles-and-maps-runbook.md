# Piri — Search Consoles & Local Maps Runbook

## 1. Google Search Console
- **Portal:** https://search.google.com/search-console
- **Verification:** Prefer **Domain property** via DNS TXT record (covers `http`/`https` and subdomains). Fallback: upload `google<token>.html` into `public/`.
- **Actions:**
  1. Submit `https://example.com/sitemap.xml` under **Sitemaps**.
  2. Run **URL Inspection** on `/`, pricing, and top guides; click **Request Indexing**.
  3. Monitor **Performance** for clicks, rankings, and **AI Overviews & AI Mode** impressions.
  4. Confirm zero `Excluded by 'noindex' tag` errors on public pages.

## 2. Bing Webmaster Tools (Edge, Copilot & ChatGPT Search)
- **Portal:** https://www.bing.com/webmasters
- **Fast Path:** Click **Import from Google Search Console**.
- **Fallback:** Download `BingSiteAuth.xml` into `public/`.
- **Actions:** Confirm `/sitemap.xml` shows `Success` and review the **AI Performance** report (shows exact pages Copilot cites) alongside Crawl reports.

## 2b. Microsoft Clarity (Free Behavior & AI Bot Visit Tracking)
- **Portal:** https://clarity.microsoft.com
- **Actions:** Add the free Clarity tag (`clarity.ms/tag/<id>`) to monitor click heatmaps, session replays, and **which AI bots visit your site** (auto-detected by `geo-check project .`).

## 3. Yandex Webmaster
- **Portal:** https://webmaster.yandex.com
- **Verification:** Place `yandex_<id>.html` in `public/` or add DNS TXT record.
- **Actions:** Submit `/sitemap.xml` and check **Indexing -> Diagnostics** for warnings.

## 4. Brave Search (Independent Web & AI Search Index)
- **Portal:** https://search.brave.com/submit-url
- **Why it matters:** Brave runs its own independent web index (not a Bing/Google wrapper) and its Search API feeds Brave Answers and third-party AI search tools.
- **Actions:** Submit your canonical homepage URL (`https://example.com/`) and verify it is crawlable (no WAF 403 block or accidental `noindex`).

## 5. 7-Platform Local & Maps Listings (Exact-NAP Matrix)
Keep all 3 fields character-for-character identical across every platform:

| Platform | Portal | Key Fields / Role |
| --- | --- | --- |
| **Google Business Profile** | https://business.google.com | Google Maps, local pack, Gemini; exact NAP, categories, weekly posts & Q&A |
| **Apple Business Connect** | https://businessconnect.apple.com | Apple Maps, Siri, Spotlight; high-res photos & Showcase cards |
| **Bing Places** | https://www.bingplaces.com | Edge, Copilot, ChatGPT Search; one-click import from Google |
| **Yandex Business** | https://yandex.com/business | Yandex Maps & Search; photos, services, exact NAP |
| **OpenStreetMap (OSM)** | https://www.openstreetmap.org | Open geodata layer feeding third-party apps & AI agents |
| **Foursquare Places** | https://foursquare.com | Global location graph & enterprise APIs |
| **Waze Places** | https://www.waze.com | Navigation pin & entrance/parking accuracy |

- Run `npx -y github:DevBruceWayne/geo-check maps "Business Name" --city "City" --category "Category" --site-url https://example.com --out-dir ./geo-maps` to generate the full 90-day playbook, `local-business-schema.html` JSON-LD (`hasMap` + `PostalAddress` + `OpeningHours`), HTML report, and competitor analysis prompt for Claude/Codex/Grok.
- Verify site readiness with `npx -y github:DevBruceWayne/geo-check maps "Business Name" --audit https://example.com --city "City"`.

## 6. Browser-Agent Safety Rules
- The human signs in to Google, Bing, and Yandex directly and completes any 2FA or CAPTCHA challenge.
- Never paste passwords, recovery codes, or payment credentials into scripts or public repos.
- Verify every form field against the canonical NAP record before submitting.
