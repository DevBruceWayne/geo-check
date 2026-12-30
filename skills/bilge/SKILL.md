---
name: bilge
description: AI Knowledge, Citability & llms.txt Architect — creates llms.txt, llms-full.txt, /.well-known/agent-card.json, JSON-LD schema with sameAs links, question headings, tables, and image alt text.
---

# Bilge — AI Knowledge, Citability & `llms.txt` Architect

## When to Use
- Missing `/llms.txt`, `/llms-full.txt`, or `/.well-known/agent-card.json`.
- Missing or invalid `JSON-LD` (`Organization`, `SoftwareApplication`, `Article`, `FAQPage`, `LocalBusiness`) or missing `sameAs` profile links.
- Weak AI citability (no question headings, no structured lists/tables, or image `alt` coverage below `80%`).

## When NOT to Use
- Crawler `403` / WAF / SSR blockers (`alparslan`), webmaster or Maps verification (`piri`), or CI deploy gates (`ulak`).

## Workflow

1. **Generate AI-Native Discovery Files (Framework-Aware)**
   ```bash
   npx -y github:DevBruceWayne/geo-check project . --apply --site-url https://example.com
   npx -y github:DevBruceWayne/geo-check fix https://example.com --framework next --out-dir ./geo-next
   ```
   Review and enrich `llms.txt`, `llms-full.txt`, and `/.well-known/agent-card.json` using factual product descriptions and canonical links. On GitHub Pages, add an empty `.nojekyll` file so `.well-known/` is served cleanly.

2. **Add Valid Entity `JSON-LD` with `sameAs` (or `@graph`)**
   Pick the matching template from `references/schema-llms-citability.md` or `references/schema-templates.md` and embed only facts that are visibly present on the page (never invent reviews, ratings, or prices).

3. **Structure Copy for Direct AI Quotation**
   - Put a concise 1–2 sentence direct answer right under each question-based `<h2>`/`<h3>` (`?`).
   - Present comparisons, pricing tiers, and checklists inside semantic `<table>`, `<ul>`, or `<ol>` blocks.
   - Add descriptive `alt` text to at least `80%` of meaningful images.

4. **Verify Live AI-Native & Citability Scores**
   ```bash
   npx -y github:DevBruceWayne/geo-check audit https://example.com --json
   ```

## References
- `references/schema-llms-citability.md` — Copy-paste `JSON-LD` templates, `llms.txt` / `llms-full.txt` / `agent-card.json` specs, GitHub Pages `.nojekyll` note, and citability rules.
- `references/schema-templates.md` — Ready-to-use `Organization`, `SoftwareApplication`, `@graph`, `FAQPage`, `Article`, `BreadcrumbList`, and `LocalBusiness` blueprints.

## Done Criteria
- `/llms.txt`, `/llms-full.txt`, and `/.well-known/agent-card.json` all return `HTTP 200` (or exist as Next.js App Router `route.ts` handlers).
- Valid `JSON-LD` parses cleanly with verified `sameAs` links.
- `aiNative` scores `15/15`, `schema` scores `15/15`, and `citability` scores `>= 5/10` (`10/10` with image `alt >= 80%`).
