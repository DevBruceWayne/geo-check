# CLAUDE.md

See [AGENTS.md](./AGENTS.md) for the full command reference, MCP tools, specialist skill routing, and repository conventions.

## Quick Rules for Claude Code
1. Zero external dependencies — use built-in Node.js >= 18 modules only.
2. Run `node --test` and `node ./bin/geo-check.js skills validate` before finalizing any change.
3. For SEO/GEO execution tasks on a user's site, start with the flagship `fatih` skill in `skills/fatih/SKILL.md` or call the MCP tools via `npx -y github:DevBruceWayne/geo-check mcp`.
4. All skills must pass `skills validate` with zero `../` cross-skill links.
