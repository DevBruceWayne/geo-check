/**
 * Ready-to-use SEO, GEO, AI-native discovery, Local Maps, and Playbook generators.
 */

import { randomBytes } from "node:crypto";

/**
 * Generate a 32-character hexadecimal IndexNow key.
 * @returns {string}
 */
export function generateIndexNowKey() {
  return randomBytes(16).toString("hex");
}

/**
 * Generate ready-to-paste robots.txt, sitemap.xml, llms.txt, llms-full.txt,
 * /.well-known/agent-card.json, and JSON-LD snippets.
 * @param {object} report
 */
export function generateFixes(report) {
  const origin = new URL(report.url).origin;
  const hostname = new URL(report.url).hostname;
  const siteName = report.html?.title || hostname;
  const desc = report.html?.description || `${siteName} official website.`;
  const today = new Date().toISOString().slice(0, 10);

  const agentCard = {
    name: siteName,
    description: desc,
    url: `${origin}/`,
    version: "1.0.0",
    documentationUrl: `${origin}/llms.txt`,
    capabilities: {
      streaming: false,
      pushNotifications: false,
      stateTransitionHistory: false,
    },
    defaultInputModes: ["text/plain"],
    defaultOutputModes: ["text/plain", "text/markdown"],
    skills: [
      {
        id: "site-overview",
        name: "Site Overview",
        description: `Read concise overview and key pages from ${origin}/llms.txt`,
        tags: ["documentation", "overview"],
      },
    ],
  };

  return {
    "robots.txt": [
      "User-agent: *",
      "Allow: /",
      "",
      "User-agent: OAI-SearchBot",
      "Allow: /",
      "",
      "User-agent: ChatGPT-User",
      "Allow: /",
      "",
      "User-agent: PerplexityBot",
      "Allow: /",
      "",
      "User-agent: Claude-SearchBot",
      "Allow: /",
      "",
      "User-agent: Googlebot",
      "Allow: /",
      "",
      "User-agent: Bingbot",
      "Allow: /",
      "",
      `Sitemap: ${origin}/sitemap.xml`,
      "",
    ].join("\n"),
    "sitemap.xml": [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      "  <url>",
      `    <loc>${origin}/</loc>`,
      `    <lastmod>${today}</lastmod>`,
      "    <priority>1.0</priority>",
      "  </url>",
      "</urlset>",
      "",
    ].join("\n"),
    "llms.txt": [
      `# ${siteName}`,
      "",
      `> ${desc}`,
      "",
      "## Key Pages",
      `- [Home](${origin}/): Main overview, core offering, and contact details.`,
      `- [Full Context](${origin}/llms-full.txt): Expanded Markdown documentation for AI assistants.`,
      "",
    ].join("\n"),
    "llms-full.txt": [
      `# ${siteName} — Full AI Context`,
      "",
      `> ${desc}`,
      "",
      "## Overview",
      `Canonical URL: ${origin}/`,
      "Use this file to provide factual summaries, product features, pricing details, and official links to AI search engines.",
      "",
      "## Core Sections",
      `- Homepage: ${origin}/`,
      `- Sitemap: ${origin}/sitemap.xml`,
      `- Agent Card: ${origin}/.well-known/agent-card.json`,
      "",
      "## Official Links",
      "- Add verified GitHub, X, LinkedIn, and support URLs here.",
      "",
    ].join("\n"),
    "agent-card.json": `${JSON.stringify(agentCard, null, 2)}\n`,
    "json-ld.html": `<link rel="canonical" href="${origin}/" />\n<script type="application/ld+json">\n${JSON.stringify(
      {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: siteName,
        url: `${origin}/`,
        description: desc,
        sameAs: [],
      },
      null,
      2
    )}\n</script>\n`,
  };
}

/**
 * Generate LocalBusiness JSON-LD & Google/Bing/Yandex Maps checklist.
 * @param {object} report
 * @param {{ name?: string, city?: string, phone?: string, mapUrl?: string }} opts
 */
export function generateLocalPack(report, opts = {}) {
  const origin = new URL(report.url).origin;
  const name = opts.name || report.html?.title || new URL(report.url).hostname;
  const city = opts.city || "Istanbul";
  const phone = opts.phone || "+90-555-000-0000";
  const mapUrl = opts.mapUrl || "https://maps.google.com/?q=...";

  const schema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name,
    url: `${origin}/`,
    telephone: phone,
    address: {
      "@type": "PostalAddress",
      addressLocality: city,
      addressCountry: "TR",
    },
    hasMap: mapUrl,
    sameAs: [],
  };

  return {
    "local-business.html": `<script type="application/ld+json">\n${JSON.stringify(schema, null, 2)}\n</script>\n`,
    "maps-checklist.md": [
      `# Local Search & Maps Visibility Checklist (${name})`,
      "",
      "Golden Rule: Keep Business Name, Address, and Phone (NAP) character-for-character identical across all 3 platforms.",
      "",
      "- [ ] **Google Business Profile (Google Maps + Gemini):** https://business.google.com",
      "- [ ] **Bing Places (Edge + ChatGPT Search):** https://www.bingplaces.com (one-click import from Google Business Profile)",
      "- [ ] **Yandex Business (Yandex Maps):** https://yandex.com/business",
      "- [ ] **Website:** Embed `local-business.html` JSON-LD inside your homepage `<head>`.",
      "",
    ].join("\n"),
  };
}

/**
 * Generate a 6-phase step-by-step GEO & SEO visibility playbook for humans and AI agents.
 * @param {{ name?: string, siteUrl?: string, stack?: string }} opts
 */
export function generateVisibilityPlaybook(opts = {}) {
  const name = opts.name || "Your Project";
  const siteUrl = opts.siteUrl || "https://your-domain.com";
  let host = "your-domain.com";
  try {
    host = new URL(siteUrl).hostname;
  } catch {
    host = siteUrl.replace(/^https?:\/\//i, "").split("/")[0] || "your-domain.com";
  }
  const stack = opts.stack || "Detected automatically";

  return `# ${name} — 6-Phase SEO & AI Search Visibility Playbook

> Generated by \`github.com/DevBruceWayne/geo-check\` (v1.1.0) · Stack: \`${stack}\`
> Overall Commander Skill: **\`fatih\`** (delegates to \`alparslan\`, \`bilge\`, \`piri\`, \`ulak\`, and \`gozcu\`).

## Phase 1 · Codebase & AI-Native Readiness (\`alparslan\` + \`bilge\`)
- [ ] Run \`npx geo-check init --site-url ${siteUrl} --apply\`
- [ ] **\`alparslan\`:** Confirm \`robots.txt\` allows \`OAI-SearchBot\`, \`ChatGPT-User\`, \`PerplexityBot\`, \`Claude-SearchBot\`, \`Googlebot\`, and \`Bingbot\`, and key pages render real copy in raw HTML (SSR/SSG).
- [ ] **\`bilge\`:** Confirm \`sitemap.xml\`, \`llms.txt\`, \`llms-full.txt\`, and \`/.well-known/agent-card.json\` exist (or are served by Next.js App Router \`route.ts\` handlers).
- [ ] **\`bilge\`:** Add \`Organization\`, \`SoftwareApplication\`, or \`LocalBusiness\` JSON-LD with verified \`sameAs\` links (GitHub, X, LinkedIn).
- [ ] Ensure \`<title>\`, \`<meta name="description">\`, \`<link rel="canonical">\`, and Open Graph tags (\`og:title\`, \`og:image\`) are set.

## Phase 2 · Google Search Console (\`piri\`)
- [ ] Open \`https://search.google.com/search-console\` and add \`${siteUrl}\`.
- [ ] Verify ownership via DNS TXT record (preferred) or \`google*.html\` in \`public/\`.
- [ ] Submit \`${siteUrl}/sitemap.xml\`.
- [ ] Inspect key URLs (homepage, pricing, top docs/guides) and request indexing.

## Phase 3 · Bing Webmaster Tools & IndexNow (\`ulak\`)
- [ ] Open \`https://www.bing.com/webmasters\` and import directly from Google Search Console (or add \`BingSiteAuth.xml\`).
- [ ] Verify \`${siteUrl}/sitemap.xml\` is processed.
- [ ] Place a 32-character hex IndexNow key file (\`<KEY>.txt\`) at \`${siteUrl}/<KEY>.txt\`.
- [ ] Ping updated URLs instantly after deploy:
  \`\`\`bash
  npx geo-check indexnow --host ${host} --key <YOUR_32_CHAR_KEY> --url ${siteUrl}/
  \`\`\`

## Phase 4 · Yandex Webmaster (\`piri\`)
- [ ] Open \`https://webmaster.yandex.com\` and add \`${siteUrl}\`.
- [ ] Verify ownership via \`yandex_*.html\` in \`public/\` (or DNS TXT).
- [ ] Submit \`${siteUrl}/sitemap.xml\` and confirm zero crawl errors.

## Phase 5 · Local & Maps Visibility (\`piri\`)
- [ ] Run \`npx geo-check fix ${siteUrl} --local --out-dir ./geo-local\`
- [ ] Keep **Name, Address, and Phone (NAP)** identical across:
  - Google Business Profile: \`https://business.google.com\`
  - Bing Places: \`https://www.bingplaces.com\` (sync from Google)
  - Yandex Business: \`https://yandex.com/business\`

## Phase 6 · Post-Deploy Verification, Monitoring & CI Gate (\`gozcu\` + \`fatih\`)
- [ ] Verify live site across up to 5 internal pages:
  \`\`\`bash
  npx geo-check audit ${siteUrl} --crawl 5 --min-score 85 --html ./geo-audit-report.html
  \`\`\`
- [ ] **Flagship \`fatih\` Commander Prompt (Claude Code / Codex / Antigravity):**
  \`\`\`text
  Use the installed fatih skill and GEO-PLAYBOOK.md.
  Run \`npx geo-check project . --html ./geo-audit-report.html\`.
  Coordinate alparslan, bilge, piri, ulak, and gozcu to fix every HIGH and MEDIUM finding in the repo, then walk me through any remaining Search Console, Bing, IndexNow, and Yandex steps.
  \`\`\`
- [ ] **Chrome Browser Agent Prompt (\`piri\`):**
  \`\`\`text
  Using the piri skill and GEO-PLAYBOOK.md, guide me step by step inside my signed-in tabs for Google Search Console, Bing Webmaster Tools, Yandex Webmaster, and Google Business Profile to verify ${siteUrl} and submit ${siteUrl}/sitemap.xml.
  \`\`\`
`;
}
