# geo-check

[![CI](https://github.com/DevBruceWayne/geo-check/actions/workflows/ci.yml/badge.svg)](https://github.com/DevBruceWayne/geo-check/actions/workflows/ci.yml)
![Version](https://img.shields.io/badge/version-3.0.0-161514)
![Dependencies](https://img.shields.io/badge/dependencies-0-0F766E)
![MCP Tools](https://img.shields.io/badge/MCP_tools-10-1D4ED8)
![Skills](https://img.shields.io/badge/agent_skills-8_+_router-4338CA)
![License](https://img.shields.io/badge/license-MIT-57534E)

Zero-dependency **Full-Stack SEO, GEO, Blog & Backlink Operating System** — CLI, **10-tool stdio MCP server**, **local web studio**, **live GitHub Pages Playground**, **GitHub Action**, **BYOK AI citation checker**, and **8 specialist agent skills** in one package. No monthly SaaS bills, no heavy frameworks, no dependencies.

**[Open Live Playground &rarr;](https://devbrucewayne.github.io/geo-check/)**

![geo-check v3.0 Social Preview](docs/social-preview.png)

## Quick Start
```bash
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
| `geo-check init [dir]` | Installs all 8 specialist skills + `geo-visibility` router, adds `geo:audit`, writes `GEO-PLAYBOOK.md` & `geo-audit-report.html`, and applies missing files with `--apply`. |
| `geo-check audit [url...]` | Live 6-category audit across 10 bots, `@graph` JSON-LD, `X-Robots-Tag`, soft-404 guard, `Accept: text/markdown` probe, `ttfbMs`, `<sitemapindex>` child crawl, and `--sarif`. |
| `geo-check compare <url1> <url2>` | Side-by-side competitor comparison with score delta, gaps, and cream editorial HTML report (`--html`). |
| `geo-check batch [url...]` | Multi-site ranked leaderboard with bounded concurrency (`--concurrency`), `--file`, `--min-score`, `--md`, `--json`, and HTML report. |
| `geo-check badge <url\|dir>` | Generates a flat zero-dependency SVG score badge (`--out ./geo-badge.svg`) and Markdown embed snippet. |
| `geo-check blog [dir]` | Codebase-first 12-article 4-cluster blog blueprint, MDX draft scaffolding (`--write-drafts`), and anti-AI-slop linter (`--lint`). |
| `geo-check backlinks [dir]` | Internal link orphan detector, 25 free high-authority directories, linkable assets, and 4 outreach/PR templates (`--out-dir`). |
| `geo-check fix <url>` | Generates ready files for `--framework static\|next\|astro\|nuxt\|sveltekit\|wordpress` and `--policy open\|search-only` (plus `--local` Maps pack). |
| `geo-check prompts <brand>` | 8-prompt buyer-intent AI citation test pack for ChatGPT Search, Perplexity, Claude Search, and Google AI Overviews (`--lang en\|tr`). |
| `geo-check cite <brand>` | BYOK live AI citation checker (`PERPLEXITY_API_KEY` or `OPENAI_API_KEY`, graceful `--dry-run` fallback). |
| `geo-check serve [dir]` | Zero-dependency local studio dashboard at `http://127.0.0.1:4321`. |
| `geo-check project [dir]` | Local codebase / monorepo scanner (Next.js App Router `route.ts`, Astro, Nuxt, Vite SPA, Static HTML) with `--sarif` & `--apply`. |
| `geo-check indexnow` | Pings `https://api.indexnow.org/indexnow` (`--dry-run` supported) for instant Bing, Edge Copilot, and Yandex indexing. |
| `geo-check skills [list\|install\|validate]` | Lists, selectively installs, or mechanically validates all 9 bundled skills. |
| `geo-check mcp` | Starts the zero-dependency native stdio MCP server (**10 tools**). |

## Native MCP Server (10 Tools)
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
Tools: `geo_audit_url`, `geo_audit_project`, `geo_compare_urls`, `geo_batch_audit`, `geo_generate_fixes` (`static|next|astro|nuxt|sveltekit|wordpress`, `open|search-only`), `geo_ping_indexnow` (`dryRun: true` by default), `geo_list_skills`, `geo_citation_prompts`, **`geo_blog_plan`**, **`geo_backlink_plan`**.

## The 8-Skill Visibility Suite (Turkish Heritage Edition)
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

## Reusable GitHub Action
```yaml
- uses: DevBruceWayne/geo-check@v3
  with:
    mode: batch          # audit | project | compare | batch
    urls: "https://example.com,https://competitor.com"
    min-score: "80"
    html-report: ./geo-leaderboard.html
```

## Development & Verification
```bash
node --test
node ./bin/geo-check.js skills validate
node ./bin/geo-check.js project ./examples/nextjs-app-router --min-score 100
```

See [CHANGELOG.md](CHANGELOG.md), [CONTRIBUTING.md](CONTRIBUTING.md), and [SECURITY.md](SECURITY.md).

## License
[MIT](LICENSE)
