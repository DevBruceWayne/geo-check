# Ulak — IndexNow Dispatch & CI/CD Quality Gate

## 1. Key File Setup & Verification
```bash
# Generate and write public/<32-char-hex>.txt safely
npx -y github:DevBruceWayne/geo-check project . --apply --with-indexnow-key --site-url https://example.com

# After deploy, verify exact key text is served with HTTP 200
curl -sI https://example.com/<KEY>.txt
curl -s https://example.com/<KEY>.txt
```

## 2. Submitting URLs via `geo-check indexnow`
```bash
# Validate payload locally first (zero network call)
npx -y github:DevBruceWayne/geo-check indexnow --host example.com --key <KEY> --url https://example.com/ --dry-run

# Live POST to https://api.indexnow.org/indexnow
npx -y github:DevBruceWayne/geo-check indexnow \
  --host example.com \
  --key <KEY> \
  --url https://example.com/ \
  --url https://example.com/pricing
```

## 3. HTTP Status Troubleshooting
| Status | Meaning | Action |
| --- | --- | --- |
| `200` | Accepted & key verified | Done. |
| `202` | Received; key verification queued | Confirm `https://example.com/<KEY>.txt` returns `200` publicly. |
| `400` | Invalid JSON or malformed request | Run with `--dry-run` to inspect payload. |
| `403` | Key not valid or file body mismatch | Confirm exact 32-char hex string inside `<KEY>.txt` with no extra HTML/redirect. |
| `422` | URL does not belong to `host` | Ensure every `--url` shares the exact same hostname as `--host`. |
| `429` | Too many requests | Batch changed URLs once per deploy instead of tight loops. |

## 4. Drop-In GitHub Actions CI Gate (`.github/workflows/geo-gate.yml`)
```yaml
name: GEO Visibility Gate

on:
  workflow_dispatch:
  schedule:
    - cron: "0 9 * * 1"

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/setup-node@v4
        with:
          node-version: "22"
      - name: Verify live SEO & GEO score
        run: npx --yes github:DevBruceWayne/geo-check audit https://example.com --crawl 5 --min-score 85
```
