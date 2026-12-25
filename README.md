# geo-check

[![CI](https://github.com/DevBruceWayne/geo-check/actions/workflows/ci.yml/badge.svg)](https://github.com/DevBruceWayne/geo-check/actions/workflows/ci.yml)

Zero-dependency CLI that audits any website for **Google SEO** and **GEO / AI Search Visibility** (ChatGPT Search, Perplexity, Claude) for free in one command — and can auto-generate the missing `robots.txt`, `sitemap.xml`, `llms.txt`, and `JSON-LD` files.

## Run Immediately (No Install Required)
```bash
npx github:DevBruceWayne/geo-check https://devbrucewayne.github.io
```

Auto-generate ready-to-paste fix files (`robots.txt`, `sitemap.xml`, `llms.txt`, `json-ld.html`) or local business + Maps checklists (`Google Maps`, `Bing Places`, `Yandex Maps`):
```bash
npx github:DevBruceWayne/geo-check https://siten.com --fix --out-dir ./geo-fixes
npx github:DevBruceWayne/geo-check https://siten.com --local --out-dir ./geo-local
```

Markdown or JSON output for AI agents (`Claude Code`, `Cursor`, `Codex`) and client reports:
```bash
npx github:DevBruceWayne/geo-check https://siten.com --md
npx github:DevBruceWayne/geo-check https://siten.com --json
```

## What It Checks (0-100 Score)
1. **AI Crawler Access (`robots.txt` + WAF):** Checks `OAI-SearchBot`, `GPTBot`, `PerplexityBot`, `Claude-SearchBot`, `ClaudeBot`, `Googlebot` and tests live `OAI-SearchBot` + `PerplexityBot` fetches for `HTTP 200` vs `403`.
2. **No-JS Readability (SSR vs Empty SPA):** Verifies your title, `<h1>`, and core copy exist in raw HTML (since most AI crawlers do not execute client-side JavaScript).
3. **Structured Data (`JSON-LD`):** Parses Schema.org blocks (`@type`) and checks for `sameAs` brand links.
4. **Technical & AI-Native Basics:** `<title>`, `<meta name="description">`, `noindex` traps, `<link rel="canonical">`, `/sitemap.xml`, and `/llms.txt`.

## License
[MIT](LICENSE)
