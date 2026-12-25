---
name: geo-visibility
description: Audit, fix, and guide end-to-end Google SEO and AI search visibility (ChatGPT, Perplexity, Claude, Bing, Yandex, IndexNow, and Local Maps) using the zero-dependency geo-check CLI.
---

# SEO & AI Search Visibility (`geo-check`)

Use this skill whenever a user wants their website, SaaS, docs, or local business to rank cleanly in Google, Bing, Yandex, and AI answer engines (ChatGPT Search, Perplexity, Claude).

## Workflow

1. **Audit the Local Codebase First**
   Run before changing anything:
   ```bash
   npx geo-check project . --html ./geo-audit-report.html
   ```
   Review the 6-category score (`crawlers`, `readability`, `schema`, `technical`, `aiNative`, `citability`) and every `HIGH` / `MEDIUM` finding.

2. **Apply Safe Auto-Fixes (Never Overwrite Existing Route Handlers)**
   ```bash
   npx geo-check project . --apply --site-url https://your-domain.com --playbook
   ```
   - On Next.js App Router projects, prefer existing `app/robots.txt/route.ts`, `app/sitemap.ts`, `app/llms.txt/route.ts`, `app/llms-full.txt/route.ts`, and `app/.well-known/agent-card.json/route.ts` instead of duplicating static files inside `public/`.
   - Ensure landing and pricing copy is server-rendered (SSR/SSG) rather than hidden behind an empty `<div id="root"></div>`.
   - Ensure valid `JSON-LD` (`Organization`, `SoftwareApplication`, or `LocalBusiness`) includes verified `sameAs` links.

3. **Walk the User Through Free Search Engine Verification**
   Read `references/search-console-bing-yandex.md` and guide the user through:
   - Google Search Console (`sitemap.xml` + URL inspection)
   - Bing Webmaster Tools (feeds Edge Copilot & ChatGPT Search) + IndexNow key ping
   - Yandex Webmaster (`yandex_*.html` + `sitemap.xml`)
   - Google Business Profile, Bing Places, and Yandex Business (identical Name, Address, Phone)

4. **Verify Live After Deploy & Ping IndexNow**
   ```bash
   npx geo-check audit https://your-domain.com --crawl 5 --min-score 85 --html ./geo-audit-report.html
   npx geo-check indexnow --host your-domain.com --key <KEY> --url https://your-domain.com/
   ```
