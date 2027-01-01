# AGENTS.md — `geo-check` Agent Operating Guide

`geo-check` is a zero-dependency Node.js (>= 18) CLI, MCP server, GitHub Action, and suite of 9 specialist skills plus a router for **Google SEO** and **AI Search Visibility (GEO)** across ChatGPT Search, Perplexity, Claude Search, Bing/Edge Copilot, and Yandex.

## Fast Verification Commands
```bash
node --test                                          # Zero-dep unit tests
node ./bin/geo-check.js skills validate              # Mechanical skill integrity gate
node ./bin/geo-check.js project ./examples/nextjs-app-router --min-score 100
node ./bin/geo-check.js audit https://example.com --crawl 5 --min-score 85
node ./bin/geo-check.js compare https://example.com https://competitor.com --md
```

## Native MCP Server (`geo-check mcp`)
Run the stdio JSON-RPC 2.0 server from GitHub.
```bash
npx github:DevBruceWayne/geo-check mcp
```

The [CLI registry](src/cli/registry.js) drives command discovery and skill validation.
The [MCP registry](src/mcp/registry.js) registers the tools documented in the
[README tool list](README.md#native-mcp-server-20-tools). Inspect the runtime catalog locally.

```bash
printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | node ./bin/geo-check.js mcp
```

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
