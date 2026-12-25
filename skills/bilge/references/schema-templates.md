# JSON-LD Schema Blueprints (`bilge`)

Copy only the templates whose facts are visibly rendered on the page. Never fabricate ratings, reviews, or pricing.

## 1. Organization (Homepage)
```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Acme Corp",
  "url": "https://example.com/",
  "description": "Concise one-sentence factual summary.",
  "sameAs": [
    "https://github.com/acme",
    "https://x.com/acme"
  ]
}
</script>
```

## 2. SoftwareApplication (SaaS / CLI / App)
```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Acme CLI",
  "applicationCategory": "DeveloperApplication",
  "operatingSystem": "macOS, Linux, Windows",
  "url": "https://example.com/",
  "description": "Short factual description.",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "USD"
  }
}
</script>
```

## 3. `@graph` Combined Entity (Recommended for Production)
`geo-check` v2.0 recursively traverses `@graph` arrays and detects `@type`, `sameAs`, `author`, `publisher`, `datePublished`, and `dateModified`.
```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://example.com/#org",
      "name": "Acme Corp",
      "url": "https://example.com/",
      "sameAs": ["https://github.com/acme", "https://x.com/acme"]
    },
    {
      "@type": "WebSite",
      "@id": "https://example.com/#website",
      "url": "https://example.com/",
      "name": "Acme Corp",
      "publisher": { "@id": "https://example.com/#org" }
    }
  ]
}
</script>
```

## 4. FAQPage (High-Intent Q&A)
```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "How does installation work?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Run the single CLI command shown on the homepage."
      }
    }
  ]
}
</script>
```

## 5. Article (Guides & Documentation)
```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "Complete Technical Guide",
  "author": { "@type": "Person", "name": "Author Name" },
  "datePublished": "2026-01-15",
  "dateModified": "2026-02-01",
  "url": "https://example.com/guides/technical"
}
</script>
```

## 6. BreadcrumbList
```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://example.com/" },
    { "@type": "ListItem", "position": 2, "name": "Docs", "item": "https://example.com/docs" }
  ]
}
</script>
```

## 7. LocalBusiness (Physical Offices / Retail)
```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "name": "Acme Studio",
  "url": "https://example.com/",
  "telephone": "+1-555-000-0000",
  "address": {
    "@type": "PostalAddress",
    "addressLocality": "San Francisco",
    "addressCountry": "US"
  },
  "sameAs": []
}
</script>
```
