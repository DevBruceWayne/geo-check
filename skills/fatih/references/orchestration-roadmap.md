# Fatih — Orchestration Roadmap & Priority Matrix

## 6-Category 100-Point Priority Matrix
| Category | Max | First Fix Order | Owner Skill |
| --- | ---: | --- | --- |
| **AI Crawler Access** | `20` | Always #1 — blocked bots mean zero visibility | `alparslan` |
| **No-JS Readability** | `20` | Always #2 — empty SPA shells return zero copy | `alparslan` |
| **Technical Basics** | `20` | Title, description, canonical, sitemap, OG | `alparslan` / `piri` |
| **Structured Data** | `15` | Valid `JSON-LD` + verified `sameAs` links | `bilge` |
| **AI-Native Discovery** | `15` | `llms.txt`, `llms-full.txt`, `agent-card.json` | `bilge` |
| **Citability & Webmaster** | `10` | Question headings, tables, `alt >= 80%`, consoles | `bilge` / `piri` / `gozcu` |

## 4-Sprint Rollout Roadmap
1. **Sprint 1 — Audit & Baseline (`fatih` + `gozcu`)**
   - Run `npx -y github:DevBruceWayne/geo-check project . --html ./geo-audit-report.html`.
   - Record baseline scores across all 6 categories and save Markdown snapshot.
2. **Sprint 2 — Open the Gateways (`alparslan` + `ulak`)**
   - Fix `robots.txt` for all 10 crawlers, eliminate WAF `403` blocks, ensure SSR/SSG raw HTML.
   - Add `--min-score 85` CI/CD gate and provision IndexNow key.
3. **Sprint 3 — AI Authority & Mapping (`bilge` + `piri`)**
   - Ship `llms.txt`, `llms-full.txt`, `/.well-known/agent-card.json`, and `JSON-LD` with `sameAs`.
   - Verify Google Search Console, Bing Webmaster Tools, Yandex Webmaster, and Local Maps NAP sync.
4. **Sprint 4 — Ranking Content & Monitoring (`fatih` + `gozcu`)**
   - Publish high-intent pages (below) and review weekly AI citation prompts.

## High-Intent Page Blueprints
1. **Landing Page:** Clear value proposition in `<h1>`, factual feature bullets (`<ul>`), direct answer summary above the fold.
2. **Pricing Page:** Transparent HTML `<table>` comparing plans, currency/billing cycle, and concise FAQ below.
3. **Comparison Page (`Product vs Alternative`):** Side-by-side factual matrix table highlighting exact trade-offs.
4. **FAQ / Help Hub:** Question-phrased `<h2>`/`<h3>` headings ending with `?` + 1–2 sentence direct answer + matching `FAQPage` JSON-LD.
5. **Glossary / Guides:** Authoritative definitions with real dates, `Article` schema, and descriptive internal anchor links.
