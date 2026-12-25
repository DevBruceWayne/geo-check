# Contributing to `geo-check`

Thank you for helping improve open-source SEO & AI search visibility.

## Core Principles
1. **Zero external runtime dependencies** — use built-in Node.js >= 18 modules only.
2. **Self-contained agent skills** — every folder under `skills/<name>/` must keep its own `references/*.md` with zero `../` cross-skill links.
3. **No fabricated data or private leaks** — never commit API keys, credentials, or private project data.

## Local Development
```bash
node --test
node ./bin/geo-check.js skills validate
node ./bin/geo-check.js project ./examples/nextjs-app-router --min-score 100
```

## Pull Request Checklist
- [ ] Unit tests added or updated under `tests/`.
- [ ] `node --test` passes with zero failures.
- [ ] `node ./bin/geo-check.js skills validate` passes (if touching `skills/`).
- [ ] Zero external dependencies added to `package.json`.
