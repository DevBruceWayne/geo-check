/**
 * Ready-to-use SEO, GEO, AI-native discovery, Local Maps, and Playbook generators.
 */

import { randomBytes } from "node:crypto";
import { VERSION } from "./version.js";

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
 * @param {{ policy?: "open" | "search-only" }} [opts]
 */
export function generateFixes(report, opts = {}) {
  const origin = new URL(report.url).origin;
  const hostname = new URL(report.url).hostname;
  const siteName = report.html?.title || hostname;
  const desc = report.html?.description || `${siteName} official website.`;
  const today = new Date().toISOString().slice(0, 10);
  const policy = opts.policy === "search-only" ? "search-only" : "open";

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

  const trainingRules =
    policy === "search-only"
      ? [
          "# Block AI model training crawlers while keeping live AI search open",
          "User-agent: GPTBot",
          "Disallow: /",
          "",
          "User-agent: ClaudeBot",
          "Disallow: /",
          "",
          "User-agent: Google-Extended",
          "Disallow: /",
          "",
          "User-agent: Applebot-Extended",
          "Disallow: /",
          "",
          "User-agent: CCBot",
          "Disallow: /",
          "",
          "User-agent: Bytespider",
          "Disallow: /",
          "",
        ]
      : [];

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
      ...trainingRules,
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

> Generated by \`github.com/DevBruceWayne/geo-check\` (v${VERSION}) · Stack: \`${stack}\`
> Overall Commander Skill: **\`fatih\`** (delegates to \`alparslan\`, \`bilge\`, \`piri\`, \`ulak\`, and \`gozcu\`).

## Phase 1 · Codebase & AI-Native Readiness (\`alparslan\` + \`bilge\`)
- [ ] Run \`npx -y github:DevBruceWayne/geo-check init --site-url ${siteUrl} --apply\`
- [ ] **\`alparslan\`:** Confirm \`robots.txt\` allows \`OAI-SearchBot\`, \`ChatGPT-User\`, \`PerplexityBot\`, \`Claude-SearchBot\`, \`Googlebot\`, and \`Bingbot\`, and key pages render real copy in raw HTML (SSR/SSG).
- [ ] **\`bilge\`:** Confirm \`sitemap.xml\`, \`llms.txt\`, \`llms-full.txt\`, and \`/.well-known/agent-card.json\` exist (or are served by Next.js App Router \`route.ts\` handlers).
- [ ] **\`bilge\`:** Add \`Organization\`, \`SoftwareApplication\`, or \`LocalBusiness\` JSON-LD with verified \`sameAs\` links (GitHub, X, LinkedIn).
- [ ] Ensure \`<title>\`, \`<meta name="description">\`, \`<link rel="canonical">\`, and Open Graph tags (\`og:title\`, \`og:image\`) are set.

## Phase 2 · Google Search Console (\`piri\`)
- [ ] Open \`https://search.google.com/search-console\` and add \`${siteUrl}\`.
- [ ] Verify ownership via DNS TXT record (preferred) or \`google*.html\` in \`public/\`.
- [ ] Submit \`${siteUrl}/sitemap.xml\`.
- [ ] Inspect key URLs (homepage, pricing, top docs/guides), request indexing, and monitor **AI Overviews & AI Mode** impressions in Performance.

## Phase 3 · Bing Webmaster Tools & IndexNow (\`ulak\`)
- [ ] Open \`https://www.bing.com/webmasters\` and import directly from Google Search Console (or add \`BingSiteAuth.xml\`).
- [ ] Verify \`${siteUrl}/sitemap.xml\` is processed and monitor the **AI Performance** report to see which pages Copilot cites.
- [ ] Place a 32-character hex IndexNow key file (\`<KEY>.txt\`) at \`${siteUrl}/<KEY>.txt\`.
- [ ] Ping updated URLs instantly after deploy:
  \`\`\`bash
  npx -y github:DevBruceWayne/geo-check indexnow --host ${host} --key <YOUR_32_CHAR_KEY> --url ${siteUrl}/
  \`\`\`

## Phase 4 · Yandex Webmaster & Brave Search Independent Index (\`piri\`)
- [ ] Open \`https://webmaster.yandex.com\` and add \`${siteUrl}\`.
- [ ] Verify ownership via \`yandex_*.html\` in \`public/\` (or DNS TXT).
- [ ] Submit \`${siteUrl}/sitemap.xml\` and confirm zero crawl errors.
- [ ] Open \`https://search.brave.com/submit-url\` and submit \`${siteUrl}/\` (Brave runs an independent index feeding Brave Search and AI search APIs).

## Phase 5 · Local & Maps Visibility (\`piri\`)
- [ ] Run \`npx -y github:DevBruceWayne/geo-check fix ${siteUrl} --local --out-dir ./geo-local\`
- [ ] Keep **Name, Address, and Phone (NAP)** identical across:
  - Google Business Profile: \`https://business.google.com\`
  - Bing Places: \`https://www.bingplaces.com\` (sync from Google)
  - Yandex Business: \`https://yandex.com/business\`

## Phase 6 · Post-Deploy Verification, $0 First-Party Stack & CI Gate (\`gozcu\` + \`fatih\`)
- [ ] **$0 First-Party SEO & AI Team (Recommended Order Before Paid Suites):**
  1. **Google Search Console** (\`https://search.google.com/search-console\`) — clicks, rankings, AI Overviews & AI Mode impressions.
  2. **Bing Webmaster Tools** (\`https://www.bing.com/webmasters\`) — IndexNow & AI Performance (pages Copilot cites).
  3. **Microsoft Clarity** (\`https://clarity.microsoft.com\`) — free heatmaps, session replays & **AI bot visit tracking**.
  4. **PageSpeed Insights & Rich Results Test** (\`https://pagespeed.web.dev\`, \`https://search.google.com/test/rich-results\`) — Core Web Vitals & JSON-LD validation (or run \`geo-check vitals\` and \`geo-check schema\`).
  5. **Google Analytics 4** (\`https://analytics.google.com\`) — track lead-generating pages and an \`AI Assistant\` referral channel.
  6. **Google Business Profile, Google Trends & Keyword Planner** — local Maps presence, rising demand peaks, and first-party search volumes.
  7. **\`geo-check\` (CLI & 19-Tool MCP)** — 10-bot audits, \`llms.txt\`, competitor \`compare\`, and 3-tier internal \`links\`.
- [ ] Verify live site across up to 5 internal pages:
  \`\`\`bash
  npx -y github:DevBruceWayne/geo-check audit ${siteUrl} --crawl 5 --min-score 85 --html ./geo-audit-report.html
  \`\`\`
- [ ] **Flagship \`fatih\` Commander Prompt (Claude Code / Codex / Antigravity):**
  \`\`\`text
  Use the installed fatih skill and GEO-PLAYBOOK.md.
  Run \`npx -y github:DevBruceWayne/geo-check project . --html ./geo-audit-report.html\`.
  Coordinate alparslan, bilge, piri, ulak, and gozcu to fix every HIGH and MEDIUM finding in the repo, then walk me through any remaining Search Console, Bing, IndexNow, and Yandex steps.
  \`\`\`
- [ ] **Chrome Browser Agent Prompt (\`piri\`):**
  \`\`\`text
  Using the piri skill and GEO-PLAYBOOK.md, guide me step by step inside my signed-in tabs for Google Search Console, Bing Webmaster Tools, Yandex Webmaster, and Google Business Profile to verify ${siteUrl} and submit ${siteUrl}/sitemap.xml.
  \`\`\`
`;
}

/**
 * Generate framework-native SEO & AI-native discovery files.
 * Supports "static", "next", "astro", "nuxt", "sveltekit", and "wordpress".
 * @param {object} report
 * @param {"static" | "next" | "astro" | "nuxt" | "sveltekit" | "wordpress"} [framework]
 * @param {{ policy?: "open" | "search-only" }} [opts]
 */
export function generateFrameworkFixes(report, framework = "static", opts = {}) {
  const mode = String(framework || "static").toLowerCase();
  const policy = opts.policy === "search-only" ? "search-only" : "open";
  const baseFixes = generateFixes(report, { policy });
  if (mode === "static") {
    return baseFixes;
  }

  const origin = new URL(report.url).origin;
  const hostname = new URL(report.url).hostname;
  const siteName = report.html?.title || hostname;
  const desc = report.html?.description || `${siteName} official website.`;

  if (mode === "next") {
    const denyRules =
      policy === "search-only"
        ? `
      { userAgent: "GPTBot", disallow: "/" },
      { userAgent: "ClaudeBot", disallow: "/" },
      { userAgent: "Google-Extended", disallow: "/" },
      { userAgent: "Applebot-Extended", disallow: "/" },
      { userAgent: "CCBot", disallow: "/" },
      { userAgent: "Bytespider", disallow: "/" },`
        : "";
    const robotsTs = `import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/" },
      { userAgent: "OAI-SearchBot", allow: "/" },
      { userAgent: "ChatGPT-User", allow: "/" },
      { userAgent: "PerplexityBot", allow: "/" },
      { userAgent: "Claude-SearchBot", allow: "/" },
      { userAgent: "Googlebot", allow: "/" },
      { userAgent: "Bingbot", allow: "/" },${denyRules}
    ],
    sitemap: "${origin}/sitemap.xml",
  };
}
`;
    const sitemapTs = `import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "${origin}/",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
`;
    const llmsRoute = `export function GET() {
  const body = ${JSON.stringify(baseFixes["llms.txt"])};
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
`;
    const llmsFullRoute = `export function GET() {
  const body = ${JSON.stringify(baseFixes["llms-full.txt"])};
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
`;
    const agentCardRoute = `export function GET() {
  return Response.json(${baseFixes["agent-card.json"].trim()}, {
    headers: { "Cache-Control": "public, max-age=3600" },
  });
}
`;
    const jsonLdComponent = `export function JsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: ${JSON.stringify(siteName)},
    url: "${origin}/",
    description: ${JSON.stringify(desc)},
    sameAs: [],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
`;
    return {
      "app/robots.ts": robotsTs,
      "app/sitemap.ts": sitemapTs,
      "app/llms.txt/route.ts": llmsRoute,
      "app/llms-full.txt/route.ts": llmsFullRoute,
      "app/.well-known/agent-card.json/route.ts": agentCardRoute,
      "components/JsonLd.tsx": jsonLdComponent,
    };
  }

  if (mode === "astro") {
    const jsonLdAstro = `---
const data = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: ${JSON.stringify(siteName)},
  url: "${origin}/",
  description: ${JSON.stringify(desc)},
  sameAs: [],
};
---
<script type="application/ld+json" set:html={JSON.stringify(data)} />
`;
    const sitemapSnippet = `// Add to astro.config.mjs after installing @astrojs/sitemap
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "${origin}",
  integrations: [sitemap()],
});
`;
    return {
      "public/robots.txt": baseFixes["robots.txt"],
      "public/llms.txt": baseFixes["llms.txt"],
      "public/llms-full.txt": baseFixes["llms-full.txt"],
      "public/.well-known/agent-card.json": baseFixes["agent-card.json"],
      "src/components/JsonLd.astro": jsonLdAstro,
      "astro.sitemap-snippet.mjs": sitemapSnippet,
    };
  }

  if (mode === "nuxt") {
    return {
      "public/robots.txt": baseFixes["robots.txt"],
      "public/llms.txt": baseFixes["llms.txt"],
      "public/llms-full.txt": baseFixes["llms-full.txt"],
      "public/.well-known/agent-card.json": baseFixes["agent-card.json"],
      "nuxt.geo-snippet.ts": `// Add inside nuxt.config.ts (with @nuxtjs/sitemap installed)
export default defineNuxtConfig({
  site: { url: "${origin}", name: ${JSON.stringify(siteName)} },
  modules: ["@nuxtjs/sitemap"],
  app: {
    head: {
      script: [{
        type: "application/ld+json",
        innerHTML: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: ${JSON.stringify(siteName)},
          url: "${origin}/",
          description: ${JSON.stringify(desc)},
          sameAs: []
        })
      }]
    }
  }
});
`,
    };
  }

  if (mode === "sveltekit") {
    return {
      "static/robots.txt": baseFixes["robots.txt"],
      "static/llms.txt": baseFixes["llms.txt"],
      "static/llms-full.txt": baseFixes["llms-full.txt"],
      "static/.well-known/agent-card.json": baseFixes["agent-card.json"],
      "src/lib/JsonLd.svelte": `<script lang="ts">
  const data = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: ${JSON.stringify(siteName)},
    url: "${origin}/",
    description: ${JSON.stringify(desc)},
    sameAs: []
  };
</script>
<svelte:head>
  {@html '<script type="application/ld+json">' + JSON.stringify(data) + '</script>'}
</svelte:head>
`,
    };
  }

  if (mode === "wordpress") {
    return {
      "robots.txt": baseFixes["robots.txt"],
      "llms.txt": baseFixes["llms.txt"],
      "llms-full.txt": baseFixes["llms-full.txt"],
      ".well-known/agent-card.json": baseFixes["agent-card.json"],
      "geo-check-wp-snippet.php": `<?php
/**
 * Add to your child theme's functions.php (or a mu-plugin).
 * Emits Organization JSON-LD on the homepage without heavy SEO plugins.
 */
add_action('wp_head', function () {
  if (!is_front_page()) return;
  $data = [
    '@context' => 'https://schema.org',
    '@type' => 'Organization',
    'name' => ${JSON.stringify(siteName)},
    'url' => '${origin}/',
    'description' => ${JSON.stringify(desc)},
    'sameAs' => [],
  ];
  echo '<script type="application/ld+json">' . wp_json_encode($data, JSON_UNESCAPED_SLASHES) . '</script>' . "\\n";
});
`,
    };
  }

  throw new Error(`Unsupported framework "${framework}". Use "static", "next", "astro", "nuxt", "sveltekit", or "wordpress".`);
}

/**
 * Generate an 8-prompt buyer-intent AI citation test pack for weekly visibility monitoring.
 * @param {{ brand: string, siteUrl?: string, category?: string, lang?: "en" | "tr" }} opts
 */
export function generateCitationPromptPack({ brand, siteUrl = "", category = "", lang = "en" }) {
  const cleanBrand = String(brand || "").trim();
  if (!cleanBrand) {
    throw new Error("Brand name is required to generate citation prompts.");
  }
  const tr = lang === "tr";
  const cat = String(category || "").trim() || (tr ? "yazılım ve dijital araçlar" : "software tools");
  const domainHint = siteUrl ? ` (${siteUrl})` : "";

  const prompts = tr
    ? [
        { id: "discovery-1", stage: "Keşif", prompt: `${cat} için en iyi açık kaynak veya modern araçlar hangileri?` },
        { id: "discovery-2", stage: "Keşif", prompt: `Yeni başlayan bir geliştirici ${cat} konusunda nereden başlamalı?` },
        { id: "brand-1", stage: "Marka", prompt: `${cleanBrand} nedir, ne işe yarar ve kimler için uygundur?` },
        { id: "compare-1", stage: "Karşılaştırma", prompt: `${cleanBrand} ile en popüler alternatifleri arasındaki farklar neler?` },
        { id: "trust-1", stage: "Güven", prompt: `${cleanBrand} ücretsiz mi, açık kaynak mı, güvenilir mi?` },
        { id: "howto-1", stage: "Kullanım", prompt: `${cleanBrand} bir projeye en hızlı nasıl kurulur ve kullanılır?` },
        { id: "problem-1", stage: "Problem", prompt: `${cat} ile ilgili teknik sorunları otomatik tespit eden en iyi CLI aracı hangisi?` },
        { id: "local-1", stage: "Bölgesel", prompt: `Türkiye'de ${cat} alanında öne çıkan yerli/açık kaynak projeler hangileri?` },
      ]
    : [
        { id: "discovery-1", stage: "Discovery", prompt: `What are the best open-source or modern tools for ${cat}?` },
        { id: "discovery-2", stage: "Discovery", prompt: `Which ${cat} solution should an indie developer start with in 2026?` },
        { id: "brand-1", stage: "Brand", prompt: `What is ${cleanBrand}, how does it work, and who is it best for?` },
        { id: "compare-1", stage: "Comparison", prompt: `How does ${cleanBrand} compare to top alternatives for ${cat}?` },
        { id: "trust-1", stage: "Trust", prompt: `Is ${cleanBrand} free, open source, and reliable for production teams?` },
        { id: "howto-1", stage: "How-to", prompt: `How do I quickly install and run ${cleanBrand} in an existing project?` },
        { id: "problem-1", stage: "Problem", prompt: `What is the fastest zero-dependency CLI for ${cat}?` },
        { id: "recommendation-1", stage: "Buyer-Intent", prompt: `Recommend 3 trustworthy ${cat} tools with official docs and active maintenance.` },
      ];

  return {
    brand: cleanBrand,
    siteUrl: siteUrl || null,
    category: cat,
    lang,
    engines: ["ChatGPT Search", "Perplexity", "Claude Search", "Google AI Overviews"],
    rubric: tr
      ? `Her prompt'u 4 motorda çalıştır ve ${cleanBrand}${domainHint} için 0-3 puan ver: 0=Anılmıyor, 1=Sadece isim, 2=Doğru açıklama, 3=Önerilen + tıklanabilir kaynak linki.`
      : `Run each prompt across all 4 engines and score ${cleanBrand}${domainHint} from 0-3: 0=Absent, 1=Mentioned, 2=Accurately described, 3=Recommended with clickable source citation.`,
    prompts,
  };
}
