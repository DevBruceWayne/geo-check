---
name: fatih
description: Flagship Supreme SEO & AI Ranking Commander — orchestrates end-to-end Google SEO and AI search visibility (ChatGPT, Perplexity, Claude, Bing, Yandex) from codebase audit to ranking execution using geo-check.
---

# Fatih — Supreme SEO & AI Ranking Commander

> Flagship skill of `geo-check`. Master orchestrator for taking any website from invisible to top-ranked across Google and AI answer engines.

## When to Use
- Launching a new website, SaaS, documentation hub, or local business online.
- Taking a low-scoring site (`< 80/100`) up to full SEO & AI search readiness (`90–100/100`).
- Prioritizing technical, schema, webmaster, and content work across multiple specialist skills.

## When NOT to Use
- Single narrow fixes already handled directly by one specialist (`robots.txt`/SSR only -> `alparslan`, JSON-LD/`llms.txt` only -> `bilge`, Maps/GSC only -> `piri`, IndexNow/CI only -> `ulak`, weekly tracking only -> `gozcu`).

## Workflow

1. **Establish Baseline (Codebase + Live URL + Competitor Gap)**
   ```bash
   npx -y github:DevBruceWayne/geo-check project . --html ./geo-audit-report.html
   npx -y github:DevBruceWayne/geo-check audit https://example.com --crawl 5 --html ./geo-live-report.html
   npx -y github:DevBruceWayne/geo-check compare https://example.com https://competitor.com --html ./geo-compare.html
   ```
   Review all 6 categories (`crawlers`, `readability`, `schema`, `technical`, `aiNative`, `citability`) and rank findings by score impact and revenue intent. If running inside an MCP-enabled editor, call `geo_audit_url`, `geo_audit_project`, and `geo_compare_urls` directly via `npx -y github:DevBruceWayne/geo-check mcp`.

2. **Execute the Specialist Suite in Order**
   - **`alparslan`:** Open `robots.txt` for 10 bots, clear WAF `403` blocks, convert SPA shells to SSR/SSG HTML, remove accidental `noindex`.
   - **`bilge`:** Author `llms.txt`, `llms-full.txt`, `/.well-known/agent-card.json`, valid `JSON-LD` (`@graph`) + `sameAs`, question headings, tables, and image `alt` text (`>= 80%`). Use `npx -y github:DevBruceWayne/geo-check fix https://example.com --framework next` for Next.js App Router templates.
   - **`piri`:** Complete Google Search Console, Bing Webmaster Tools, Yandex Webmaster, and exact-NAP Google/Bing/Yandex Maps registration.
   - **`ulak`:** Provision a 32-char IndexNow key, send post-deploy pings, and add `--min-score` CI/CD gating.
   - **`gozcu`:** Track multi-page `--crawl` scores, GA4 `AI Assistant` referrals, Bing AI citations, and weekly buyer-intent prompt tests (`geo-check cite`).
   - **`kalem`:** Read the codebase (`geo-check blog .`), ship the 12-article 4-cluster content architecture with `@graph` JSON-LD MDX drafts, and pass `geo-check blog --lint`.
   - **`kale`:** Eliminate orphan internal links, run the 25-channel white-hat directory checklist (`geo-check backlinks .`), and ship linkable assets (`geo-check badge`).
   - **`kanun`:** Ground all team rules in the 7 official primary specs (`geo-check rules export . --target all`) so coding agents never invent outdated 2018 SEO advice.

3. **Ship High-Intent Ranking Pages**
   Follow `references/orchestration-roadmap.md` to build direct-answer landing pages, pricing tables, comparison pages (`Product vs Alternative`), and structured FAQ sections.

4. **Verify Final Gate**
   ```bash
   npx -y github:DevBruceWayne/geo-check audit https://example.com --crawl 5 --min-score 90 --html ./geo-audit-report.html
   ```

## References
- `references/orchestration-roadmap.md` — 6-category priority matrix, 4-sprint rollout roadmap, and high-intent page blueprints.

## Done Criteria
- Live `geo-check audit` scores `>= 90/100` with zero `HIGH` findings across crawled pages.
- Every specialist handoff (`alparslan`, `bilge`, `piri`, `ulak`, `gozcu`) is either completed or explicitly queued with verified next actions.
- Updated `geo-audit-report.html` is generated cleanly with zero leaked private credentials.
