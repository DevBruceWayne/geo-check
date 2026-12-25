---
name: ulak
description: Instant Indexing & Live Signal Dispatch — generates IndexNow keys, dispatches instant Bing/Yandex/Copilot URL pings via geo-check indexnow, and wires --min-score CI/CD quality gates.
---

# Ulak — Instant Indexing & Live Signal Dispatch

Use `ulak` so every new page, product update, or fix reaches search engines and AI indexes immediately after deployment instead of waiting weeks for passive recrawls.

## Workflow

1. **Provision a 32-Character IndexNow Key**
   ```bash
   npx geo-check project . --apply --with-indexnow-key --site-url https://your-domain.com
   ```
   Confirm `https://your-domain.com/<KEY>.txt` serves the exact 32-character hex key string with `HTTP 200` after deploy.

2. **Preview & Dispatch Live IndexNow Pings**
   ```bash
   npx geo-check indexnow --host your-domain.com --key <KEY> --url https://your-domain.com/ --dry-run
   npx geo-check indexnow --host your-domain.com --key <KEY> --url https://your-domain.com/ --url https://your-domain.com/pricing
   ```
   Treat HTTP `200` or `202` as accepted.

3. **Wire CI/CD Visibility Gate**
   Add this post-deploy step to GitHub Actions (or your release pipeline):
   ```bash
   npx github:DevBruceWayne/geo-check audit https://your-domain.com --crawl 5 --min-score 85
   ```
   Exits with code `1` if any critical page drops below `85/100`.
