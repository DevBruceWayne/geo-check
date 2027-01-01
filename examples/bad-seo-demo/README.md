# `bad-seo-demo` — Before / After `geo-check` Fixture

A deliberately broken static HTML shell demonstrating how `geo-check` catches missing SEO and AI search visibility (GEO) fundamentals and jumps the discovery score with one command.

> Note: This is a minimal educational test fixture, not a live customer site or simulated traffic claim.

## What is deliberately broken in `index.html`

- Missing `robots.txt` (`0/20` AI crawler access)
- Client-side loading shell with fewer than 40 words in raw HTML (`0/20` SSR readability)
- Missing `application/ld+json` structured data and `sameAs` (`0/15` schema)
- Missing `<title>`, `<meta name="description">`, Open Graph tags, and `sitemap.xml` (`0/20` technical)
- Missing `llms.txt`, `llms-full.txt`, and `.well-known/agent-card.json` (`0/15` AI-native discovery)
- Missing FAQ/list structure and webmaster verification (`0/10` citability)
- Missing `lang` attribute on `<html>` and missing `alt` text on `<img>`

## Run the 1-command Before / After demo (in a temp copy)

Keep the committed fixture clean by copying it to a temporary directory first:

```bash
cp -r examples/bad-seo-demo /tmp/bad-seo-demo-try
cd /tmp/bad-seo-demo-try

# 1. Before: scores 0/100
npx -y github:DevBruceWayne/geo-check project .

# 2. Apply missing discovery files (robots.txt, sitemap.xml, llms.txt, llms-full.txt, .well-known/agent-card.json)
npx -y github:DevBruceWayne/geo-check project . --site-url https://example.com --apply

# 3. After: jumps to 40/100 (+40 pts from the 5 discovery files)
npx -y github:DevBruceWayne/geo-check project .
```

## Reaching 100/100

After `--apply` generates the 5 discovery files (`+40` pts), the remaining 60 points live inside your page content and metadata:

- `+20` Render real semantic copy (40+ words + `<h1>`) directly in HTML
- `+15` Add `<title>`, `<meta name="description">`, and Open Graph tags (`og:title` / `og:image`)
- `+15` Add `@graph` `JSON-LD` (`Organization` / `WebSite`) with verified `sameAs` links
- `+5` Add structured FAQ headings or list/table summaries
- `+5` Verify Search Console, Bing Webmaster Tools, Yandex Webmaster, or an IndexNow key
