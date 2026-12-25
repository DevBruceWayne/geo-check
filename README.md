# geo-check

[![CI](https://github.com/DevBruceWayne/geo-check/actions/workflows/ci.yml/badge.svg)](https://github.com/DevBruceWayne/geo-check/actions/workflows/ci.yml)
![Version](https://img.shields.io/badge/version-2.1.0-161514)
![Dependencies](https://img.shields.io/badge/dependencies-0-0F766E)
![MCP Tools](https://img.shields.io/badge/MCP_tools-8-1D4ED8)
![License](https://img.shields.io/badge/license-MIT-57534E)

Zero-dependency **SEO & AI Search Visibility (GEO) Operating System** — CLI, **native stdio MCP server**, **reusable GitHub Action**, **multi-IDE plugin manifests**, and **6 specialist agent skills** in one package. Audit live URLs and local codebases across 6 categories (`100` points), catch SPA soft-404 traps and `X-Robots-Tag: noindex`, benchmark competitors side by side, generate Next.js/Astro/Static discovery files, ping **IndexNow**, and render a clean cream-paper editorial HTML audit report.

![geo-check Editorial HTML Audit Report](docs/geo-audit-report-preview.png)

## Quick Start (Choose Your Workflow)

### 1. One-Command CLI Onboarding
```bash
# Run directly via npx (no global install needed)
npx github:DevBruceWayne/geo-check init --site-url https://example.com --apply

# Or install as a dev dependency
npm i -D github:DevBruceWayne/geo-check
```

### 2. Native Zero-Dependency MCP Server (8 Tools)
Plug `geo-check` straight into **Claude Desktop**, **Cursor**, **Codex**, **VS Code**, or **Claude Code**:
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
Exposed tools: `geo_audit_url`, `geo_audit_project`, `geo_compare_urls`, `geo_batch_audit`, `geo_generate_fixes`, `geo_ping_indexnow` (`dryRun: true` by default), `geo_list_skills`, `geo_citation_prompts`. Ready-to-copy configs live in [`examples/mcp-configs/`](examples/mcp-configs/).

### 3. Reusable GitHub Action (`DevBruceWayne/geo-check@v2`)
```yaml
- uses: DevBruceWayne/geo-check@v2
  with:
    mode: audit          # audit | project | compare
    url: https://example.com
    crawl: "5"
    min-score: "85"
    html-report: ./geo-audit-report.html
```
Writes a formatted Markdown scorecard directly to `$GITHUB_STEP_SUMMARY` and exposes `score` + `report-path` outputs. See [`examples/github-action.yml`](examples/github-action.yml).

### 4. Multi-IDE Plugin Manifests
- **Claude Code:** `.claude-plugin/plugin.json` + `.claude-plugin/marketplace.json`
- **Cursor:** `.cursor-plugin/plugin.json`
- **Gemini CLI / Antigravity:** `gemini-extension.json`
- **Agent Context:** `AGENTS.md` & `CLAUDE.md`

## CLI Subcommands
| Command | Purpose |
| --- | --- |
| `geo-check init [dir]` | Installs the 6-skill suite + `geo-visibility` router into `.claude/skills/` & `.agents/skills/`, adds `geo:audit`, writes `GEO-PLAYBOOK.md` & `geo-audit-report.html`, and applies missing files with `--apply`. |
| `geo-check audit [url...]` | Live 6-category audit across 10 bots, `@graph` JSON-LD, `X-Robots-Tag`, soft-404 guard on `sitemap.xml`/`llms.txt`/`agent-card.json`, and sitemap-first `--crawl <n>`. Supports `--diff`, `--save-history`, `--min-score`, `--html`, `--md`, `--json`. |
| `geo-check compare <url1> <url2>` | Side-by-side competitor comparison showing score delta, 6-category breakdown, actionable gaps, and cream editorial HTML report (`--html`). |
| `geo-check batch [url...]` | Multi-site ranked leaderboard with bounded concurrency (`--concurrency`), `--file urls.txt`, `--min-score`, `--md`, `--json`, and cream editorial HTML report (`--html`). |
| `geo-check badge <url\|dir>` | Generates a flat zero-dependency SVG score badge (`--out ./geo-badge.svg`, `--label "GEO Score"`) and Markdown embed snippet for READMEs. |
| `geo-check project [dir]` | Scans a local codebase or monorepo (Next.js App Router `route.ts`, Astro, Nuxt, Vite SPA, Static HTML), recursive component `JSON-LD`, and `Bing` / `Yandex` / `Google` / `IndexNow` verification files. |
| `geo-check fix <url>` | Generates ready-to-use files for `--framework static|next|astro` (`robots.ts`, `sitemap.ts`, `llms.txt/route.ts`, `JsonLd.tsx`, etc.) plus optional `--local` `LocalBusiness` & Maps checklist. |
| `geo-check prompts <brand>` | Generates an 8-prompt buyer-intent AI citation test pack for ChatGPT Search, Perplexity, Claude Search, and Google AI Overviews (`--lang en\|tr`). |
| `geo-check indexnow` | Pings `https://api.indexnow.org/indexnow` with validated JSON payload (`--dry-run` supported) for instant Bing, Edge Copilot, and Yandex indexing. |
| `geo-check skills [list\|install\|validate]` | Lists, selectively installs (`--skill fatih,piri`), or mechanically validates the bundled self-contained skills. |
| `geo-check mcp` | Starts the zero-dependency stdio MCP server (JSON-RPC 2.0, `protocolVersion: 2024-11-05`). |

## 6-Category 100-Point Scoring Matrix
| Category | Max | What Is Checked |
| --- | ---: | --- |
| **AI Crawler Access** | `20` | `robots.txt` rules across 10 bots + live HTTP `200` fetches as `OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`. |
| **No-JS Readability** | `20` | Raw HTML word count, SSR/SSG vs empty SPA shells, `<meta robots=noindex>`, and HTTP `X-Robots-Tag: noindex`. |
| **Structured Data** | `15` | Valid `JSON-LD` (including recursive `@graph` arrays & component-level Next.js) + `sameAs` entity links. |
| **Technical Basics** | `20` | `<title>`, `<meta name="description">`, `<link rel="canonical">`, validated XML `sitemap.xml` (no soft-404s), and Open Graph tags. |
| **AI-Native Discovery** | `15` | Validated `/llms.txt`, `/llms-full.txt`, and `/.well-known/agent-card.json` (rejects SPA HTML soft-404 responses). |
| **Citability & Webmaster** | `10` | Question headings (`h2`/`h3 ?`), lists/tables, image `alt` ratio (`>= 80%`), or verified Bing/Yandex/Google/IndexNow files. |

Advisory (non-blocking) warnings also check `<html lang>`, `hreflang`, single `<h1>`, title/description length ranges, canonical origin mismatch, and missing `Sitemap:` declarations in `robots.txt`.

## The 6-Skill Visibility Suite (Turkish Heritage Edition)
Every skill is 100% self-contained with its own `references/*.md` (zero cross-skill `../` links) and validated mechanically in CI:

| Skill | Role | What It Owns |
| --- | --- | --- |
| **`fatih`** *(Flagship)* | Supreme SEO & AI Ranking Commander | End-to-end Google & AI ranking orchestration, competitor gap prioritization, high-intent page blueprints. |
| **`alparslan`** | Crawler Gatekeeper & Technical Breakthrough | `robots.txt` for 10 bots, Cloudflare/WAF `403` fixes, SSR/SSG raw HTML, canonical & `noindex` cleanup. |
| **`bilge`** | AI Knowledge, Citability & `llms.txt` Architect | `llms.txt`, `llms-full.txt`, `agent-card.json`, `@graph` `JSON-LD` templates, question headings, tables, `alt` ratio. |
| **`piri`** | Maps, Local Search & Webmaster Cartography | Google Search Console, Bing Webmaster Tools, Yandex Webmaster, and exact-NAP Google/Bing/Yandex Maps registration. |
| **`ulak`** | Instant Indexing & Live Signal Dispatch | 32-char IndexNow key generation, post-deploy live pings (`geo-check indexnow`), and `--min-score` CI/CD gates. |
| **`gozcu`** | Analytics, Citation Monitoring & Recon | Multi-page `--crawl` audits, history diffs, GA4 `AI Assistant` tracking, competitor diffs, and citation prompt packs. |

## Examples & Config
- [`examples/nextjs-app-router/`](examples/nextjs-app-router/) — Minimal Next.js App Router reference app passing `geo-check project --min-score 100`.
- [`examples/geo-check.config.json`](examples/geo-check.config.json) — Project-level defaults (`siteUrl`, `urls`, `competitors`, `crawl`, `minScore`, `lang`).
- [`examples/github-action.yml`](examples/github-action.yml) — Ready-to-copy CI workflow.
- [`examples/mcp-configs/`](examples/mcp-configs/) — Configs for Claude Desktop, Cursor, and Codex.

## Development & Verification
```bash
node --test
node ./bin/geo-check.js skills validate
node ./bin/geo-check.js project ./examples/nextjs-app-router --min-score 100
```

See [CHANGELOG.md](CHANGELOG.md), [CONTRIBUTING.md](CONTRIBUTING.md), and [SECURITY.md](SECURITY.md).

## License
[MIT](LICENSE)
