# Open-Source SEO & GEO Agent Toolkit Comparison (Jan 2027)

An honest, architectural side-by-side comparison of the most notable open-source SEO, GEO (Generative Engine Optimization), and AI-search toolkits for coding agents (`Claude Code`, `Codex`, `Cursor`, `Gemini CLI`).

> Star counts reflect public GitHub snapshots taken on **2027-01-01** and change over time. Every repository below solves a slightly different slice of the problem — pick the one that fits your stack.

## Side-by-Side Matrix

| Toolkit | License | Runtime / Dependencies | Paid API Keys Required? | Native MCP Tools | Executable CLI & CI SARIF | E-E-A-T & WebMCP Audit | Live Playground & 100-Site Benchmark |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **[`DevBruceWayne/geo-check`](README.md)** (`v4.6.0`) | **MIT** | Node.js `>=18`, **0 runtime deps** | **No** (optional BYOK for `cite`) | **20** (stdio JSON-RPC 2.0) | Yes (`npx`, `--min-score`, `--sarif`, GitHub Action) | **Yes** (`geo-check eeat`, `geo_eeat_audit`) | **Yes** (GitHub Pages + 100-site `BENCHMARKS.md`) |
| `coreyhaines31/marketingskills` (~70.3K★) | Open skill pack | Markdown playbooks (`npx skills add`) | No | No (skills only) | No executable CLI / SARIF | No | No |
| `AgriciDaniel/claude-seo` (~37.4K★) | Open-source | Repo clone + `install.sh` + optional extensions | Optional (live data extensions) | Optional / extension-based | Claude Code slash commands (not standalone `npx` CI binary) | **Yes** (deep E-E-A-T + WebMCP + Lighthouse agentic browsing) | No |
| `Ryze-AI-Adgent/open-seo-mcp-claude-skills` (~13.2K★) | Open-source | Skill pack + remote/external MCP connectors | Yes (DataForSEO / Ads connectors) | Connector-based | Skill-driven | Partial | No |
| `everyinfra/seo-skills` (~2.7K★) | Open-source | Skills + stdlib scripts | Optional | No standalone 20-tool server | Scripts | Partial (international / CWV focus) | No |
| `Auriti-Labs/geo-optimizer-skill` (~1.6K★) | Open-source | Python package + CLI | Optional | Yes | Yes (Python CLI + CI) | GEO focus (crawler / citations) | Companion web app |
| `elmohq/elmo` (~985★) | Open-source | Platform app | Model/API keys for tracking | No | Web platform | Brand mention tracking | No |
| `Shipper-dot-now/conqueror-seo` (~96★) | **FSL-1.1-ALv2** (source-available, non-competing restriction) | TypeScript + TanStack/Vite + DB (Docker/Workers) | **Yes** (`DATAFORSEO_API_KEY` required to start) | 29 (hosted/API backed) | CLI + hosted Autopilot | Hosted/API-driven | Illustrative demo GIF |

> Looking for **conversion, CRO, anti-slop copy, analytics, email, pricing, and A/B experiments** instead of just discovery? Pair `geo-check` with its zero-dependency sibling [`DevBruceWayne/growth-check`](https://github.com/DevBruceWayne/growth-check) (`MIT`, 12 MCP tools, 12 skills).

## Why `geo-check` Is Built This Way

1. **True MIT + zero runtime dependencies:** Fork it, embed it in commercial workflows, or run it in locked-down CI without `node_modules` bloat or non-compete license clauses.
2. **Keyless `$0` default:** Works immediately with `npx -y github:DevBruceWayne/geo-check` and zero credit cards or mandatory third-party SEO API keys.
3. **Executable + reproducible:** Every feature is backed by `node --test` unit/contract/E2E tests (including `examples/bad-seo-demo`, which jumps cleanly from `0/100` to `40/100` by generating the 5 discovery files — zero fabricated traffic charts).
4. **Grounded in 7 official primary specs:** Audit citations map straight to Google Search Central, Bing Webmaster Guidelines, Schema.org, Cloudflare AI Crawl Control, `llmstxt.org`, IndexNow, and A2A Agent Card docs.

## When to Pick Another Tool Instead

- Pick **`AgriciDaniel/claude-seo`** if you live exclusively inside Claude Code and want 30 deep SEO sub-skills with parallel specialist agents and Lighthouse/PDF workflows.
- Pick **`coreyhaines31/marketingskills`** if you want the largest community library of pure Markdown marketing playbooks spanning copywriting, CRO, paid ads, and strategy (with no CLI runtime needed).
- Pick **`elmohq/elmo`** if your main goal is running a dedicated dashboard to monitor recurring brand mentions across ChatGPT, Perplexity, Gemini, and Grok.
- Pick **`Auriti-Labs/geo-optimizer-skill`** if your team standardizes on Python tooling and wants a Python-native GEO CI check.
- Pick **`Shipper-dot-now/conqueror-seo`** if you already pay for DataForSEO and want a self-hosted web workbench backed by live third-party keyword/SERP APIs (and FSL-1.1-ALv2 fits your licensing policy).

## Reproduce `geo-check` Locally

```bash
# Run doctor & inspect all 20 MCP tools
npx -y github:DevBruceWayne/geo-check doctor

# Audit E-E-A-T, WebMCP & agentic readiness
npx -y github:DevBruceWayne/geo-check eeat https://example.com

# Try the deliberately broken fixture (in a temp copy)
cp -r examples/bad-seo-demo /tmp/bad-seo-demo-try
npx -y github:DevBruceWayne/geo-check project /tmp/bad-seo-demo-try
npx -y github:DevBruceWayne/geo-check project /tmp/bad-seo-demo-try --apply --site-url https://example.com
```
