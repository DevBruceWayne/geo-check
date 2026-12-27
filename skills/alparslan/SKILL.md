---
name: alparslan
description: Crawler Gatekeeper & Technical Breakthrough — opens robots.txt for 10 search/AI bots, resolves Cloudflare/WAF 403 blocks, converts client-side SPA shells to SSR/SSG HTML, and fixes canonical or noindex traps.
---

# Alparslan — Crawler Gatekeeper & Technical Breakthrough

## When to Use
- Any search or AI crawler (`OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`, `Googlebot`, `Bingbot`) is blocked in `robots.txt` or returns `HTTP 403` / `5xx`.
- Raw HTML returns an empty SPA shell (`<div id="root"></div>`, `< 40` visible words).
- Pages carry accidental `noindex`, missing `<h1>`, or wrong/missing `<link rel="canonical">`.

## When NOT to Use
- Creating `llms.txt` / JSON-LD / FAQ copy (`bilge`), registering webmaster consoles or Maps (`piri`), or IndexNow pings (`ulak`).

## Workflow

1. **Diagnose Bot Access, Raw HTML & Page Vitals**
   ```bash
   npx -y github:DevBruceWayne/geo-check audit https://example.com --json
   npx -y github:DevBruceWayne/geo-check vitals https://example.com --json
   npx -y github:DevBruceWayne/geo-check project . --lang en
   ```
   Inspect `aiFetchStatus`, `perplexityFetchStatus`, `claudeFetchStatus`, `robots.bots`, `html.ssrReadable`, `platforms`, `blockingScripts`, and `ttfbMs`.

2. **Open `robots.txt` Properly**
   Apply the exact framework recipe in `references/framework-ssr-waf.md`. Explicitly allow `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Claude-SearchBot`, `Googlebot`, and `Bingbot` with `Allow: /` and include `Sitemap: https://example.com/sitemap.xml`. Never duplicate static `public/robots.txt` if Next.js already serves `app/robots.ts` or `app/robots.txt/route.ts`.

3. **Resolve WAF / Cloudflare `403` Blocks**
   Follow the Cloudflare / reverse-proxy allowlist guidance in `references/framework-ssr-waf.md` and confirm live `HTTP 200` responses with `curl -I -A "OAI-SearchBot"`.

4. **Fix Client-Side Rendering & Indexability Traps**
   Enable SSR/SSG or build-time pre-rendering for public marketing, pricing, and docs routes. Ensure every public page has `<title>`, `<meta name="description">`, one `<h1>`, a valid canonical URL, and no accidental `noindex`.

## References
- `references/framework-ssr-waf.md` — Concrete recipes for Next.js App Router, Astro, Vite SPA pre-rendering, WordPress, Shopify, Cloudflare WAF rules, and `curl` diagnostics.

## Done Criteria
- `OAI-SearchBot`, `PerplexityBot`, and `Claude-SearchBot` all return `HTTP 200`.
- `robots.txt` allows all core search crawlers and declares `Sitemap:`.
- Raw HTML for key routes passes `ssrReadable: true` (`>= 40` visible words) with zero accidental `noindex` tags.
- `vitals` reports zero render-blocking `<head>` scripts, explicit image `width/height` dimensions, and HTTPS/compression enabled.
