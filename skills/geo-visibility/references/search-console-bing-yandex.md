# Search Console, Bing, IndexNow, Yandex & Maps Reference

## 1. Google Search Console
- URL: https://search.google.com/search-console
- Prefer **Domain property** verification via DNS TXT record.
- Submit `https://your-domain.com/sitemap.xml`.
- Use **URL Inspection** on homepage, pricing, and highest-intent pages, then click **Request Indexing**.

## 2. Bing Webmaster Tools (Feeds Edge, Copilot & ChatGPT Search)
- URL: https://www.bing.com/webmasters
- Fast path: Use **Import from Google Search Console**.
- File fallback: Save `BingSiteAuth.xml` into `public/`.
- Confirm `sitemap.xml` shows status `Success`.

## 3. IndexNow (Instant Updates to Bing & Yandex)
1. Generate a 32-character hex key (or copy from `public/<key>.txt`).
2. Host the exact key string at `https://your-domain.com/<key>.txt`.
3. Submit changed URLs after deploy:
   ```bash
   npx -y github:DevBruceWayne/geo-check indexnow --host your-domain.com --key <KEY> --url https://your-domain.com/
   ```

## 4. Yandex Webmaster
- URL: https://webmaster.yandex.com
- Verify via `yandex_<id>.html` in `public/` or DNS TXT.
- Submit `https://your-domain.com/sitemap.xml`.

## 5. Local Maps Sync (Identical NAP Rule)
Keep **Business Name**, **Address**, and **Phone** character-for-character identical across:
- **Google Business Profile:** https://business.google.com
- **Bing Places:** https://www.bingplaces.com (import from Google)
- **Yandex Business:** https://yandex.com/business
