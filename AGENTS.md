# AGENTS.md — `geo-check` Agent Operating Guide

`geo-check` is a zero-dependency Node.js (>= 18) CLI, MCP server, GitHub Action, and 6-skill suite for **Google SEO** and **AI Search Visibility (GEO)** across ChatGPT Search, Perplexity, Claude Search, Bing/Edge Copilot, and Yandex.

## Fast Verification Commands
```bash
node --test                                          # Zero-dep unit tests
node ./bin/geo-check.js skills validate              # Mechanical skill integrity gate
node ./bin/geo-check.js project ./examples/nextjs-app-router --min-score 100
node ./bin/geo-check.js audit https://example.com --crawl 5 --min-score 85
node ./bin/geo-check.js compare https://example.com https://competitor.com --md
```

## Native MCP Server (`geo-check mcp`)
Start the stdio JSON-RPC 2.0 server with:
```bash
npx github:DevBruceWayne/geo-check mcp
```
Tools exposed:
1. `geo_audit_url` — Live 6-category SEO & AI visibility audit (soft-404, `X-Robots-Tag`, sitemap XML).
2. `geo_audit_project` — Local codebase / monorepo scanner (Next.js App Router, Astro, Vite SPA, Static HTML).
3. `geo_compare_urls` — Side-by-side competitor comparison and actionable gap diff.
4. `geo_generate_fixes` — Ready-to-use files for `static`, `next`, or `astro` (+ optional `local` pack).
5. `geo_ping_indexnow` — IndexNow submission helper (`dryRun: true` by default).
6. `geo_list_skills` — Lists the 6 specialist skills + `geo-visibility` router.
7. `geo_citation_prompts` — 8-prompt buyer-intent AI citation test pack.
8. `geo_batch_audit` — Multi-site ranked leaderboard with bounded concurrency.
9. `geo_blog_plan` — Codebase-first 12-article 4-cluster blog blueprint.
10. `geo_backlink_plan` — Orphan internal link detector, 25 free directories, linkable assets & PR templates.
11. `geo_official_rules` — 7 official primary specs, 18 traceable rules & ready Claude/Cursor/Codex rule files.

## Specialist Skills (`skills/`)
- **`fatih`** *(flagship)* — End-to-end SEO & AI ranking orchestrator.
- **`alparslan`** — Crawler access (`robots.txt`), WAF `403`, SSR/SSG, `X-Robots-Tag`, canonicals.
- **`bilge`** — `llms.txt`, `llms-full.txt`, `agent-card.json`, `@graph` `JSON-LD` + `sameAs`, citability.
- **`piri`** — Google Search Console, Bing Webmaster, Yandex Webmaster, Google/Bing/Yandex Maps (NAP).
- **`ulak`** — 32-char IndexNow keys, instant pings, `--min-score` CI deploy gates.
- **`gozcu`** — Multi-page `--crawl`, history diffs, competitor tracking, GA4 AI traffic, citation prompts, `geo-check cite`.
- **`kalem`** — Codebase-first 12-article blog blueprints, MDX starters with `@graph` JSON-LD, anti-AI-slop linting.
- **`kale`** — Internal orphan link analysis, 25 free white-hat directories, linkable assets, Show HN/PR templates.
- **`kanun`** — Official primary-source rules guard (7 official specs, 18 rules, `.claude/rules/` & `.cursor/rules/*.mdc`).
- **`geo-visibility`** — Umbrella router across all 9 specialists.

## Repository Rules
- Keep **zero external dependencies** in `package.json`.
- Keep every skill inside `skills/<name>/` completely self-contained (zero `../` relative links).
- Never commit private project names, secrets, or credentials.
- Never write non-JSON text to `stdout` in `src/mcp.js`.
