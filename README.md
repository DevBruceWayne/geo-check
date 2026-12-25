# geo-check

[![CI](https://github.com/DevBruceWayne/geo-check/actions/workflows/ci.yml/badge.svg)](https://github.com/DevBruceWayne/geo-check/actions/workflows/ci.yml)

Zero-dependency CLI that audits any website for **Google SEO** and **GEO / AI Search Visibility** (ChatGPT Search, Perplexity, Claude) in one command — detects your stack (`Next.js`, `WordPress`, `Shopify`, `Cloudflare`, `SPA`), scores readiness (`0-100`), and auto-generates the missing `robots.txt`, `sitemap.xml`, `llms.txt`, `JSON-LD`, and Maps checklists.

![geo-check Preview](docs/geo-check-preview.png)

## Run Immediately (No Install Required)
```bash
# Audit one or multiple live URLs (English default, or --lang tr for Turkish)
npx github:DevBruceWayne/geo-check https://devbrucewayne.github.io
npx github:DevBruceWayne/geo-check https://mysite.com https://mysite.com/pricing --lang tr
```

## Install in Any Project & Generate a Developer HTML Audit Report
```bash
npm i -D github:DevBruceWayne/geo-check

# Audit your local codebase (Next.js, Vite SPA, Astro, Static) before deploying
npx geo-check --project . --html ./geo-audit-report.html

# Auto-create missing robots.txt, sitemap.xml & llms.txt + add "npm run geo:audit" + generate GEO-PLAYBOOK.md
npx geo-check --project . --apply --site-url https://mysite.com --init-script --playbook
```

## Full Visibility Playbook (`--playbook`)
Generates `GEO-PLAYBOOK.md` inside your project with step-by-step instructions (and a ready-to-paste prompt for **Claude Code, Codex, or browser agents**) covering:
1. Codebase SSR, `robots.txt`, `sitemap.xml`, `llms.txt` & `JSON-LD`
2. Google Search Console, Bing Webmaster Tools, Yandex Webmaster & IndexNow verification
3. Google Business Profile, Bing Places & Yandex Business Maps sync
4. Post-deploy `--crawl` & `--min-score` CI gating

## Crawl Internal Subpages Automatically (`--crawl`)
```bash
npx github:DevBruceWayne/geo-check https://mysite.com --crawl 5
```

## Auto-Generate Fixes & Local Maps Pack
```bash
# Generate robots.txt, sitemap.xml, llms.txt, and Organization JSON-LD
npx github:DevBruceWayne/geo-check https://mysite.com --fix --out-dir ./geo-fixes

# Generate LocalBusiness JSON-LD + Google Maps / Bing Places / Yandex Maps checklist
npx github:DevBruceWayne/geo-check https://mysite.com --local --out-dir ./geo-local
```

## CI/CD Gate & Agent Output (`--min-score`, `--md`, `--json`)
```bash
# Fail CI if SEO/GEO score drops below 85
npx github:DevBruceWayne/geo-check https://mysite.com --min-score 85

# Markdown or JSON output for AI agents (Claude Code, Cursor, Codex)
npx github:DevBruceWayne/geo-check https://mysite.com --md
npx github:DevBruceWayne/geo-check https://mysite.com --json
```

## What It Checks (0-100 Score)
1. **AI Crawler Access (`robots.txt` + WAF):** Checks `OAI-SearchBot`, `GPTBot`, `PerplexityBot`, `Claude-SearchBot`, `ClaudeBot`, `Googlebot` and tests live `OAI-SearchBot` + `PerplexityBot` fetches for `HTTP 200` vs `403`.
2. **No-JS Readability & Stack Detection:** Detects `Next.js`, `WordPress`, `Shopify`, `Cloudflare`, or empty `Client-Side SPA` shells and gives platform-specific fixes.
3. **Structured Data (`JSON-LD`):** Parses Schema.org blocks (`@type`) and checks for `sameAs` brand links.
4. **Technical & AI-Native Basics:** `<title>`, `<meta name="description">`, `noindex` traps, `<link rel="canonical">`, `/sitemap.xml`, and `/llms.txt`.

## License
[MIT](LICENSE)
