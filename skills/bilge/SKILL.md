---
name: bilge
description: AI Knowledge, Citability & llms.txt Architect — creates llms.txt, llms-full.txt, /.well-known/agent-card.json, JSON-LD schema with sameAs links, question headings, tables, and image alt text.
---

# Bilge — AI Knowledge, Citability & `llms.txt` Architect

Use `bilge` to turn your site from merely reachable into **structured, trustworthy, and directly quotable** by ChatGPT, Perplexity, Claude, and Google AI Overviews.

## Workflow

1. **Generate Missing AI-Native Discovery Files**
   ```bash
   npx geo-check project . --apply --site-url https://your-domain.com
   ```
   - `llms.txt`: concise index of your product, core value proposition, and key URLs.
   - `llms-full.txt`: expanded Markdown context covering features, pricing facts, integrations, and FAQs.
   - `/.well-known/agent-card.json`: machine-readable capability descriptor pointing to `llms.txt`.
   - On GitHub Pages, ensure an empty `.nojekyll` file exists so `.well-known/` is served with `HTTP 200`.

2. **Add Accurate `JSON-LD` Entity Schema**
   - Homepage: `Organization`, `Person`, or `SoftwareApplication`.
   - Guides/Blog: `Article` with real publish/modified dates.
   - Local business: `LocalBusiness` with `address`, `telephone`, and `hasMap`.
   - Include verified `sameAs` links (`GitHub`, `X`, `LinkedIn`, docs). Never invent ratings, prices, or reviews not visible on the page.

3. **Optimize Content for Direct AI Quotation**
   - Place a crisp 1–2 sentence answer immediately under each `<h2>`/`<h3>` question heading (`?`).
   - Use semantic `<table>`, `<ul>`, and `<ol>` elements for pricing, comparisons, and checklists.
   - Maintain descriptive `alt` text on at least `80%` of images (`citability` score check).
