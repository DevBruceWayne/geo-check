---
name: ulak
description: Instant Indexing & Live Signal Dispatch — generates IndexNow keys, dispatches instant Bing/Yandex/Copilot URL pings via geo-check indexnow, and wires --min-score CI/CD quality gates.
---

# Ulak — Instant Indexing & Live Signal Dispatch

## When to Use
- Launching new pages or shipping major updates that need fast indexing in Bing, Edge Copilot, ChatGPT Search (via Bing index), and Yandex.
- Setting up a 32-character hex IndexNow key file in a project.
- Wiring automated post-deploy SEO/GEO regression gates into GitHub Actions or CI/CD.

## When NOT to Use
- Initial console ownership verification or Maps listings (`piri`), SSR/WAF debugging (`alparslan`), or weekly analytics reporting (`gozcu`).

## Workflow

1. **Provision & Verify IndexNow Key**
   ```bash
   npx -y github:DevBruceWayne/geo-check project . --apply --with-indexnow-key --site-url https://example.com
   ```
   After deployment, confirm the key file resolves with `HTTP 200` and exact matching body using `curl -s https://example.com/<KEY>.txt`.

2. **Dry-Run & Dispatch IndexNow Ping**
   ```bash
   npx -y github:DevBruceWayne/geo-check indexnow --host example.com --key <KEY> --url https://example.com/ --dry-run
   npx -y github:DevBruceWayne/geo-check indexnow --host example.com --key <KEY> --url https://example.com/ --url https://example.com/pricing
   ```
   Follow status code troubleshooting in `references/indexnow-ci-gate.md` (`200`/`202` accepted, `403` key mismatch, `422` invalid URL/host).

3. **Add Post-Deploy CI/CD Quality Gate**
   Drop the workflow snippet from `references/indexnow-ci-gate.md` into `.github/workflows/geo-gate.yml` so deployments fail when score falls below `--min-score 85`.

## References
- `references/indexnow-ci-gate.md` — IndexNow key hosting rules, HTTP response troubleshooting (`200`/`202`/`403`/`422`), and ready-to-paste GitHub Actions CI gate workflow.

## Done Criteria
- IndexNow key file serves `HTTP 200` with exact 32-char hex string.
- Live `geo-check indexnow` returns HTTP `200` or `202` (or dry-run payload validates cleanly pre-deploy).
- CI workflow enforces `geo-check audit <url> --crawl 5 --min-score 85`.
