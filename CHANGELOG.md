# Changelog

All notable changes to `geo-check` are documented in this file.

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
