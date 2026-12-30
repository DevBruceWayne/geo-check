# Alparslan — Framework SSR, `robots.txt` & Cloudflare WAF Recipes

## 1. Live `curl` Diagnostics
```bash
# Test crawler HTTP status codes (expect 200, never 403/503)
curl -I -A "OAI-SearchBot/1.0" https://example.com/
curl -I -A "PerplexityBot/1.0" https://example.com/
curl -I -A "Claude-SearchBot/1.0" https://example.com/

# Confirm primary headline appears in raw HTML (no JS execution)
curl -s https://example.com/ | grep -i "<h1"
```

## 2. Next.js App Router (`app/robots.ts` & `app/sitemap.ts`)
```ts
// app/robots.ts
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/" },
      { userAgent: "OAI-SearchBot", allow: "/" },
      { userAgent: "ChatGPT-User", allow: "/" },
      { userAgent: "PerplexityBot", allow: "/" },
      { userAgent: "Claude-SearchBot", allow: "/" },
      { userAgent: "Googlebot", allow: "/" },
      { userAgent: "Bingbot", allow: "/" },
    ],
    sitemap: "https://example.com/sitemap.xml",
  };
}
```
> If your project already uses `app/robots.txt/route.ts` or `app/sitemap.xml/route.ts`, edit that route handler directly instead of adding a competing file inside `public/`.

## 3. Astro & Static HTML
- Place `robots.txt` and `sitemap.xml` inside `public/`.
- Astro ships zero client JS by default — keep primary copy, headings, and pricing inside `.astro` markup.
- On GitHub Pages, add an empty `.nojekyll` file at repo root so dot-prefixed paths like `.well-known/` are served.

## 4. Vite / React Client-Side SPA
If `index.html` only renders `<div id="root"></div>`, AI crawlers that skip JS see zero content:
- Move marketing/landing/pricing/docs routes to **Next.js App Router** or **Astro** (recommended), OR
- Pre-render static HTML at build time (`vite-plugin-prerender` / `react-snap` / static route generation) so `<title>`, `<h1>`, and core paragraphs exist inside the served HTML.

## 5. WordPress & Shopify
- **WordPress:** Disable "Discourage search engines from indexing this site" under Settings -> Reading. Allow AI search bots in Yoast/RankMath `robots.txt` editor.
- **Shopify:** Customize `robots.txt.liquid` only when needed; ensure product titles, descriptions, and structured data render server-side.

## 6. Cloudflare WAF / Bot Fight Mode Allowlist
When `OAI-SearchBot`, `PerplexityBot`, or `Claude-SearchBot` returns `HTTP 403`:
1. Open Cloudflare Dashboard -> **Security -> WAF -> Custom rules**.
2. Add a rule matching `(http.user_agent contains "OAI-SearchBot") or (http.user_agent contains "PerplexityBot") or (http.user_agent contains "Claude-SearchBot")`.
3. Pair with verified bot status where available (`cf.client.bot`) and action **Skip** (Bot Fight Mode / Managed Challenge / Rate Limiting as appropriate for your security posture).
4. Re-run `npx -y github:DevBruceWayne/geo-check audit https://example.com` and confirm HTTP `200`.
