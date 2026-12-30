---
name: kanun
description: Official Primary-Source SEO & AI Search Rules Guard — grounds every audit and fix in 7 official specs (Google Search Central, Bing Webmaster, Schema.org, Cloudflare Bots, llmstxt.org, IndexNow, A2A Agent Card) and exports rules to Claude Code, Cursor, and Codex.
---

# Kanun — Official Primary-Source SEO & AI Search Rules Guard

## When to Use
- Enforcing verified, dated primary-source rules so AI coding agents never hallucinate outdated 2018 SEO advice.
- Exporting `.claude/rules/seo-geo-official-specs.md`, `.cursor/rules/seo-geo-official-specs.mdc`, or `SEO-GEO-OFFICIAL-RULES.md` into a repository.
- Auditing whether a recommendation actually traces to Google, Bing, Schema.org, Cloudflare, `llmstxt.org`, IndexNow, or A2A specifications.

## When NOT to Use
- Writing blog articles (`kalem`), running backlink directories (`kale`), or editing WAF/SSR code directly (`alparslan`).

## Workflow

1. **Inspect the 7 Official Primary Sources & 18 Rules**
   ```bash
   npx -y github:DevBruceWayne/geo-check rules list --lang en
   ```
   Review `references/official-primary-specs.md` whenever validating a disputed SEO or AI-search rule.

2. **Export Traceable Rule Files Into the Repository**
   ```bash
   npx -y github:DevBruceWayne/geo-check rules export . --target all --lang en
   ```
   Installs `.claude/rules/seo-geo-official-specs.md`, `.cursor/rules/seo-geo-official-specs.mdc`, and `SEO-GEO-OFFICIAL-RULES.md` without overwriting existing files unless `--force` is passed.

3. **Run Evidence-Cited Audits**
   ```bash
   npx -y github:DevBruceWayne/geo-check audit https://example.com --html ./geo-audit-report.html
   ```
   Confirm every finding displays its exact primary-source citation (`Google Search Central`, `Cloudflare AI Crawl Control`, `Schema.org`, `llmstxt.org`, `Bing Webmaster Guidelines`).

## References
- `references/official-primary-specs.md` — 7 official primary sources, 18 traceable rules, and the "2018 Myth vs 2026 Official Rule" reference table.

## Done Criteria
- Repository has official rule files exported for the team's editor(s).
- Zero obsolete recommendations (`<meta name="keywords">`, keyword density targets, fake ratings, or blanket AI bot blocks) remain in project docs or code.
