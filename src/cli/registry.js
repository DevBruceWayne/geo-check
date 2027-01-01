// Keep command metadata independent of the engines. Skill validation uses it too.
export const commands = Object.freeze({
  init: {
    load: async () => (await import("./commands/project.js")).init,
    usage: "[dir] [--site-url <url>] [--apply] [--skill <names>] [--html <file>] [--lang en|tr]",
    description: "Install the 9-skill Turkish heritage visibility suite + geo-visibility router into .claude/skills and .agents/skills.",
  },
  crawl: {
    load: async () => (await import("./commands/analysis.js")).crawl,
    usage: "<url> [--max-pages <n>] [--concurrency <n>] [--html <file>] [--md] [--json] [--min-score <n>] [--lang en|tr]",
    description: "Crawl same-origin pages for broken links, redirect chains, duplicate titles/descriptions, canonical & noindex traps.",
  },
  schema: {
    load: async () => (await import("./commands/analysis.js")).schema,
    usage: "<url-or-file> [--json] [--md] [--min-score <n>] [--lang en|tr]",
    description: "Validate JSON-LD Schema.org entities (including @graph) against Google Rich Results required/recommended fields.",
  },
  vitals: {
    load: async () => (await import("./commands/analysis.js")).vitals,
    usage: "<url-or-file> [--json] [--md] [--min-score <n>] [--lang en|tr]",
    description: "Audit TTFB, HTML payload budget, compression, render-blocking head scripts, CLS image dimensions, DOM size & security headers.",
  },
  keywords: {
    load: async () => (await import("./commands/analysis.js")).keywords,
    usage: "<url-or-file> [--json] [--md] [--min-score <n>] [--lang en|tr]",
    description: "Extract weighted keywords, 2-3 word phrases, Title-H1-Body alignment, and 6 AI-citable question headings.",
  },
  eeat: {
    load: async () => (await import("./commands/analysis.js")).eeat,
    usage: "<url-or-file> [--json] [--md] [--min-score <n>] [--lang en|tr]",
    description: "Audit Google E-E-A-T trust signals, WebMCP APIs, and agentic browsing readiness (100 pts).",
  },
  links: {
    load: async () => (await import("./commands/analysis.js")).links,
    usage: "<url-or-dir> [--money /pricing,/demo] [--gsc ./gsc.csv] [--min-similarity <0-1>] [--max-pages <n>] [--html <file>] [--md] [--json] [--min-score <n>] [--lang en|tr]",
    description: "Build a 3-tier internal link architecture (TF-IDF cosine similarity, downward leakage alerts, Tier-2 backlink targets).",
  },
  maps: {
    load: async () => (await import("./commands/visibility.js")).maps,
    usage: "<businessName|url> [--name <name>] [--city <c>] [--category <cat>] [--site-url <url>] [--phone <p>] [--address <a>] [--competitors <a,b,c>] [--audit <url|file>] [--out-dir <dir>] [--html <file>] [--md] [--json] [--min-score <n>] [--lang en|tr]",
    description: "Build a 7-platform, 90-day Local & Maps SEO playbook (Google, Apple, Bing, Yandex, OSM, Foursquare, Waze) and audit local site signals.",
  },
  presence: {
    load: async () => (await import("./commands/visibility.js")).presence,
    usage: "[url] [--name <brand>] [--city <c>] [--category <cat>] [--type auto|saas|local|oss] [--offline] [--html <file>] [--md] [--json] [--min-score <n>] [--lang en|tr]",
    description: "Cross-platform Omni-Presence Visibility Matrix across Search (Google, Bing, Brave, Yandex, DDG), Maps (6), Knowledge Graph (Wikidata), and AI Engines (ChatGPT, Perplexity, Claude, Gemini).",
  },
  pseo: {
    load: async () => (await import("./commands/content.js")).pseo,
    usage: "--file <data.csv|json> [--site-url <url>] [--brand <name>] [--template city-service|comparison|directory] [--format html|mdx] [--base-path </guides>] [--max-similarity <0-1>] [--out-dir <dir>] [--md] [--json] [--lang en|tr]",
    description: "Generate duplicate-safe Programmatic SEO pages with @graph JSON-LD (WebPage + FAQPage + BreadcrumbList), Jaccard similarity guard, thin-content warnings, sitemap-pseo.xml, and hub index.",
  },
  doctor: {
    load: async () => (await import("./commands/doctor.js")).doctor,
    usage: "[--json] [--lang en|tr]",
    description: "Verify Node.js runtime, bundled skill suite integrity, MCP tools, official specs, and optional BYOK API keys.",
  },
  blog: {
    load: async () => (await import("./commands/content.js")).blog,
    usage: "[dir] [--site-url <url>] [--audience <text>] [--write-drafts <outDir>] [--lint] [--cannibalize] [--stale-days <n>] [--autolink] [--apply] [--md] [--json] [--lang en|tr]",
    description: "Read the codebase to build a 12-article 4-cluster blog blueprint, scaffold MDX drafts, lint, detect cannibalization, or inject internal links.",
  },
  backlinks: {
    load: async () => (await import("./commands/content.js")).backlinks,
    usage: "[dir] [--site-url <url>] [--out-dir <dir>] [--broken <url>] [--verify <domain> --url <src...>|--file <urls.txt>] [--md] [--json] [--lang en|tr]",
    description: "Analyze internal link graph, build a 26-channel directory plan, find broken outbound links, or verify live dofollow/nofollow backlinks.",
  },
  cite: {
    load: async () => (await import("./commands/citations.js")).cite,
    usage: "<brand> [--site-url <url>] [--category <cat>] [--provider auto|perplexity|openai] [--dry-run] [--json] [--lang en|tr]",
    description: "Check real brand mentions and source citations across AI engines (BYOK API key, graceful dry-run fallback).",
  },
  rules: {
    load: async () => (await import("./commands/setup.js")).rules,
    usage: "[list|export] [dir] [--target all|claude|cursor|codex] [--force] [--json] [--lang en|tr]",
    description: "List the 7 official primary SEO/AI specs & 18 traceable rules, or export rule files to Claude Code, Cursor & Codex.",
  },
  serve: {
    load: async () => (await import("./commands/serve.js")).serve,
    usage: "[--port <n>] [dir]",
    description: "Launch the zero-dependency local web studio dashboard at http://127.0.0.1:4321.",
  },
  audit: {
    load: async () => (await import("./commands/audit.js")).audit,
    usage: "[url...] [--crawl <n>] [--html <file>] [--md] [--json] [--sarif] [--min-score <n>] [--diff] [--save-history] [--lang en|tr]",
    description: "Audit one or more live URLs across 6 categories (100 pts) with soft-404, X-Robots-Tag, and sitemap XML checks.",
  },
  compare: {
    load: async () => (await import("./commands/comparison.js")).compare,
    usage: "<primaryUrl> <competitorUrl> [--html <file>] [--md] [--json] [--lang en|tr]",
    description: "Compare two live URLs side by side and highlight actionable SEO & GEO gaps.",
  },
  batch: {
    load: async () => (await import("./commands/comparison.js")).batch,
    usage: "[url...] [--file <urls.txt>] [--concurrency <n>] [--html <file>] [--md] [--json] [--min-score <n>] [--lang en|tr]",
    description: "Audit multiple live URLs in parallel and output a ranked SEO & GEO leaderboard.",
  },
  badge: {
    load: async () => (await import("./commands/project.js")).badge,
    usage: "<url-or-dir> [--project] [--out <file.svg>] [--label <text>] [--lang en|tr]",
    description: "Generate a zero-dependency SVG score badge and Markdown embed snippet.",
  },
  project: {
    load: async () => (await import("./commands/project.js")).project,
    usage: "[dir] [--apply] [--with-indexnow-key] [--site-url <url>] [--html <file>] [--playbook] [--init-script] [--json] [--sarif] [--min-score <n>] [--diff] [--save-history] [--lang en|tr]",
    description: "Scan a local codebase or monorepo (Next.js App Router, Astro, Vite SPA, Static HTML).",
  },
  fix: {
    load: async () => (await import("./commands/audit.js")).audit,
    usage: "<url> [--framework static|next|astro|nuxt|sveltekit|wordpress] [--policy open|search-only] [--local] [--out-dir <dir>]",
    description: "Generate robots.txt, sitemap.xml, llms.txt, llms-full.txt, agent-card.json, JSON-LD & Maps checklist.",
  },
  prompts: {
    load: async () => (await import("./commands/citations.js")).prompts,
    usage: "<brand> [--site-url <url>] [--category <cat>] [--json] [--lang en|tr]",
    description: "Generate an 8-prompt buyer-intent AI citation test pack (ChatGPT, Perplexity, Claude, AI Overviews).",
  },
  indexnow: {
    load: async () => (await import("./commands/indexnow.js")).indexnow,
    usage: "--host <host> --key <key> --url <url...> [--key-location <url>] [--dry-run]",
    description: "Ping IndexNow (Bing, Yandex, Copilot) for instant URL indexing.",
  },
  skills: {
    load: async () => (await import("./commands/setup.js")).skills,
    usage: "[list|install|validate] [dir] [--skill <names>] [--force] [--json] [--lang en|tr]",
    description: "List, install, or mechanically validate bundled SEO & AI Visibility agent skills.",
  },
  mcp: {
    load: async () => (await import("../mcp.js")).startMcpServer,
    usage: "",
    description: "Start the zero-dependency native stdio MCP server for Claude Desktop, Cursor, Codex, and Claude Code.",
  },
});

export function isCommand(name) {
  return Object.hasOwn(commands, name);
}
