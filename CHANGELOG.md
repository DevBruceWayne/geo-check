# Changelog

All notable changes to `geo-check` are documented in this file.

## [4.6.0] - 2027-01-01
### Added
- **E-E-A-T Trust, WebMCP & Agentic Browsing Auditor (`src/eeat.js`, `geo-check eeat`):** zero-dependency 100-point audit across Provenance & Entity Trust (20), Transparency & Freshness (20), Evidence & Citability (20), WebMCP & Agent Discovery (25, incl. `navigator.modelContext`, declarative `<form toolname>`, and non-fatal live probes for `/.well-known/mcp.json`, `/.well-known/agent-card.json`, and `/llms.txt`), and Agentic Browsing Readability (15).
- **MCP Tool #20 (`geo_eeat_audit`):** exposed natively over stdio JSON-RPC 2.0 for Claude Code, Cursor, Codex, and Gemini CLI.
- **Honest OSS Comparison Matrix (`COMPARISON.md`):** reproducible side-by-side matrix comparing `geo-check` against top open-source SEO/GEO agent toolkits with an explicit "When to Pick Another Tool Instead" section.
- **`examples/bad-seo-demo/` + Test:** deliberately broken static HTML fixture (`0/100` -> `40/100` in one `--apply` command, zero fabricated traffic claims).
- **`$0` First-Party SEO & AI Stack Detection:** detects Microsoft Clarity and GA4 inside `project` scans without penalizing scores when absent.

## [4.5.0] - 2026-12-27
### Added
- **Tiered Internal Link Architecture Engine (`src/links.js`, `geo-check links`):** classifies sites into Tier 1 (money), Tier 2 (supporting hubs & best external backlink targets), and Tier 3 (long-tail), computes zero-dependency **TF-IDF cosine similarity**, detects downward `Tier 1 -> Tier 3` equity leakage, overlays EN/TR Google Search Console CSV exports (`--gsc`), flags striking-distance pages (pos 4-20), and renders a visual 3-tier HTML diagram (`--html`).
- **MCP Tool #19 (`geo_tiered_links`):** exposed directly to Claude Code, Cursor, Codex, and Gemini CLI.
- **Local Studio v3 (`12` tabs):** added `Tiered Links` tab (`POST /api/links`).
- **Upgraded `kale` Skill:** integrated 3-tier internal link topology and 14-day review cadence with GitHub-first commands.

## [4.4.0] - 2026-12-27
### Added
- **Local Studio v3 (`src/server.js`):** upgraded from 9 to **11 tabs** with live `Vitals` (`POST /api/vitals`) and `Keywords` (`POST /api/keywords`) panels (EN/TR).
- **Cloudflare Worker `/api/vitals` Endpoint (`workers/live-audit/worker.js`):** SSRF-guarded edge Page Vitals, HTML Budget & Security Header scorer (`GET` + `HEAD` + CORS + 5-min cache).
- **Upgraded `alparslan` & `kalem` Skills:** integrated `vitals` diagnostics into `alparslan` and `keywords` gap analysis into `kalem`, aligned to GitHub-first `npx -y github:DevBruceWayne/geo-check` commands.

## [4.3.0] - 2026-12-27
### Added
- **Page Vitals, HTML Budget & Security Header Auditor (`src/vitals.js`, `geo-check vitals`):** zero-dependency 100-point audit for TTFB, HTML payload size, compression, render-blocking `<head>` scripts, CLS image dimensions, lazy loading, DOM count, caching, and HTTPS/HSTS/nosniff/CSP headers.
- **Keyword, Heading Intent & Question Gap Engine (`src/keywords.js`, `geo-check keywords`):** Unicode-safe EN/TR tokenization, weighted keyword scoring across `<title>`, `<h1>`, `<h2>/<h3>`, description, slug, and body, Title-H1-Body alignment score, and 6 ready-to-paste AI-citable question headings.
- **MCP Tools #17 & #18 (`src/mcp.js`):** added `geo_page_vitals` and `geo_keyword_gaps` (18 native MCP tools total).
- **GitHub-First Distribution:** switched default CLI and MCP config commands to `npx -y github:DevBruceWayne/geo-check` and `npx skills add DevBruceWayne/geo-check`, with manual `workflow_dispatch` npm publish.

## [4.2.0] - 2026-12-27
### Added
- **WCAG Decorative Image Handling (`src/audit.js`):** distinguishes meaningful images from explicit decorative `alt=""`, `aria-hidden="true"`, and `role="presentation|none"` icons (`decorativeImgs`, `missingAltImgs`, `meaningfulImgCount`) so accessible sites are no longer penalized on Citability.
- **Next.js App Router Detection & `sameAs` Extraction (`src/audit.js`):** detects Next.js sites with `x-powered-by` disabled via `/_next/static/`, `/_next/image`, and `__next_f.push`, and exports parsed JSON-LD `sameAs` URLs.
- **Monorepo Role Intelligence (`src/project.js`):** adds `classifyProjectRole()` to distinguish `public-web`, `mobile-native` (Expo / React Native), `private-portal` (checks inverse `noindex` / `Disallow: /` hygiene), and `internal-tool`, and detects Next.js `metadata.verification.google` / `yandex` / `bing`.
- **SaaS / OSS vs Local Presence Mode (`src/presence.js`, `src/mcp.js`, CLI `--type`):** adds `--type auto|saas|local|oss` and a new `ecosystem` layer (App Stores, GitHub, npm/PyPI, social `sameAs`) so digital products are not penalized for missing physical map pins.
- **Expanded Schema.org Rich Results Rules (`src/schema.js`):** adds built-in rules for `WebApplication`, `MobileApplication`, `ItemList`, `Course`, and `EducationalOrganization`.
- **Cloudflare Worker `HEAD` Support (`workers/live-audit/worker.js`):** handles `HEAD` requests on `/api/health`, `/api/audit`, and `/api/badge` for uptime monitors.

### Fixed
- Positional URL support in `geo-check maps <url>` (derives domain name when `--name` is omitted).
- Scoped `npx -y @devbrucewayne/geo-check` commands in `src/specs.js` and `src/presence.js`.
- Skipped `non-public` monorepo apps from `--min-score` failures in `project` and `init`.

## [4.1.1] - 2026-12-26
### Fixed
- Shortened `action.yml` `description` to `121` chars (`< 125`) to satisfy GitHub Actions Marketplace publication requirements.

## [4.1.0] - 2026-12-26
### Added
- **Glama `A/A/A` Container Support (`Dockerfile`, `.dockerignore`):** minimal non-root `node:22-alpine` image running `node /app/bin/geo-check.js mcp` for Glama automated builds & live MCP Inspector.
- **Zero-Cost Cloudflare Worker Live Audit API (`workers/live-audit/`):** SSRF-guarded edge API (`/api/health`, `/api/audit?url=`, `/api/badge?url=`) with CORS & 5-min caching + unit tests (`tests/worker.test.js`).
- **Animated Terminal Demo SVG (`docs/demo-terminal.svg`):** lightweight CSS-animated terminal walkthrough embedded directly in `README.md`.
- **Top-100 AI, Dev & SaaS Weekly Benchmark (`benchmarks/sites.txt`, `scripts/build-benchmarks.js`, `.github/workflows/benchmark.yml`):** expanded from 18 to **100 live domains** with automated Monday `06:00 UTC` refreshes.
- **Playground Tab 0 (`Live URL Scorer`):** interactive live domain scorer + dynamic SVG badge snippet in `docs/index.html`.

## [4.0.3] - 2026-12-26
### Fixed
- Aligned `package.json` `mcpName` and `server.json` `name` to exact GitHub casing (`io.github.DevBruceWayne/geo-check`) and shortened `server.json` `description` to `95` chars (`<= 100`) to satisfy Official MCP Registry validation.
- Pointed `.mcp.json`, `smithery.yaml`, and `README.md` MCP config directly to live `@devbrucewayne/geo-check` on npm.

## [4.0.2] - 2026-12-26
### Changed
- Renamed npm package to scoped **`@devbrucewayne/geo-check`** (avoids npm typosquatting collision with `es-check`) and updated `server.json` (`packages[0].identifier`), docs, and plugin manifests to `4.0.2`.
- Cleaned `package.json` `bin["geo-check"]` to `"bin/geo-check.js"` so `npm publish` emits zero auto-correction warnings.

## [4.0.1] - 2026-12-26
### Added
- **MCP Registry & Directory Manifests:** added `server.json` (Official MCP Registry schema `2025-12-11`, `io.github.devbrucewayne/geo-check`), `glama.json` (Glama ownership & indexing), and `smithery.yaml` (Smithery stdio runner with optional BYOK env keys).
- **npm Publishing Metadata:** added `mcpName`, `repository`, `homepage`, `bugs`, and `publishConfig.access = "public"` to `package.json`, and included all three registry manifests in `"files"`.
- **Standalone Tarball Install E2E Test (`tests/pack-e2e.test.js`):** builds a real `npm pack` `.tgz`, installs it offline into a clean temp project, and runs `--version`, `doctor --json`, and the live stdio MCP `tools/list` handshake (`16` tools).

### Changed
- Synced `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.cursor-plugin/plugin.json`, `gemini-extension.json`, `docs/.well-known/agent-card.json`, `docs/llms.txt`, `docs/llms-full.txt`, and `README.md` (`@v4` Action tag) from stale `3.1.0`/`11` references to **`4.0.1` / `16` MCP tools**.

## [4.0.0] - 2026-12-26
### Added
- **Duplicate-Safe Programmatic SEO Generator (`geo-check pseo`, `src/pseo.js`):** parses JSON and RFC-4180 quoted CSV datasets into unique `city-service`, `comparison`, or `directory` pages (`html` or `mdx`) complete with `@graph` JSON-LD (`WebPage` + `FAQPage` + `BreadcrumbList`), sibling cross-links, pairwise Jaccard duplicate-content guard, thin-content warnings (`< 120` words), `sitemap-pseo.xml`, hub index, and `pseo-report.json`.
- **Local Studio v2 (`geo-check serve`, `src/server.js`):** expanded from 5 to **9 tabs** (`Live Audit`, `Omni-Presence`, `Full Crawl`, `Schema`, `Maps 90-Day`, `Compare`, `Fix`, `Blog`, `Backlinks`) with `POST /api/presence`, `/api/crawl`, `/api/schema`, `/api/maps`, and `/api/rules`, strictly bound to `127.0.0.1`.
- **System Self-Check (`geo-check doctor`):** verifies Node.js `>= 18`, zero runtime dependencies, bundled skill suite integrity, 16 registered MCP tools, 7 official specs / 18 traceable rules, and optional BYOK key status (without printing secrets).
- **16th native MCP tool (`geo_pseo_plan`)** and real-user `spawnSync` CLI end-to-end test suite (`tests/e2e-cli.test.js`).

### Changed
- Added `"pseo"` and `"doctor"` to the bundled skill CLI allowlist (`src/skills.js`).
- Hardened and verified full local onboarding, blog, backlink, rules, maps, pSEO, schema, presence, and badge CLI workflows in CI.

## [3.4.0] - 2026-12-26
### Added
- **Omni-Presence Visibility Matrix (`geo-check presence`, `src/presence.js`):** audits any website, project, or business across **4 visibility layers** — Search Engines (`Google`, `Bing`, `Brave Search`, `Yandex`, `DuckDuckGo`), Maps (`Google Maps`, `Apple Maps`, `Bing Places`, `Yandex Maps`, `OpenStreetMap`, `Foursquare`), Knowledge Graph (`Wikidata`, on-site `JSON-LD / sameAs`), and AI Answer Engines (`ChatGPT Search`, `Perplexity`, `Claude Search`, `Google Gemini`).
- **Strictly Honest Evidence Tags:** labels every single row as `live-api`, `public-api` (keyless OSM Nominatim, Wikidata, DuckDuckGo), `crawl-readiness`, or `site-signal` with direct verification links — zero fake scores and zero CAPTCHA bypass.
- **Cross-Platform Contrast Diagnostics & Cream HTML Report:** automatically highlights gaps like *"open to Googlebot but OAI-SearchBot HTTP 403"*, *"missing on OpenStreetMap"*, *"missing Wikidata entity"*, and *"Google Maps linked but Apple/Yandex missing"*, plus a browser-agent verification prompt for keyless rows.
- **`gozcu` Skill v2 & 15th native MCP tool (`geo_presence_matrix`).**

## [3.3.0] - 2026-12-26
### Added
- **7-Platform Local & Maps 90-Day SEO Engine (`geo-check maps`, `src/maps.js`):** covers **Google Business Profile (Maps)**, **Apple Business Connect**, **Bing Places**, **Yandex Business**, **OpenStreetMap (OSM)**, **Foursquare Places**, and **Waze Places** with Exact-NAP synchronization, a week-by-week 30/60/90-day playbook, ready `LocalBusiness` JSON-LD (`hasMap`, `PostalAddress`, `openingHours`, optional `geo`), cream HTML report, and a ready Claude/Codex/Grok competitor audit prompt.
- **Local Site Signal Auditor (`geo-check maps --audit <url|file>`):** scores a website `0–100` across 7 local SEO signals (`LocalBusiness` schema, `PostalAddress`, `telephone`/`tel:`, `hasMap`/map embed, `openingHours`, `sameAs`, and Exact-NAP copy match).
- **`piri` Skill v2:** upgraded skill and runbook from 3 to all **7 map ecosystems** + 90-day workflow.
- **14th native MCP tool (`geo_maps_plan`)** and **Playground Tab 6 (`Local & Maps 90-Day`)**.

## [3.2.0] - 2026-12-26
### Added
- **Full-Site Technical SEO Crawler (`geo-check crawl`, `src/crawl.js`):** lightweight Screaming Frog alternative using BFS with bounded concurrency and manual redirect-hop tracking to detect broken internal links (`404`/network errors with source URLs), redirect chains/loops, duplicate titles/descriptions, missing metadata, `noindex` traps, canonical mismatches, and thin content, plus cream editorial HTML output.
- **Rich Results & Schema.org Deep Validator (`geo-check schema`, `src/schema.js`):** validates live URLs, local files, or raw HTML/JSON-LD (including `@graph` expansion) across `Organization`, `WebSite`, `SoftwareApplication`, `Article`/`BlogPosting`, `FAQPage`, `Product`, `LocalBusiness`, and `BreadcrumbList` required/recommended fields.
- **Blog Cannibalization, Freshness & Autolink (`src/blog.js`):** added `detectBlogCannibalization()` (`--cannibalize [--stale-days]`) and idempotent `suggestInternalLinks()` (`--autolink [--apply]`), and tightened `README` heading extraction so boilerplate headings like `Quick Start` are never treated as product features.
- **Broken Outbound Link Hunter & Live Backlink Verifier (`src/backlinks.js`):** added `findBrokenOutboundLinks()` (`--broken <url>` with white-hat outreach draft), `verifyBacklinkMentions()` (`--verify <domain>` classifying `dofollow`/`nofollow`/`ugc`/`sponsored`), and Brave Search (`https://search.brave.com/submit-url`) as the 26th free authority channel.
- **Brave Search Independent Index (`piri` skill, runbook & playbook):** added `https://search.brave.com/submit-url` alongside Google Search Console, Bing Webmaster Tools, and Yandex Webmaster.
- **2 new native MCP tools (`geo_crawl_site`, `geo_validate_schema`)** -> **13 native MCP tools total**.

## [3.1.0] - 2026-12-26
### Added
- **Official Primary-Source Rules Engine (`src/specs.js`, `geo-check rules [list|export]`)** grounding 18 traceable rules directly in **7 official specs** (Google Search Central, Bing Webmaster Guidelines, Schema.org, Cloudflare AI Crawl Control, `llmstxt.org`, IndexNow, A2A Agent Card) and exporting ready rule files for Claude Code (`.claude/rules/`), Cursor (`.cursor/rules/*.mdc`), and Codex (`SEO-GEO-OFFICIAL-RULES.md`).
- **Automatic Primary-Source Citations (`citedFixes`)** attached to `scoreAudit()` findings and rendered as clickable source badges inside editorial HTML audit reports.
- **New `kanun` Turkish heritage specialist skill** -> **9 specialist skills + router (10 total)**, installable directly via `npx skills add DevBruceWayne/geo-check`.
- **11th native MCP tool (`geo_official_rules`)** and **Playground Tab 5 (Official Specs & Rules)**.

## [3.0.0] - 2026-12-26
### Added
- **Codebase-first Blog & Content Architecture (`geo-check blog`)** (`src/blog.js`): inspects `package.json`, `README.md`, `llms.txt`, and routes to generate a 12-article 4-cluster blueprint, ready MDX drafts with `@graph` (`Article` + `FAQPage` + `BreadcrumbList`) JSON-LD (`--write-drafts`), and an anti-AI-slop Markdown linter (`--lint`).
- **White-hat Backlink, Directory & Internal Link Architecture (`geo-check backlinks`)** (`src/backlinks.js`): scans local routes for orphan pages (`0` inbound links), ranks 25 free high-authority submission channels, designs 3 linkable assets, and generates 4 outreach/PR templates (`show-hn.md`, `awesome-list-pr.md`, `directory-listing.md`, `partner-integration.md`).
- **Zero-dependency Local Web Studio (`geo-check serve`)** (`src/server.js`): `node:http` dashboard bound to `127.0.0.1:4321` for live audits, comparisons, fix generation, blog plans, and backlink checklists.
- **BYOK Live AI Citation Checker (`geo-check cite`)** (`src/cite.js`): checks brand mentions & clickable citations via Perplexity/OpenAI API keys (graceful `dry-run` when no key is set).
- **2026 AI-Web Signals & Enterprise Policies:** `Accept: text/markdown` probe, `content-signal` header, `ttfbMs` latency & redirect tracking, `<sitemapindex>` 1-level child URL resolution, `--policy search-only` (block training bots while allowing AI search), `--sarif` (SARIF 2.1.0), and 3 new framework generators (`nuxt`, `sveltekit`, `wordpress`).
- **2 new Turkish heritage agent skills (`kalem`, `kale`)** -> **8 specialist skills + router (9 total)**, all mechanically validated in CI.
- **2 new native MCP tools (`geo_blog_plan`, `geo_backlink_plan`)** -> **10 native MCP tools total**.
- **Interactive GitHub Pages Playground (`docs/index.html`)** & custom `1280×640` GitHub Social Preview (`docs/social-preview.png`).

## [2.1.0] - 2026-12-25
### Added
- **Multi-site batch leaderboard (`geo-check batch`)** with bounded concurrency (`--concurrency`), file input (`--file`), Markdown (`--md`), JSON (`--json`), `--min-score` gate, and warm cream editorial HTML leaderboard (`--html`).
- **Zero-dependency SVG score badge (`geo-check badge`)** emitting flat `<label> | <score>/100` SVG badges + Markdown embed snippets for READMEs and dashboards.
- **8th native MCP tool (`geo_batch_audit`)** for auditing and ranking multiple URLs inside Claude Desktop, Cursor, Codex, and Claude Code.
- **Enterprise `robots.txt` non-root `Sitemap:` fallback** (`src/audit.js`) so sites declaring `sitemap_marketing.xml`, `crawled-sitemap.xml`, or `www.` apex sitemap indexes inside `robots.txt` are scored accurately.
- **GitHub Action `mode: batch`** support in `action.yml` writing ranked leaderboards directly to `$GITHUB_STEP_SUMMARY`.

## [2.0.0] - 2026-12-25
### Added
- **Zero-dependency native stdio MCP server (`geo-check mcp`)** + `.mcp.json` exposing 7 tools: `geo_audit_url`, `geo_audit_project`, `geo_compare_urls`, `geo_generate_fixes`, `geo_ping_indexnow`, `geo_list_skills`, and `geo_citation_prompts`.
- **Competitor comparison (`geo-check compare <url1> <url2>`)** with terminal, Markdown (`--md`), JSON (`--json`), and cream-paper editorial HTML reports (`--html`).
- **Buyer-intent AI citation prompt pack (`geo-check prompts <brand>`)** for ChatGPT Search, Perplexity, Claude Search, and Google AI Overviews (EN/TR).
- **Framework-native fix generators (`--framework static|next|astro`)** emitting Next.js App Router `route.ts` / `robots.ts` / `sitemap.ts` / `JsonLd.tsx` and Astro snippets.
- **Sitemap XML parser & SPA soft-404 guard** (`src/sitemap.js`) rejecting HTML soft-404 responses on `sitemap.xml`, `llms.txt`, `llms-full.txt`, and `agent-card.json`, plus sitemap-first `--crawl` URL discovery.
- **Recursive `@graph` JSON-LD traversal**, `author`/`datePublished`/`dateModified`, `<html lang>`, `hreflang`, stat mentions, and `X-Robots-Tag` HTTP header `noindex` detection.
- **Optional `geo-check.config.json`** defaults and opt-in history diffing (`--diff`, `--save-history`).
- **Multi-IDE plugin manifests**: `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.cursor-plugin/plugin.json`, `gemini-extension.json`, `AGENTS.md`, `CLAUDE.md`.
- **Reusable GitHub Action (`action.yml`)** supporting `audit`, `project`, and `compare` modes with `$GITHUB_STEP_SUMMARY` output.
- **Reference examples** (`examples/nextjs-app-router/`, `examples/github-action.yml`, `examples/mcp-configs/`, `examples/geo-check.config.json`) and open-source trust docs (`CONTRIBUTING.md`, `SECURITY.md`, issue/PR templates).
- **JSON-LD blueprints** added in `skills/bilge/references/schema-templates.md`.

### Changed
- Centralized package version reading in `src/version.js` (removed hardcoded version strings in HTML report and playbook headers).
- Expanded CI to run unit tests, skill validation, `examples/nextjs-app-router` 100/100 check, and an MCP stdio handshake smoke test.

## [1.2.0] - 2026-12-25
### Added
- 6 self-contained Turkish heritage specialist skills (`fatih`, `alparslan`, `bilge`, `piri`, `ulak`, `gozcu`) + `geo-visibility` router, each with local `references/`.
- `geo-check skills [list|install|validate]` CLI and mechanical CI validator (`validateSkillSuite()`).

## [1.0.0] - 2026-12-25
### Added
- Modular zero-dependency CLI (`init`, `audit`, `project`, `fix`, `indexnow`).
- 6-category 100-point scoring matrix, Next.js App Router `route.ts` detection, monorepo discovery, cream editorial HTML audit report, and 6-phase `GEO-PLAYBOOK.md`.
