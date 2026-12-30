---
name: piri
description: Maps, Local Search & Webmaster Cartography — sets up Google Search Console, Bing Webmaster Tools, Yandex Webmaster, Brave Search, and 7-platform 90-day Maps SEO (Google, Apple, Bing, Yandex, OSM, Foursquare, Waze).
---

# Piri — Maps, Local Search & Webmaster Cartography

## When to Use
- Verifying a domain in **Google Search Console**, **Bing Webmaster Tools**, **Yandex Webmaster**, or submitting to **Brave Search** (`https://search.brave.com/submit-url`).
- Submitting `sitemap.xml` and requesting indexing for priority URLs.
- Registering or ranking a business across all **7 map ecosystems**: Google Maps, Apple Business Connect, Bing Places, Yandex Maps, OpenStreetMap, Foursquare Places, and Waze.
- Generating a **90-day Local & Maps SEO playbook** and auditing a website's `LocalBusiness` JSON-LD / `hasMap` / Exact-NAP readiness.

## When NOT to Use
- Fixing `robots.txt` / SSR / WAF blocks (`alparslan`), authoring `llms.txt` or page schema templates (`bilge`), or automating IndexNow post-deploy pings (`ulak`).

## Workflow

1. **Generate 90-Day Maps Playbook, Local Pack & Audit**
   ```bash
   npx -y github:DevBruceWayne/geo-check maps "Acme Clinic" --city "Istanbul" --category "Dentist" --site-url https://example.com --phone "+90 212 000 00 00" --out-dir ./geo-maps
   npx -y github:DevBruceWayne/geo-check maps "Acme Clinic" --audit https://example.com --city "Istanbul"
   npx -y github:DevBruceWayne/geo-check project . --playbook --site-url https://example.com
   ```

2. **Verify All 4 Search Consoles & Independent Indexes**
   Follow `references/consoles-and-maps-runbook.md` step by step:
   - **Google Search Console:** Verify domain DNS TXT (or `google*.html`), submit `/sitemap.xml`, inspect priority URLs.
   - **Bing Webmaster Tools:** Import from GSC (or place `BingSiteAuth.xml` in `public/`) — powers Edge, Copilot, and ChatGPT Search.
   - **Yandex Webmaster:** Verify via `yandex_*.html` or DNS TXT, submit `/sitemap.xml`.
   - **Brave Search (Independent Index):** Submit canonical URLs at `https://search.brave.com/submit-url` (powers Brave Search and AI search APIs).

3. **Synchronize All 7 Map Ecosystems (Exact NAP Rule)**
   Ensure **Business Name, Address, and Phone (NAP)** match character-for-character across Google Business Profile, Apple Business Connect, Bing Places, Yandex Business, OpenStreetMap, Foursquare, and Waze, then embed `local-business-schema.html` JSON-LD with `hasMap` and execute the 30/60/90-day plan.

4. **Browser Safety Rule**
   Let the human sign in and solve any CAPTCHA or 2FA prompt directly; guide each form field and verification check clearly.

## References
- `references/consoles-and-maps-runbook.md` — Detailed step-by-step runbook for GSC, Bing Webmaster, Yandex Webmaster, Google/Bing/Yandex Maps, exact-NAP matrix, and browser-agent safety rules.

## Done Criteria
- Domain ownership verified and `/sitemap.xml` submitted across Google Search Console, Bing Webmaster Tools, and Yandex Webmaster, and canonical URL submitted to Brave Search (`https://search.brave.com/submit-url`).
- If local/regional, all 7 map ecosystems share identical NAP details, link to the canonical website URL, and `geo-check maps --audit` passes cleanly.
- Verification files (`BingSiteAuth.xml`, `yandex_*.html`, `google*.html`) are detected cleanly by `geo-check project .`.
