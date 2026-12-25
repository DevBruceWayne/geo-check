# Bilge — Schema JSON-LD, `llms.txt`, `agent-card.json` & Citability Guide

## 1. `JSON-LD` Templates (Embed Only Visible, Verified Facts)

### `Organization`
```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Example Company",
  "url": "https://example.com/",
  "description": "Concise factual description of what the company builds.",
  "sameAs": [
    "https://github.com/example",
    "https://x.com/example"
  ]
}
</script>
```

### `SoftwareApplication`
```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Example CLI",
  "applicationCategory": "DeveloperApplication",
  "operatingSystem": "macOS, Linux, Windows",
  "url": "https://example.com/",
  "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" }
}
</script>
```

### `FAQPage`
```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "How does Example work?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Direct 1-2 sentence answer matching the visible text on the page."
      }
    }
  ]
}
</script>
```

### `LocalBusiness` & `Article` / `BreadcrumbList`
- `LocalBusiness`: include `name`, `url`, `telephone`, `address` (`PostalAddress`), `hasMap`, and `sameAs`.
- `Article`: include `headline`, `datePublished`, `dateModified`, `author`, and `mainEntityOfPage`.
- `BreadcrumbList`: list hierarchical `ListItem` entries with `position`, `name`, and `item`.

## 2. `llms.txt` & `llms-full.txt` Spec
- **`/llms.txt`** (concise index):
  - `# Site Name`
  - `> One-sentence summary`
  - `## Key Pages` with descriptive Markdown links (`[Pricing](https://example.com/pricing): Clear explanation`).
- **`/llms-full.txt`** (expanded Markdown context):
  - Core product details, verified pricing/limits, supported platforms, and official links.

## 3. `/.well-known/agent-card.json`
- Place at `public/.well-known/agent-card.json` (or `app/.well-known/agent-card.json/route.ts` in Next.js App Router).
- On **GitHub Pages**, include an empty `.nojekyll` file in the repo root — otherwise Jekyll ignores dot-prefixed directories and returns `HTTP 404`.

## 4. Direct AI Quotation & Image `alt` Rules
- Write question headings (`<h2>` / `<h3>` ending with `?`) followed immediately by a crisp answer.
- Use `<table>` for comparisons and `<ul>`/`<ol>` for steps.
- Ensure at least `80%` of `<img>` tags have descriptive, factual `alt` text (empty `alt=""` only for purely decorative icons).
