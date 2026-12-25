---
name: geo-visibility
description: Umbrella router for the geo-check 6-skill Turkish heritage AI Visibility Suite (fatih, alparslan, bilge, piri, ulak, gozcu). Audits, fixes, and guides end-to-end Google SEO and AI search visibility.
---

# SEO & AI Search Visibility Suite (`geo-check`)

This umbrella skill routes SEO and AI search visibility (GEO) work to the dedicated specialist skills installed alongside it:

| Skill | Role | Invoke When... |
| --- | --- | --- |
| **`fatih`** *(Flagship)* | Supreme SEO & AI Ranking Commander | Running full end-to-end ranking strategy, multi-skill orchestration, or high-intent page planning. |
| **`alparslan`** | Crawler Gatekeeper & Technical Breakthrough | Opening `robots.txt` for 10 bots, fixing WAF `403` blocks, converting SPAs to SSR/SSG, or fixing `noindex`/canonical traps. |
| **`bilge`** | AI Knowledge, Citability & `llms.txt` Architect | Authoring `llms.txt`, `llms-full.txt`, `/.well-known/agent-card.json`, `JSON-LD` + `sameAs`, FAQs, tables, and `alt` text. |
| **`piri`** | Maps, Local Search & Webmaster Cartography | Setting up Google Search Console, Bing Webmaster, Yandex Webmaster, and exact-NAP Google/Bing/Yandex Maps listings. |
| **`ulak`** | Instant Indexing & Live Signal Dispatch | Generating IndexNow keys, sending post-deploy pings, and adding `--min-score` CI/CD gates. |
| **`gozcu`** | Analytics, Citation Monitoring & Recon | Running recurring `--crawl` audits, tracking GA4 `AI Assistant` traffic, and weekly AI citation checks. |

## Quick Start
```bash
npx geo-check skills list
npx geo-check init --site-url https://your-domain.com --apply
npx geo-check audit https://your-domain.com --crawl 5 --min-score 85 --html ./geo-audit-report.html
```

See `references/search-console-bing-yandex.md` for step-by-step verification checklists.
