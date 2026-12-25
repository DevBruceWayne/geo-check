---
name: piri
description: Maps, Local Search & Webmaster Cartography — sets up Google Search Console, Bing Webmaster Tools, Yandex Webmaster, and exact-NAP Google Business Profile, Bing Places, and Yandex Business listings.
---

# Piri — Maps, Local Search & Webmaster Cartography

Use `piri` to map your website and business identity accurately across every major search console and map ecosystem.

## Workflow

1. **Generate the Local Pack & Playbook**
   ```bash
   npx geo-check fix https://your-domain.com --local --out-dir ./geo-local
   npx geo-check project . --playbook --site-url https://your-domain.com
   ```

2. **Verify Search Engine Consoles**
   Read `../geo-visibility/references/search-console-bing-yandex.md` and complete:
   - **Google Search Console** (`https://search.google.com/search-console`): Verify domain DNS TXT, submit `/sitemap.xml`, inspect priority URLs.
   - **Bing Webmaster Tools** (`https://www.bing.com/webmasters`): Import from GSC (or upload `BingSiteAuth.xml`) — feeds Edge, Copilot, and ChatGPT Search.
   - **Yandex Webmaster** (`https://webmaster.yandex.com`): Verify via `yandex_*.html` or DNS TXT, submit `/sitemap.xml`.

3. **Sync Local Maps with Identical NAP**
   Keep **Business Name, Address, and Phone (NAP)** character-for-character identical across:
   - **Google Business Profile (Google Maps + Gemini):** `https://business.google.com`
   - **Bing Places (Edge + ChatGPT Search):** `https://www.bingplaces.com` (one-click import from Google)
   - **Yandex Business (Yandex Maps):** `https://yandex.com/business`
   Embed the generated `local-business.html` JSON-LD snippet in the homepage `<head>` and link `hasMap`.
