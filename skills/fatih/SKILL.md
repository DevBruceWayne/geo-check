---
name: fatih
description: Flagship Supreme SEO & AI Ranking Commander — orchestrates end-to-end Google SEO and AI search visibility (ChatGPT, Perplexity, Claude, Bing, Yandex) from codebase audit to ranking execution using geo-check.
---

# Fatih — Supreme SEO & AI Ranking Commander

> Flagship skill of `geo-check`. Named after the strategist who opened a new era through disciplined preparation and decisive execution. Use `fatih` when you want complete ownership of taking a site from invisible to top-ranked across Google and AI answer engines.

## Command Workflow

1. **Baseline Recon (Codebase + Live URL)**
   ```bash
   npx geo-check project . --html ./geo-audit-report.html
   npx geo-check audit https://your-domain.com --crawl 5 --html ./geo-live-report.html
   ```
   Review the 6-category score (`crawlers`, `readability`, `schema`, `technical`, `aiNative`, `citability`) and rank every gap by **score impact × conversion value**.

2. **Delegate Execution to the Specialist Suite**
   - **`alparslan`** — Open all crawler gates (`robots.txt`, WAF `403` blocks, SSR/SSG raw HTML, canonical & `noindex` cleanup).
   - **`bilge`** — Author machine-quotable knowledge (`llms.txt`, `llms-full.txt`, `/.well-known/agent-card.json`, `JSON-LD` + `sameAs`, FAQ/comparison tables, `alt` text).
   - **`piri`** — Register and verify **Google Search Console**, **Bing Webmaster Tools**, **Yandex Webmaster**, and exact-NAP **Google Business Profile**, **Bing Places**, and **Yandex Business**.
   - **`ulak`** — Configure **IndexNow** 32-char keys, trigger post-deploy pings, and enforce `--min-score` CI/CD deploy gates.
   - **`gozcu`** — Monitor live multi-page audits, GA4 `AI Assistant` referrals, Bing AI citations, and weekly buyer-intent prompt tests.

3. **Build High-Intent Ranking Pages**
   Prioritize pages that both Google and AI engines cite directly:
   - Clear **problem -> direct answer** landing pages and pricing tables in raw HTML.
   - Side-by-side comparison pages (`Your Product vs Alternative`) with factual numbers and structured `<table>` markup.
   - Question-led FAQ sections (`<h2>` / `<h3>` ending in `?`) backed by matching `FAQPage` or `Article` JSON-LD.

4. **Final Verification Gate**
   ```bash
   npx geo-check audit https://your-domain.com --crawl 5 --min-score 90 --html ./geo-audit-report.html
   ```
   Do not declare victory until `crawlers`, `readability`, `schema`, `technical`, `aiNative`, and `citability` have zero `HIGH` findings.
