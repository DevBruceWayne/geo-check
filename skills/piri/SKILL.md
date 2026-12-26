---
name: piri
description: Maps, Local Search & Webmaster Cartography — sets up Google Search Console, Bing Webmaster Tools, Yandex Webmaster, Brave Search independent index, and exact-NAP Google Business Profile, Bing Places, and Yandex Business listings.
---

# Piri — Maps, Local Search & Webmaster Cartography

## When to Use
- Verifying a domain in **Google Search Console**, **Bing Webmaster Tools**, **Yandex Webmaster**, or submitting to **Brave Search** (`https://search.brave.com/submit-url`).
- Submitting `sitemap.xml` and requesting indexing for priority URLs.
- Registering or aligning a business across **Google Maps (Google Business Profile)**, **Bing Places**, and **Yandex Business (Yandex Maps)**.

## When NOT to Use
- Fixing `robots.txt` / SSR / WAF blocks (`alparslan`), authoring `llms.txt` or page schema templates (`bilge`), or automating IndexNow post-deploy pings (`ulak`).

## Workflow

1. **Generate Local Pack & Playbook**
   ```bash
   npx geo-check fix https://example.com --local --out-dir ./geo-local
   npx geo-check project . --playbook --site-url https://example.com
   ```

2. **Verify All 4 Search Consoles & Independent Indexes**
   Follow `references/consoles-and-maps-runbook.md` step by step:
   - **Google Search Console:** Verify domain DNS TXT (or `google*.html`), submit `/sitemap.xml`, inspect priority URLs.
   - **Bing Webmaster Tools:** Import from GSC (or place `BingSiteAuth.xml` in `public/`) — powers Edge, Copilot, and ChatGPT Search.
   - **Yandex Webmaster:** Verify via `yandex_*.html` or DNS TXT, submit `/sitemap.xml`.
   - **Brave Search (Independent Index):** Submit canonical URLs at `https://search.brave.com/submit-url` (powers Brave Search and AI search APIs).

3. **Synchronize Local Maps Listings (Exact NAP Rule)**
   Ensure **Business Name, Address, and Phone (NAP)** match character-for-character across Google Business Profile, Bing Places, and Yandex Business, then embed `local-business.html` JSON-LD with `hasMap`.

4. **Browser Safety Rule**
   Let the human sign in and solve any CAPTCHA or 2FA prompt directly; guide each form field and verification check clearly.

## References
- `references/consoles-and-maps-runbook.md` — Detailed step-by-step runbook for GSC, Bing Webmaster, Yandex Webmaster, Google/Bing/Yandex Maps, exact-NAP matrix, and browser-agent safety rules.

## Done Criteria
- Domain ownership verified and `/sitemap.xml` submitted across Google Search Console, Bing Webmaster Tools, and Yandex Webmaster, and canonical URL submitted to Brave Search (`https://search.brave.com/submit-url`).
- If local/regional, Google Business Profile, Bing Places, and Yandex Business share identical NAP details and link to the canonical website URL.
- Verification files (`BingSiteAuth.xml`, `yandex_*.html`, `google*.html`) are detected cleanly by `geo-check project .`.
