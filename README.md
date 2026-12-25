# geo-check

[![CI](https://github.com/DevBruceWayne/geo-check/actions/workflows/ci.yml/badge.svg)](https://github.com/DevBruceWayne/geo-check/actions/workflows/ci.yml)

Zero-dependency CLI that audits any website for **Google SEO** and **GEO / AI Search Visibility** (ChatGPT Search, Perplexity, Claude) for free in one command.

## Run Immediately (No Install Required)
```bash
npx github:DevBruceWayne/geo-check https://devbrucewayne.github.io
```

JSON output for AI agents (`Claude Code`, `Cursor`, `Codex`):
```bash
npx github:DevBruceWayne/geo-check https://siten.com --json
```

## What It Checks (0-100 Score)
1. **AI Crawler Access (`robots.txt` + WAF):** Checks `OAI-SearchBot`, `GPTBot`, `PerplexityBot`, `Claude-SearchBot`, `ClaudeBot`, `Googlebot` and tests a live `OAI-SearchBot` fetch for `HTTP 200` vs `403`.
2. **No-JS Readability (SSR vs Empty SPA):** Verifies your title, `<h1>`, and core copy exist in raw HTML (since most AI crawlers do not execute client-side JavaScript).
3. **Structured Data (`JSON-LD`):** Parses Schema.org blocks (`@type`) and checks for `sameAs` brand links.
4. **Technical Basics:** `<title>`, `<meta name="description">`, `noindex` traps, `<link rel="canonical">`, and `/sitemap.xml`.

## License
[MIT](LICENSE)
