---
name: gozcu
description: Analytics, Citation Monitoring & Recon — runs Omni-Presence Visibility Matrices across Search, Maps, Knowledge Graph & AI engines, tracks audit diffs, GA4 AI traffic, and weekly prompt checks.
---

# Gozcu — Analytics, Citation Monitoring & Recon

## When to Use
- Setting up ongoing measurement for AI referral traffic and brand citations after deployment.
- Running weekly or per-release SEO & GEO score regression audits across multiple internal pages.
- Identifying which third-party lists, reviews, or communities AI assistants cite instead of your site.

## When NOT to Use
- Initial technical fixes (`alparslan`), authoring schema or `llms.txt` (`bilge`), or initial console setup (`piri`).

## Workflow

1. **Run Omni-Presence Matrix & Multi-Page Audit Snapshot**
   ```bash
   npx -y github:DevBruceWayne/geo-check presence https://example.com --name "YourBrand" --city "Istanbul" --html ./geo-presence.html
   npx -y github:DevBruceWayne/geo-check audit https://example.com --crawl 5 --html ./geo-audit-report.html --md --diff --save-history
   ```
   Surface exact cross-platform contrasts (e.g. open to Googlebot but blocked for `OAI-SearchBot`, missing on OpenStreetMap or Wikidata) and compare 6 category scores against the prior snapshot.

2. **Configure $0 First-Party AI Tracking & Benchmark Competitors**
   Apply the GA4 `AI Assistant` channel regex, **Google Search Console AI Overviews & AI Mode** impression check, **Bing AI Performance** citation report, **Microsoft Clarity AI Bot Traffic** setup, and signup attribution prompt from `references/analytics-and-prompts.md`. Use `npx -y github:DevBruceWayne/geo-check compare https://example.com https://competitor.com --md` to track gap closures over time.

3. **Run Weekly Buyer-Intent Citation Prompt Pack**
   Generate tailored test prompts with:
   ```bash
   npx -y github:DevBruceWayne/geo-check prompts "YourBrand" --site-url https://example.com --lang en
   ```
   Execute them in ChatGPT Search, Perplexity, Claude, and Google AI Overviews; log whether your brand is cited, linked, or skipped, and feed missing citation sources back to `fatih` and `bilge`. MCP users can invoke `geo_presence_matrix`, `geo_citation_prompts`, and `geo_compare_urls` directly via `npx -y github:DevBruceWayne/geo-check mcp`.

## References
- `references/analytics-and-prompts.md` — GA4 `AI Assistant` regex, Bing AI Performance metrics, form attribution field, weekly 5-prompt tracking sheet, and release regression checklist.

## Done Criteria
- Baseline `--md` / `--html` audit snapshot is saved for release comparison.
- GA4 filter/channel and signup attribution option for AI search are documented and active.
- Weekly 5-prompt citation log identifies at least 1 concrete visibility action for the next sprint.
