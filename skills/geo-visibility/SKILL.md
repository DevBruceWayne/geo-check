---
name: geo-visibility
description: Umbrella router for the geo-check 9-skill Turkish heritage AI Visibility Suite (fatih, alparslan, bilge, piri, ulak, gozcu, kalem, kale, kanun). Audits, fixes, plans blogs & backlinks, and exports official primary-source rules.
---

# SEO & AI Search Visibility Suite (`geo-check`)

Umbrella router for all 6 specialist skills installed alongside it.

## When to Use
- You are unsure which specialist skill (`fatih`, `alparslan`, `bilge`, `piri`, `ulak`, `gozcu`) fits the current task.
- You want a quick one-command overview of the entire `geo-check` workflow.

## When NOT to Use
- You already know the exact task domain — invoke the specialist directly (`fatih` for full command, `alparslan` for bots/SSR, `bilge` for `llms.txt`/schema, `piri` for consoles/Maps, `ulak` for IndexNow/CI, `gozcu` for analytics/monitoring).

## Workflow

1. **Inspect Available Skills**
   ```bash
   npx -y github:DevBruceWayne/geo-check skills list --lang en
   npx -y github:DevBruceWayne/geo-check skills validate
   ```

2. **Route to the Right Specialist**
   | Skill | Role | Invoke When... |
   | --- | --- | --- |
   | **`fatih`** *(Flagship)* | Supreme SEO & AI Ranking Commander | Full end-to-end ranking strategy, multi-skill orchestration, or high-intent page planning. |
   | **`alparslan`** | Crawler Gatekeeper & Technical Breakthrough | Opening `robots.txt` for 10 bots, fixing WAF `403` blocks, converting SPAs to SSR/SSG, or fixing `noindex`/canonical traps. |
   | **`bilge`** | AI Knowledge, Citability & `llms.txt` Architect | Authoring `llms.txt`, `llms-full.txt`, `/.well-known/agent-card.json`, `JSON-LD` + `sameAs`, FAQs, tables, and `alt` text. |
   | **`piri`** | Maps, Local Search & Webmaster Cartography | Setting up Google Search Console, Bing Webmaster, Yandex Webmaster, and exact-NAP Google/Bing/Yandex Maps listings. |
   | **`ulak`** | Instant Indexing & Live Signal Dispatch | Generating IndexNow keys, sending post-deploy pings, and adding `--min-score` CI/CD gates. |
   | **`gozcu`** | Analytics, Citation Monitoring & Recon | Running recurring `--crawl` audits, tracking GA4 `AI Assistant` traffic, and weekly AI citation checks. |
   | **`kalem`** | Content & Blog Architecture Master | Codebase-first 12-article blog blueprints, MDX starters with `@graph` JSON-LD, and anti-AI-slop linting. |
   | **`kale`** | Authority, Backlinks & Internal Link Architect | Internal orphan link analysis, 25-channel white-hat directory plans, linkable assets, and Show HN/PR drafts. |
   | **`kanun`** | Official Primary-Source Rules Guard | Exports 7 official specs (Google, Bing, Schema.org, Cloudflare, llmstxt.org, IndexNow, A2A) into `.claude/rules/` & `.cursor/rules/`. |

3. **Run One-Command Onboarding, Competitor Diff, or MCP Server**
   ```bash
   npx -y github:DevBruceWayne/geo-check init --site-url https://example.com --apply
   npx -y github:DevBruceWayne/geo-check compare https://example.com https://competitor.com --md
   npx -y github:DevBruceWayne/geo-check prompts "YourBrand" --site-url https://example.com
   npx -y github:DevBruceWayne/geo-check mcp
   ```

## References
- `references/search-console-bing-yandex.md` — Shared step-by-step verification checklist for GSC, Bing Webmaster, IndexNow, Yandex Webmaster, and Maps NAP sync.

## Done Criteria
- Request is cleanly routed to the matching specialist skill (or `fatih` for end-to-end orchestration).
- `npx -y github:DevBruceWayne/geo-check skills validate` reports zero errors across the installed suite.
