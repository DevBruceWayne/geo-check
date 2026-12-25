# Security Policy

## Reporting a Vulnerability
Please do not open a public GitHub issue for security vulnerabilities. Instead, report privately via **GitHub Security Advisories** on `https://github.com/DevBruceWayne/geo-check/security/advisories/new`.

We will acknowledge reports within 48 hours and work to ship a fix promptly.

## Security Model
- `geo-check` has **zero external runtime dependencies**.
- `geo-check indexnow` defaults to `dryRun: true` inside the MCP server so URLs are never submitted externally unless explicitly requested.
- `geo-check project --apply` never overwrites existing files or Next.js App Router `route.ts` handlers unless `--force` is explicitly passed.
- Local audits never transmit source code or secrets off the machine.
