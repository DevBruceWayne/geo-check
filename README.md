# geo-check

[![CI](https://github.com/DevBruceWayne/geo-check/actions/workflows/ci.yml/badge.svg)](https://github.com/DevBruceWayne/geo-check/actions/workflows/ci.yml)
![Version](https://img.shields.io/badge/version-1.2.0-161514)
![Dependencies](https://img.shields.io/badge/dependencies-0-0F766E)
![License](https://img.shields.io/badge/license-MIT-57534E)

Zero-dependency **SEO & AI Search Visibility (GEO) Operating System** for founders, developers, and AI coding agents. Install **one package** to audit your codebase and live URLs across 6 categories (`100` points), auto-generate missing AI-native discovery files, install bundled agent skills for **Claude Code / Codex / Cursor / Antigravity**, ping **IndexNow**, and ship a clean editorial HTML audit report.

![geo-check Editorial HTML Audit Report](docs/geo-audit-report-preview.png)

## One-Command Onboarding (`init`)
```bash
# Install into your project (optional — also works straight via npx github:DevBruceWayne/geo-check)
npm i -D github:DevBruceWayne/geo-check

# One command: install AI agent skills, add "geo:audit", create missing discovery files,
# write GEO-PLAYBOOK.md (GSC, Bing, IndexNow, Yandex, Maps), and render geo-audit-report.html
npx geo-check init --site-url https://mysite.com --apply
```

## Subcommands
| Command | Purpose |
| --- | --- |
| `geo-check init [dir]` | Installs the full 6-skill visibility suite + `geo-visibility` router into `.claude/skills/` & `.agents/skills/`, adds `geo:audit`, writes `GEO-PLAYBOOK.md` & `geo-audit-report.html`, and applies missing files with `--apply`. |
| `geo-check skills [list\|install\|validate]` | Lists, selectively installs, or mechanically validates the self-contained Turkish heritage SEO & AI Visibility skills (`--skill fatih,piri`, `--lang tr`). |
| `geo-check audit <url...>` | Audits live URLs across 10 crawlers (`OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`, etc.), SSR readability, JSON-LD, OG/Twitter tags, `llms.txt`, `llms-full.txt`, and `/.well-known/agent-card.json`. Supports `--crawl <n>`, `--min-score <n>`, `--html`, `--md`, `--json`. |
| `geo-check project [dir]` | Scans a local codebase or monorepo (including Next.js App Router `route.ts` handlers, Astro, Nuxt, Vite SPA, Static HTML), recursive component `JSON-LD`, and `Bing` / `Yandex` / `Google` / `IndexNow` verification files. |
| `geo-check fix <url>` | Generates ready-to-paste `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `agent-card.json`, `json-ld.html`, and (`--local`) `LocalBusiness` + Google/Bing/Yandex Maps checklist. |
| `geo-check indexnow` | Pings `https://api.indexnow.org/indexnow` with validated JSON payload (`--dry-run` supported) for instant Bing, Edge Copilot, and Yandex indexing. |

## 6-Category 100-Point Scoring Matrix
| Category | Max | What Is Checked |
| --- | ---: | --- |
| **AI Crawler Access** | `20` | `robots.txt` rules across 10 bots + live HTTP `200` fetches as `OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`. |
| **No-JS Readability** | `20` | Raw HTML word count, SSR/SSG vs empty client-side SPA shells, `noindex` traps. |
| **Structured Data** | `15` | Valid `JSON-LD` (`Organization`, `SoftwareApplication`, `LocalBusiness`, component-level in Next.js) + `sameAs` entity links. |
| **Technical Basics** | `20` | `<title>`, `<meta name="description">`, `<link rel="canonical">`, `sitemap.xml`, and Open Graph (`og:title` / `og:image`). |
| **AI-Native Discovery** | `15` | `/llms.txt`, `/llms-full.txt`, and `/.well-known/agent-card.json` (static files or App Router `route.ts` handlers). |
| **Citability & Webmaster** | `10` | Question headings (`h2`/`h3 ?`), lists/tables, image `alt` ratio (`>= 80%`), or verified Bing/Yandex/Google/IndexNow files. |

## The 6-Skill Visibility Suite (Turkish Heritage Edition)
Running `geo-check init` (or `geo-check skills install`) copies all 6 specialist skills plus the `geo-visibility` umbrella router into `.claude/skills/` (Claude Code) and `.agents/skills/` (Codex, Cursor, Antigravity):

| Skill | Role | What It Owns |
| --- | --- | --- |
| **`fatih`** *(Flagship)* | Supreme SEO & AI Ranking Commander | End-to-end Google & AI ranking orchestration, priority queue, high-intent landing/comparison/FAQ strategy, delegating to all 5 specialists. |
| **`alparslan`** | Crawler Gatekeeper & Technical Breakthrough | `robots.txt` for 10 bots, Cloudflare/WAF `403` fixes, client-side SPA -> SSR/SSG raw HTML, canonical & `noindex` cleanup. |
| **`bilge`** | AI Knowledge, Citability & `llms.txt` Architect | `llms.txt`, `llms-full.txt`, `/.well-known/agent-card.json`, `JSON-LD` + `sameAs`, question headings, tables, and image `alt` ratio. |
| **`piri`** | Maps, Local Search & Webmaster Cartography | Google Search Console, Bing Webmaster Tools, Yandex Webmaster, and exact-NAP Google/Bing/Yandex Maps registration. |
| **`ulak`** | Instant Indexing & Live Signal Dispatch | 32-char IndexNow key generation, post-deploy live pings (`geo-check indexnow`), and `--min-score` CI/CD deploy gates. |
| **`gozcu`** | Analytics, Citation Monitoring & Recon | Multi-page `--crawl` audits, GA4 `AI Assistant` channel tracking, Bing AI citations, and weekly buyer-intent prompt checks. |

```bash
# Preview all bundled skills in Turkish or English
npx github:DevBruceWayne/geo-check skills list --lang tr

# Validate every SKILL.md, frontmatter, required section, and local references/
npx github:DevBruceWayne/geo-check skills validate

# Install the full suite or pick specific skills (every skill is 100% self-contained with its own references/)
npx github:DevBruceWayne/geo-check skills install .
npx github:DevBruceWayne/geo-check skills install . --skill fatih,piri
```

Hand your repo to Claude Code, Codex, or your browser agent and invoke **`fatih`** — it coordinates the entire suite and guides you through **Google Search Console**, **Bing Webmaster Tools**, **IndexNow**, **Yandex Webmaster**, and **Local Maps NAP sync**.

## Examples
```bash
# Multi-page live audit with CI/CD gate (exits 1 if any URL < 85)
npx github:DevBruceWayne/geo-check audit https://mysite.com --crawl 5 --min-score 85 --html ./geo-audit-report.html

# Safe local auto-fix + fresh IndexNow key file
npx github:DevBruceWayne/geo-check project . --apply --with-indexnow-key --site-url https://mysite.com --lang tr

# Dry-run IndexNow ping
npx github:DevBruceWayne/geo-check indexnow --host mysite.com --key <KEY> --url https://mysite.com/ --dry-run

# Local Business JSON-LD + Google / Bing / Yandex Maps checklist
npx github:DevBruceWayne/geo-check fix https://mysite.com --local --out-dir ./geo-local
```

## License
[MIT](LICENSE)
