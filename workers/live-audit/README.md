# geo-check Live Audit Worker (Cloudflare Free Tier)

Zero-dependency edge API backing the interactive Playground **Live URL Scorer** and dynamic SVG score badges (`$0/month` on Cloudflare Workers free tier: 100,000 requests/day).

## Endpoints
- `GET /api/health` — Service status & version
- `GET /api/audit?url=https://example.com` — 6-category SEO & GEO JSON audit (CORS enabled, 5-min cache)
- `GET /api/badge?url=https://example.com&label=GEO+Score` — Dynamic SVG score badge

## Security
- Strict SSRF guard blocks `localhost`, `.local`, `.internal`, private IPv4/IPv6 ranges, and non-HTTP schemes.

## Deploy in 1 Command
```bash
cd workers/live-audit
npx wrangler login
npx wrangler deploy
```

Then paste the deployed `https://geo-check-live-audit.<your-subdomain>.workers.dev` URL into the Playground **Live URL Scorer** tab.
