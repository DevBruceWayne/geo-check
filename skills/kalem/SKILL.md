---
name: kalem
description: Content & Blog Architecture Master — reads the repository to design a 12-article 4-cluster blog blueprint, scaffolds direct-answer MDX drafts with @graph JSON-LD, and lints Markdown for AI citability and anti-AI-slop hygiene.
---

# Kalem — Content & Blog Architecture Master

## When to Use
- Planning a SEO & AI-search-friendly blog or docs hub directly from a codebase.
- Generating starter MDX/Markdown drafts with `@graph` (`Article` + `FAQPage` + `BreadcrumbList`) JSON-LD.
- Auditing existing blog posts for thin copy, missing question headings, missing internal links, or cliché AI filler.

## When NOT to Use
- Technical bot/WAF/SSR fixes (`alparslan`), directory submissions/backlinks (`kale`), or webmaster verification (`piri`).

## Workflow

1. **Find Keyword & Question Gaps First**
   ```bash
   npx -y github:DevBruceWayne/geo-check keywords https://example.com --lang en
   ```
   Check `alignment.score` (`<title>` <-> `<h1>` <-> body) and pick 2-3 high-intent question headings from `questionOpportunities`.

2. **Generate a 12-Article Blueprint From the Codebase**
   ```bash
   npx -y github:DevBruceWayne/geo-check blog . --site-url https://example.com --lang en
   npx -y github:DevBruceWayne/geo-check blog . --site-url https://example.com --write-drafts ./content/blog
   ```
   Review all 4 clusters (`pillar`, `comparison`, `tutorial`, `faq-glossary`) and align titles with verified product capabilities.

3. **Author High-Citation Content (Zero AI Slop)**
   Follow `references/blog-citability-blueprint.md`: open with a concise direct-answer capsule, use question-based `##`/`###` headings (`?`), include semantic Markdown tables, cite verified numbers, and link to at least 2 real internal routes.

4. **Lint Every Draft Before Publishing**
   ```bash
   npx -y github:DevBruceWayne/geo-check blog ./content/blog --lint
   ```
   Fix any missing frontmatter, thin word count (`< 300`), missing internal links, or cliché filler flagged by the linter.

## References
- `references/blog-citability-blueprint.md` — 4-cluster content matrix, direct-answer capsule rules, `@graph` schema pairing, and anti-AI-slop checklist.

## Done Criteria
- A 12-article codebase-grounded content blueprint exists covering all 4 clusters.
- Published starter drafts pass `geo-check blog --lint` with zero high-priority issues and score `>= 85/100`.
