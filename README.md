# geo-check

[![CI](https://github.com/DevBruceWayne/geo-check/actions/workflows/ci.yml/badge.svg)](https://github.com/DevBruceWayne/geo-check/actions/workflows/ci.yml)
[![GitHub Stars](https://img.shields.io/github/stars/DevBruceWayne/geo-check?style=flat&color=161514)](https://github.com/DevBruceWayne/geo-check/stargazers)
[![GitHub Marketplace](https://img.shields.io/badge/Marketplace-Action-161514?logo=github)](https://github.com/marketplace/actions/geo-check-seo-ai-visibility-audit)
![Version](https://img.shields.io/badge/version-4.6.0-161514)
![Dependencies](https://img.shields.io/badge/dependencies-0-0F766E)
![MCP Tools](https://img.shields.io/badge/MCP_tools-20-1D4ED8)
![Skills](https://img.shields.io/badge/agent_skills-9_+_router-4338CA)
![License](https://img.shields.io/badge/license-MIT-57534E)

Zero-dependency **Full-Stack SEO, GEO, E-E-A-T & WebMCP, pSEO, Tiered Internal Links, Omni-Presence Matrix, 7-Platform Maps, Vitals, Keywords, Crawler, Schema, Blog & Backlink Operating System** — CLI, **20-tool stdio MCP server**, **Local Studio v3 (12 tabs)**, **live GitHub Pages Playground**, **GitHub Action**, **BYOK AI citation checker**, and **9 specialist agent skills** in one package. No monthly SaaS bills, no heavy frameworks, no dependencies.

> **Sibling Toolkit:** Pair `geo-check` (*Discovery: SEO, GEO, AI crawlers, Maps*) with **[`DevBruceWayne/growth-check`](https://github.com/DevBruceWayne/growth-check)** (*Conversion & Growth: Codebase X-Ray, CRO, anti-slop copy, analytics, launch packs, email & A/B experiments*).

**[Open Live Playground &rarr;](https://devbrucewayne.github.io/geo-check/)** · **[2027 E-E-A-T & WebMCP Benchmark &rarr;](https://devbrucewayne.github.io/geo-check/eeat-webmcp-2027.html)** · **[OSS Comparison Matrix &rarr;](COMPARISON.md)** · **[Live Audit API &rarr;](https://geo-check-live-audit.fatihmcicek5.workers.dev/api/health)** · **[2026 Live Benchmark (100 Sites) &rarr;](BENCHMARKS.md)** · **[HTML Leaderboard &rarr;](https://devbrucewayne.github.io/geo-check/benchmarks.html)** · **[Glama MCP &rarr;](https://glama.ai/mcp/servers/DevBruceWayne/geo-check)**

![geo-check animated terminal demo](docs/demo-terminal.svg)

## Quick Start
```bash
# Install all 9 specialist skills + router directly via skills CLI (keyless, zero deps)
npx skills add DevBruceWayne/geo-check

# Run latest directly from GitHub (always up to date, zero setup)
npx -y github:DevBruceWayne/geo-check doctor

# Export official primary-source rules into .claude/rules/, .cursor/rules/ & AGENTS guide
npx github:DevBruceWayne/geo-check rules export . --target all

# One-command onboarding: skills, GEO-PLAYBOOK.md, HTML report, and missing discovery files
npx github:DevBruceWayne/geo-check init --site-url https://example.com --apply

# Launch the zero-dependency local web studio at http://127.0.0.1:4321
npx github:DevBruceWayne/geo-check serve

# Read your repo -> 12-article blog architecture + MDX drafts with @graph JSON-LD + lint
npx github:DevBruceWayne/geo-check blog . --site-url https://example.com --write-drafts ./content/blog
npx github:DevBruceWayne/geo-check blog ./content/blog --lint

# Map internal orphan links + 25 free white-hat directories + Show HN / Awesome-List PR pack
npx github:DevBruceWayne/geo-check backlinks . --site-url https://example.com --out-dir ./geo-backlinks
```

## Subcommands
| Command | Purpose |
| --- | --- |
| `geo-check init [dir]` | Installs all 9 specialist skills + `geo-visibility` router, adds `geo:audit`, writes `GEO-PLAYBOOK.md` & `geo-audit-report.html`, and applies missing files with `--apply`. |
| `geo-check audit [url...]` | Live 6-category audit across 10 bots, `@graph` JSON-LD, `X-Robots-Tag`, soft-404 guard, `Accept: text/markdown` probe, `ttfbMs`, `<sitemapindex>` child crawl, and `--sarif`. |
| `geo-check compare <url1> <url2>` | Side-by-side competitor comparison with score delta, gaps, and cream editorial HTML report (`--html`). |
| `geo-check batch [url...]` | Multi-site ranked leaderboard with bounded concurrency (`--concurrency`), `--file`, `--min-score`, `--md`, `--json`, and HTML report. |
| `geo-check badge <url\|dir>` | Generates an SVG score badge (`--out ./geo-badge.svg`) and Markdown embed snippet. Use `geo-check badge --project ./examples/nextjs-app-router` for a local directory. |
| `geo-check crawl <url>` | Full-site BFS crawler (Screaming Frog alternative): broken links, redirect chains, duplicate titles/descriptions, noindex & canonical traps. |
| `geo-check schema <url\|file>` | Validates JSON-LD Schema.org entities (including `@graph`) against Google Rich Results required & recommended fields. |
| `geo-check maps <business>` | 7-platform, 90-day Local & Maps SEO playbook (Google, Apple, Bing, Yandex, OSM, Foursquare, Waze), `LocalBusiness` JSON-LD, competitor prompt & `--audit` scorer. |
| `geo-check presence [url]` | Cross-platform Omni-Presence Visibility Matrix across Search (5), Maps (6), Knowledge Graph (Wikidata + JSON-LD), and AI Engines (ChatGPT, Perplexity, Claude, Gemini) with honest evidence tags & contrast diagnostics. |
| `geo-check pseo --file <csv\|json>` | Duplicate-safe Programmatic SEO generator (`city-service`, `comparison`, `directory`) with `@graph` JSON-LD, Jaccard similarity guard, thin-page warnings, `sitemap-pseo.xml`, and hub index. |
| `geo-check doctor` | Self-check verifying Node runtime, zero runtime dependencies, skill suite integrity, 19 MCP tools, official specs, and optional BYOK keys. |
| `geo-check links <url\|dir>` | 3-tier internal link architecture (`Tier 1` money, `Tier 2` backlink hubs, `Tier 3` long-tail) with TF-IDF cosine similarity, GSC CSV overlay, leakage alerts & HTML diagram. |
| `geo-check vitals <url\|file>` | Zero-dep page speed & HTML budget audit: TTFB, compression, render-blocking `<head>` scripts, CLS image dimensions, DOM count, caching, and security headers. |
| `geo-check keywords <url\|file>` | Weighted EN/TR keyword extraction, 2-3 word phrases, Title-H1-Body alignment score, and 6 AI-citable question headings. |
| `geo-check eeat <url\|file>` | Google E-E-A-T trust signals (provenance, freshness, policy links, citations), WebMCP APIs, `/.well-known/mcp.json` & `agent-card.json` discovery, and agentic browsing readiness (100 pts). |
| `geo-check blog [dir]` | Codebase-first 12-article 4-cluster blog blueprint, MDX drafts (`--write-drafts`), linter (`--lint`), cannibalization/freshness (`--cannibalize`), and autolink (`--autolink [--apply]`). |
| `geo-check backlinks [dir]` | Internal link orphan detector, 26 free directories (incl. Brave Search), broken outbound link hunter (`--broken`), and live `dofollow/nofollow` verifier (`--verify`). |
| `geo-check fix <url>` | Generates ready files for `--framework static\|next\|astro\|nuxt\|sveltekit\|wordpress` and `--policy open\|search-only` (plus `--local` Maps pack). |
| `geo-check prompts <brand>` | 8-prompt buyer-intent AI citation test pack for ChatGPT Search, Perplexity, Claude Search, and Google AI Overviews (`--lang en\|tr`). |
| `geo-check cite <brand>` | BYOK live AI citation checker (`PERPLEXITY_API_KEY` or `OPENAI_API_KEY`, graceful `--dry-run` fallback). |
| `geo-check serve [dir]` | Zero-dependency Local Studio v3 dashboard (**12 tabs**, incl. Vitals, Keywords & Tiered Links) at `http://127.0.0.1:4321`. |
| `geo-check project [dir]` | Local codebase / monorepo scanner (Next.js App Router `route.ts`, Astro, Nuxt, Vite SPA, Static HTML) with `--sarif` & `--apply`. |
| `geo-check indexnow` | Pings `https://api.indexnow.org/indexnow` (`--dry-run` supported) for instant Bing, Edge Copilot, and Yandex indexing. |
| `geo-check rules [list\|export]` | Lists the **7 official primary specs & 18 traceable rules** (`Google`, `Bing`, `Schema.org`, `Cloudflare`, `llmstxt.org`, `IndexNow`, `A2A`) or exports rule files to `.claude/rules/`, `.cursor/rules/*.mdc`, and `SEO-GEO-OFFICIAL-RULES.md`. |
| `geo-check skills [list\|install\|validate]` | Lists, selectively installs, or mechanically validates all 10 bundled skills. |
| `geo-check mcp` | Starts the zero-dependency native stdio [MCP server](#native-mcp-server-20-tools). |

## Native MCP Server (20 Tools)
```json
{
  "mcpServers": {
    "geo-check": {
      "command": "npx",
      "args": ["-y", "github:DevBruceWayne/geo-check", "mcp"]
    }
  }
}
```
Tools: `geo_audit_url`, `geo_audit_project`, `geo_compare_urls`, `geo_batch_audit`, `geo_generate_fixes` (`static|next|astro|nuxt|sveltekit|wordpress`, `open|search-only`), `geo_ping_indexnow` (`dryRun: true` by default), `geo_list_skills`, `geo_citation_prompts`, `geo_blog_plan`, `geo_backlink_plan`, `geo_official_rules`, `geo_crawl_site`, `geo_validate_schema`, `geo_maps_plan`, `geo_presence_matrix`, `geo_pseo_plan`, `geo_page_vitals`, `geo_keyword_gaps`, `geo_tiered_links`, **`geo_eeat_audit`**.

**MCP Registries & Manifests:** ships ready-to-publish [`server.json`](server.json) (Official MCP Registry `io.github.DevBruceWayne/geo-check`), [`glama.json`](glama.json) (Glama), [`smithery.yaml`](smithery.yaml) (Smithery), plus Claude Code, Cursor, and Gemini CLI plugin manifests.

### Glama MCP Server Listing
[![geo-check MCP Server](https://glama.ai/mcp/servers/DevBruceWayne/geo-check/badges/card.svg)](https://glama.ai/mcp/servers/DevBruceWayne/geo-check)

Browse the tools, check live quality/maintenance grades, or test `geo-check` online via [MCP Inspector on Glama](https://glama.ai/mcp/servers/DevBruceWayne/geo-check).

## 7 Official Primary Sources (Zero 2018 Folklore)
Every audit finding (`citedFixes`) and exported agent rule traces directly to:
1. [Google Search Central](https://developers.google.com/search/docs)
2. [Bing Webmaster Guidelines](https://www.bing.com/webmasters/help/webmasters-guidelines-30fba23a)
3. [Schema.org](https://schema.org)
4. [Cloudflare AI Crawl Control](https://developers.cloudflare.com/bots)
5. [llmstxt.org Specification](https://llmstxt.org)
6. [IndexNow Protocol](https://www.indexnow.org/documentation)
7. [A2A Agent Card Specification](https://a2a-protocol.org)

## The 9-Skill Visibility Suite (Turkish Heritage Edition)
Every skill is 100% self-contained with its own `references/*.md` (zero `../` cross-skill links) and validated mechanically in CI:

| Skill | Role | What It Owns |
| --- | --- | --- |
| **`fatih`** *(Flagship)* | Supreme SEO & AI Ranking Commander | End-to-end Google & AI ranking orchestration and strategy. |
| **`alparslan`** | Crawler Gatekeeper & Technical Breakthrough | `robots.txt` for 10 bots, WAF `403`, SSR/SSG HTML, canonical & `noindex` fixes. |
| **`bilge`** | AI Knowledge, Citability & `llms.txt` Architect | `llms.txt`, `llms-full.txt`, `agent-card.json`, `@graph` `JSON-LD` templates, `alt` ratio. |
| **`piri`** | Maps, Local Search & Webmaster Cartography | Google Search Console, Bing, Yandex, and exact-NAP Maps registration. |
| **`ulak`** | Instant Indexing & Live Signal Dispatch | 32-char IndexNow keys, live pings, and `--min-score` CI deploy gates. |
| **`gozcu`** | Analytics, Citation Monitoring & Recon | Multi-page `--crawl`, history diffs, GA4 AI traffic, `geo-check cite`. |
| **`kalem`** | Content & Blog Architecture Master | Codebase-first 12-article blog blueprints, MDX starters, and anti-AI-slop linting. |
| **`kale`** | Authority, Backlinks & Internal Link Architect | Internal orphan link fixes, 25 free directories, linkable assets, Show HN/PR templates. |
| **`kanun`** | Official Primary-Source Rules Guard | 7 official specs, 18 traceable rules, `.claude/rules/` & `.cursor/rules/*.mdc` export. |

## Reusable GitHub Action
```yaml
- uses: DevBruceWayne/geo-check@v4
  with:
    mode: batch          # audit | project | compare | batch
    urls: "https://example.com,https://competitor.com"
    min-score: "80"
    html-report: ./geo-leaderboard.html
```

## Development & Verification

See the [project map and extension guide](CONTRIBUTING.md#where-to-make-a-change) to trace a request or add a CLI command or MCP tool.
Run these checks from a checkout with Node.js 18 or newer.

```bash
node --test
node ./bin/geo-check.js skills validate
node ./bin/geo-check.js project ./examples/nextjs-app-router --min-score 100
```

See [CHANGELOG.md](CHANGELOG.md), [CONTRIBUTING.md](CONTRIBUTING.md), and [SECURITY.md](SECURITY.md).

## License
[MIT](LICENSE)
