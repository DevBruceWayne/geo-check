---
name: alparslan
description: Crawler Gatekeeper & Technical Breakthrough — opens robots.txt for 10 search/AI bots, resolves Cloudflare/WAF 403 blocks, converts client-side SPA shells to SSR/SSG HTML, and fixes canonical or noindex traps.
---

# Alparslan — Crawler Gatekeeper & Technical Breakthrough

Use `alparslan` whenever search engines or AI crawlers cannot open, read, or index your site cleanly.

## Workflow

1. **Test Live Bot Access & Raw HTML**
   ```bash
   npx geo-check audit https://your-domain.com --json
   ```
   Inspect `aiFetchStatus` (`OAI-SearchBot`), `perplexityFetchStatus` (`PerplexityBot`), `claudeFetchStatus` (`Claude-SearchBot`), `robots.bots`, and `html.ssrReadable`.

2. **Open `robots.txt` for Search & AI Discovery**
   - Explicitly allow `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Claude-SearchBot`, `Googlebot`, and `Bingbot` with `Allow: /`.
   - Keep `Sitemap: https://your-domain.com/sitemap.xml` at the bottom.
   - On Next.js App Router projects, update the existing `app/robots.ts` or `app/robots.txt/route.ts` instead of duplicating `public/robots.txt`.

3. **Break Through WAF / Cloudflare `403` Blocks**
   - If any live search bot returns `HTTP 403`, add a WAF / Bot Fight Mode skip rule allowing verified `OAI-SearchBot`, `PerplexityBot`, and `Claude-SearchBot` traffic.
   - Re-verify with `npx geo-check audit https://your-domain.com` until all return `HTTP 200`.

4. **Eliminate Empty SPA Shells (No-JS Readability)**
   - If raw HTML contains `<div id="root"></div>` with `< 40` visible words, enable SSR/SSG or build-time pre-rendering (Next.js App Router, Astro, Nuxt, or Vite pre-render) for landing, pricing, and docs routes.
   - Verify every indexable page has one clear `<h1>`, a valid `<link rel="canonical">`, and no accidental `noindex`.
