/**
 * Zero-dependency native stdio MCP Server (JSON-RPC 2.0, protocolVersion 2024-11-05)
 * exposing geo-check audit, compare, fix, IndexNow, skill, and citation prompt tools.
 */

import { createInterface } from "node:readline";
import { auditSite } from "./audit.js";
import {
  formatBacklinkPlanMarkdown,
  generateBacklinkArchitecture,
} from "./backlinks.js";
import { formatBatchMarkdown, runBatchAudit } from "./batch.js";
import { formatBlogPlanMarkdown, generateBlogArchitecture } from "./blog.js";
import { compareAudits, formatCompareMarkdown } from "./compare.js";
import { crawlSite, formatCrawlMarkdown } from "./crawl.js";
import {
  generateCitationPromptPack,
  generateFrameworkFixes,
  generateLocalPack,
} from "./generators.js";
import { submitIndexNow } from "./indexnow.js";
import { auditLocalProject } from "./project.js";
import {
  auditLocalSiteSignals,
  formatMapsPlanMarkdown,
  generateLocalMapsPlan,
} from "./maps.js";
import {
  checkOmniPresence,
  formatPresenceMarkdown,
} from "./presence.js";
import { formatPseoMarkdown, generatePseoPages } from "./pseo.js";
import { formatSchemaMarkdown, validateSchemaEntities } from "./schema.js";
import { auditPageVitals, formatVitalsMarkdown } from "./vitals.js";
import { auditPageKeywords, formatKeywordsMarkdown } from "./keywords.js";
import { analyzeTieredLinks, formatTieredLinksMarkdown } from "./links.js";
import { listBundledSkills } from "./skills.js";
import { EVIDENCE_RULES, OFFICIAL_SPECS, generateAgentRulesFile } from "./specs.js";
import { VERSION } from "./version.js";

export const MCP_PROTOCOL_VERSION = "2024-11-05";

export const MCP_TOOLS = [
  {
    name: "geo_audit_url",
    description:
      "Audit a live website URL for Google SEO and AI search visibility (ChatGPT, Perplexity, Claude) across 6 categories (100 pts), with optional internal page crawling.",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Target website URL (e.g. https://example.com)" },
        crawl: {
          type: "number",
          description: "Optional number of additional sitemap/internal pages to crawl (0-10).",
        },
        lang: { type: "string", enum: ["en", "tr"], description: "Report language (en or tr)." },
      },
      required: ["url"],
    },
  },
  {
    name: "geo_audit_project",
    description:
      "Scan a local codebase or Next.js/Astro/Vite/Static directory for SEO & AI-native discovery files (robots.txt, sitemap.xml, llms.txt, llms-full.txt, agent-card.json, JSON-LD, webmaster files).",
    inputSchema: {
      type: "object",
      properties: {
        projectDir: { type: "string", description: "Absolute or relative path to the project directory." },
        lang: { type: "string", enum: ["en", "tr"], description: "Report language (en or tr)." },
      },
      required: ["projectDir"],
    },
  },
  {
    name: "geo_compare_urls",
    description:
      "Compare two live URLs side by side across all 6 SEO & GEO categories and return actionable gaps where the competitor leads.",
    inputSchema: {
      type: "object",
      properties: {
        primaryUrl: { type: "string", description: "Your primary website URL." },
        competitorUrl: { type: "string", description: "Competitor website URL." },
        lang: { type: "string", enum: ["en", "tr"], description: "Report language (en or tr)." },
      },
      required: ["primaryUrl", "competitorUrl"],
    },
  },
  {
    name: "geo_generate_fixes",
    description:
      "Generate ready-to-use robots.txt, sitemap.xml, llms.txt, llms-full.txt, agent-card.json, and JSON-LD files for static HTML, Next.js App Router, or Astro.",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Site canonical URL (e.g. https://example.com)." },
        framework: {
          type: "string",
          enum: ["static", "next", "astro", "nuxt", "sveltekit", "wordpress"],
          description: "Target framework template format.",
        },
        policy: {
          type: "string",
          enum: ["open", "search-only"],
          description: "Bot policy: open (default) or search-only (blocks training bots, allows AI search).",
        },
        title: { type: "string", description: "Site or product name." },
        description: { type: "string", description: "Short site description." },
        local: { type: "boolean", description: "Include LocalBusiness JSON-LD & Maps checklist." },
      },
      required: ["url"],
    },
  },
  {
    name: "geo_ping_indexnow",
    description:
      "Validate and optionally ping IndexNow (Bing, Edge Copilot, Yandex) with updated URLs. Defaults to dryRun=true for safety.",
    inputSchema: {
      type: "object",
      properties: {
        host: { type: "string", description: "Hostname (e.g. example.com)." },
        key: { type: "string", description: "IndexNow verification key (8-128 alphanumeric/hyphen chars)." },
        urls: {
          type: "array",
          items: { type: "string" },
          description: "List of updated canonical URLs to submit.",
        },
        keyLocation: { type: "string", description: "Optional explicit key file URL." },
        dryRun: { type: "boolean", description: "If true (default), validate payload without sending HTTP POST." },
      },
      required: ["host", "key", "urls"],
    },
  },
  {
    name: "geo_list_skills",
    description:
      "List the bundled Turkish heritage SEO & AI visibility agent skills (fatih, alparslan, bilge, piri, ulak, gozcu, geo-visibility).",
    inputSchema: {
      type: "object",
      properties: {
        lang: { type: "string", enum: ["en", "tr"], description: "Display language (en or tr)." },
      },
    },
  },
  {
    name: "geo_citation_prompts",
    description:
      "Generate an 8-prompt buyer-intent AI citation test pack for evaluating brand visibility in ChatGPT Search, Perplexity, Claude Search, and Google AI Overviews.",
    inputSchema: {
      type: "object",
      properties: {
        brand: { type: "string", description: "Brand or product name to test." },
        siteUrl: { type: "string", description: "Optional canonical site URL." },
        category: { type: "string", description: "Optional product/market category." },
        lang: { type: "string", enum: ["en", "tr"], description: "Prompt language (en or tr)." },
      },
      required: ["brand"],
    },
  },
  {
    name: "geo_batch_audit",
    description:
      "Audit multiple live URLs with bounded concurrency and return a ranked SEO & GEO leaderboard with average score and top gaps.",
    inputSchema: {
      type: "object",
      properties: {
        urls: {
          type: "array",
          items: { type: "string" },
          description: "List of website URLs to audit and rank.",
        },
        concurrency: {
          type: "number",
          description: "Max concurrent audits (1-8, default 4).",
        },
        lang: { type: "string", enum: ["en", "tr"], description: "Report language (en or tr)." },
      },
      required: ["urls"],
    },
  },
  {
    name: "geo_blog_plan",
    description:
      "Inspect a local codebase (package.json, README.md, llms.txt, routes) and generate a 12-article 4-cluster SEO & AI citation blog blueprint.",
    inputSchema: {
      type: "object",
      properties: {
        projectDir: { type: "string", description: "Path to the repository directory." },
        siteUrl: { type: "string", description: "Optional canonical site URL." },
        audience: { type: "string", description: "Optional target audience." },
        lang: { type: "string", enum: ["en", "tr"], description: "Plan language (en or tr)." },
      },
      required: ["projectDir"],
    },
  },
  {
    name: "geo_backlink_plan",
    description:
      "Analyze internal link graph for orphan routes and generate a 25-channel white-hat directory checklist, linkable assets, and Show HN / Awesome-List PR templates.",
    inputSchema: {
      type: "object",
      properties: {
        projectDir: { type: "string", description: "Path to the repository directory." },
        siteUrl: { type: "string", description: "Optional canonical site URL." },
        lang: { type: "string", enum: ["en", "tr"], description: "Plan language (en or tr)." },
      },
      required: ["projectDir"],
    },
  },
  {
    name: "geo_official_rules",
    description:
      "Return the 7 official primary-source SEO & AI search specs (Google, Bing, Schema.org, Cloudflare, llmstxt.org, IndexNow, A2A), 18 traceable rules, and a ready-to-drop rules file for Claude Code, Cursor, or Codex.",
    inputSchema: {
      type: "object",
      properties: {
        target: {
          type: "string",
          enum: ["markdown", "claude", "cursor", "codex"],
          description: "Target rules format.",
        },
        siteUrl: { type: "string", description: "Optional canonical site URL." },
        lang: { type: "string", enum: ["en", "tr"], description: "Output language (en or tr)." },
      },
    },
  },
  {
    name: "geo_crawl_site",
    description:
      "Crawl same-origin pages (lightweight Screaming Frog alternative) to find broken internal links, redirect chains, duplicate titles/descriptions, noindex traps, canonical mismatches, and thin content.",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Starting website URL (e.g. https://example.com)." },
        maxPages: { type: "number", description: "Maximum pages to crawl (1-100, default 25)." },
        concurrency: { type: "number", description: "Worker concurrency (1-8, default 4)." },
        lang: { type: "string", enum: ["en", "tr"], description: "Report language (en or tr)." },
      },
      required: ["url"],
    },
  },
  {
    name: "geo_validate_schema",
    description:
      "Validate JSON-LD Schema.org entities (including @graph) against Google Rich Results required and recommended fields for a live URL, local file, or raw HTML/JSON-LD.",
    inputSchema: {
      type: "object",
      properties: {
        target: { type: "string", description: "Live URL, local file path, or raw HTML/JSON-LD string." },
        lang: { type: "string", enum: ["en", "tr"], description: "Output language (en or tr)." },
      },
      required: ["target"],
    },
  },
  {
    name: "geo_maps_plan",
    description:
      "Build a 7-platform, 90-day Local & Maps SEO playbook (Google, Apple, Bing, Yandex, OpenStreetMap, Foursquare, Waze) with Exact-NAP LocalBusiness JSON-LD, competitor audit prompt, and optional live site signal audit.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Business name." },
        city: { type: "string", description: "City or metro area." },
        category: { type: "string", description: "Primary business category." },
        siteUrl: { type: "string", description: "Canonical website URL." },
        phone: { type: "string", description: "Canonical business phone." },
        address: { type: "string", description: "Street address and district." },
        competitors: { type: "array", items: { type: "string" }, description: "Top local map competitors." },
        auditTarget: { type: "string", description: "Optional live URL or local file to audit local SEO signals." },
        lang: { type: "string", enum: ["en", "tr"], description: "Output language (en or tr)." },
      },
      required: ["name"],
    },
  },
  {
    name: "geo_presence_matrix",
    description:
      "Build an evidence-backed Omni-Presence Visibility Matrix across Search Engines (Google, Bing, Brave, Yandex, DuckDuckGo), Maps (Google, Apple, Bing, Yandex, OSM, Foursquare), Knowledge Graph (Wikidata, JSON-LD), and AI Answer Engines (ChatGPT, Perplexity, Claude, Gemini) with cross-platform contrast diagnostics.",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Website URL (optional if name is given)." },
        name: { type: "string", description: "Brand or business name." },
        city: { type: "string", description: "Optional city for map/local checks." },
        category: { type: "string", description: "Optional business or product category." },
        type: {
          type: "string",
          enum: ["auto", "saas", "local", "oss"],
          description: "Entity profile for scoring (default auto). Skips physical map penalties for digital SaaS/OSS products.",
        },
        liveExternal: { type: "boolean", description: "Query keyless public APIs (OSM, Wikidata, DuckDuckGo). Default true." },
        lang: { type: "string", enum: ["en", "tr"], description: "Output language (en or tr)." },
      },
    },
  },
  {
    name: "geo_pseo_plan",
    description:
      "Generate duplicate-safe Programmatic SEO (pSEO) pages (city-service, comparison, or directory) from JSON/CSV rows with @graph JSON-LD (WebPage + FAQPage + BreadcrumbList), Jaccard similarity duplicate guard, thin-content warnings, sitemap-pseo.xml, and hub index.",
    inputSchema: {
      type: "object",
      properties: {
        rows: {
          type: "array",
          items: { type: "object" },
          description: "Structured dataset rows (objects).",
        },
        file: { type: "string", description: "Optional path to a .json or .csv dataset file." },
        siteUrl: { type: "string", description: "Canonical site URL (e.g. https://example.com)." },
        brand: { type: "string", description: "Brand name for titles and publisher schema." },
        template: {
          type: "string",
          enum: ["city-service", "comparison", "directory"],
          description: "Page template type.",
        },
        format: {
          type: "string",
          enum: ["html", "mdx"],
          description: "Output page format.",
        },
        basePath: { type: "string", description: "URL base path (default /guides)." },
        maxSimilarity: { type: "number", description: "Jaccard duplicate threshold (0-1, default 0.70)." },
        lang: { type: "string", enum: ["en", "tr"], description: "Output language (en or tr)." },
      },
    },
  },
  {
    name: "geo_page_vitals",
    description:
      "Audit a live URL, local HTML file, or raw HTML string for TTFB, HTML payload budget, compression, render-blocking head scripts, CLS image dimensions, DOM size, caching, and security headers (100 pts).",
    inputSchema: {
      type: "object",
      properties: {
        target: { type: "string", description: "Live URL, local HTML file path, or raw HTML string." },
        lang: { type: "string", enum: ["en", "tr"], description: "Output language (en or tr)." },
      },
      required: ["target"],
    },
  },
  {
    name: "geo_keyword_gaps",
    description:
      "Analyze a live URL, local HTML file, or raw HTML string for weighted keywords, 2-3 word phrases, Title-H1-Body alignment score, and 6 ready-to-paste AI-citable question headings (EN/TR).",
    inputSchema: {
      type: "object",
      properties: {
        target: { type: "string", description: "Live URL, local HTML file path, or raw HTML string." },
        lang: { type: "string", enum: ["en", "tr"], description: "Output language (en or tr)." },
      },
      required: ["target"],
    },
  },
  {
    name: "geo_tiered_links",
    description:
      "Build a 3-tier internal link architecture (Tier 1 money, Tier 2 backlink hubs, Tier 3 long-tail) using zero-dependency TF-IDF cosine similarity, optional GSC CSV overlay, and downward leakage detection.",
    inputSchema: {
      type: "object",
      properties: {
        target: { type: "string", description: "Live URL or local project/docs directory path." },
        moneyPaths: {
          type: "array",
          items: { type: "string" },
          description: "Optional Tier 1 money page paths (e.g. ['/pricing', '/demo']).",
        },
        gscCsv: { type: "string", description: "Optional GSC CSV file path or raw CSV string." },
        maxPages: { type: "number", description: "Max pages to crawl for live URLs (default 25)." },
        lang: { type: "string", enum: ["en", "tr"], description: "Output language (en or tr)." },
      },
      required: ["target"],
    },
  },
];

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id, result };
}

function jsonRpcError(id, code, message) {
  return { jsonrpc: "2.0", id, error: { code, message } };
}

function toolText(obj) {
  return {
    content: [
      {
        type: "text",
        text: typeof obj === "string" ? obj : JSON.stringify(obj, null, 2),
      },
    ],
  };
}

/**
 * Pure async JSON-RPC 2.0 handler for MCP messages (easy to unit test without stdio).
 * Returns null for notifications (messages without id).
 * @param {object} msg
 * @param {object} [deps]
 */
export async function handleMcpMessage(msg, deps = {}) {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    return jsonRpcError(msg?.id ?? null, -32600, "Invalid JSON-RPC 2.0 request.");
  }

  const hasId = Object.prototype.hasOwnProperty.call(msg, "id") && msg.id !== undefined;
  const id = hasId ? msg.id : null;
  const method = msg.method;
  const params = msg.params || {};

  // Notifications require no response
  if (method.startsWith("notifications/") || !hasId) {
    return null;
  }

  const services = {
    auditSite: deps.auditSite || auditSite,
    auditLocalProject: deps.auditLocalProject || auditLocalProject,
    submitIndexNow: deps.submitIndexNow || submitIndexNow,
    listBundledSkills: deps.listBundledSkills || listBundledSkills,
    crawlSite: deps.crawlSite || crawlSite,
    validateSchemaEntities: deps.validateSchemaEntities || validateSchemaEntities,
    auditLocalSiteSignals: deps.auditLocalSiteSignals || auditLocalSiteSignals,
    checkOmniPresence: deps.checkOmniPresence || checkOmniPresence,
    auditPageVitals: deps.auditPageVitals || auditPageVitals,
    auditPageKeywords: deps.auditPageKeywords || auditPageKeywords,
    analyzeTieredLinks: deps.analyzeTieredLinks || analyzeTieredLinks,
  };

  if (method === "initialize") {
    return jsonRpcResult(id, {
      protocolVersion: MCP_PROTOCOL_VERSION,
      capabilities: { tools: {} },
      serverInfo: {
        name: "geo-check",
        version: VERSION,
      },
    });
  }

  if (method === "ping") {
    return jsonRpcResult(id, {});
  }

  if (method === "tools/list") {
    return jsonRpcResult(id, { tools: MCP_TOOLS });
  }

  if (method === "tools/call") {
    const name = params.name;
    const args = params.arguments;
    if (typeof name !== "string" || !name) {
      return jsonRpcError(id, -32602, "Tool name is required.");
    }
    if (args !== undefined && (typeof args !== "object" || args === null || Array.isArray(args))) {
      return jsonRpcError(id, -32602, "Tool arguments must be an object.");
    }
    const input = args || {};
    const lang = input.lang === "tr" ? "tr" : "en";

    try {
      switch (name) {
        case "geo_audit_url": {
          if (!input.url || typeof input.url !== "string") {
            return jsonRpcError(id, -32602, "Parameter 'url' is required.");
          }
          const primary = await services.auditSite(input.url, lang);
          const crawl = Math.min(10, Math.max(0, Number(input.crawl || 0)));
          if (crawl > 0 && Array.isArray(primary.internalUrls) && primary.internalUrls.length > 0) {
            const extras = primary.internalUrls.filter((u) => u !== primary.url).slice(0, crawl);
            const crawled = await Promise.all(extras.map((u) => services.auditSite(u, lang)));
            return jsonRpcResult(id, toolText({ primary, crawled }));
          }
          return jsonRpcResult(id, toolText(primary));
        }
        case "geo_audit_project": {
          if (!input.projectDir || typeof input.projectDir !== "string") {
            return jsonRpcError(id, -32602, "Parameter 'projectDir' is required.");
          }
          const report = services.auditLocalProject(input.projectDir, lang);
          return jsonRpcResult(id, toolText(report));
        }
        case "geo_compare_urls": {
          if (!input.primaryUrl || !input.competitorUrl) {
            return jsonRpcError(id, -32602, "Parameters 'primaryUrl' and 'competitorUrl' are required.");
          }
          const [primary, competitor] = await Promise.all([
            services.auditSite(input.primaryUrl, lang),
            services.auditSite(input.competitorUrl, lang),
          ]);
          const comparison = compareAudits(primary, competitor, lang);
          return jsonRpcResult(
            id,
            toolText({
              comparison,
              markdown: formatCompareMarkdown(comparison, lang),
            })
          );
        }
        case "geo_generate_fixes": {
          if (!input.url || typeof input.url !== "string") {
            return jsonRpcError(id, -32602, "Parameter 'url' is required.");
          }
          const synthetic = {
            url: input.url,
            html: {
              title: input.title || "",
              description: input.description || "",
            },
          };
          const framework = input.framework || "static";
          const policy = input.policy || "open";
          const files = {
            ...generateFrameworkFixes(synthetic, framework, { policy }),
            ...(input.local ? generateLocalPack(synthetic) : {}),
          };
          return jsonRpcResult(id, toolText({ framework, policy, files }));
        }
        case "geo_ping_indexnow": {
          if (!input.host || !input.key || !Array.isArray(input.urls)) {
            return jsonRpcError(id, -32602, "Parameters 'host', 'key', and 'urls' array are required.");
          }
          const dryRun = input.dryRun === undefined ? true : Boolean(input.dryRun);
          const res = await services.submitIndexNow({
            host: input.host,
            key: input.key,
            keyLocation: input.keyLocation,
            urls: input.urls,
            dryRun,
          });
          return jsonRpcResult(id, toolText(res));
        }
        case "geo_list_skills": {
          const skills = services.listBundledSkills().map((s) => ({
            name: s.name,
            title: lang === "tr" ? s.trTitle : s.title,
            role: s.role,
            description: lang === "tr" ? s.trDescription : s.description,
            flagship: s.flagship,
          }));
          return jsonRpcResult(id, toolText({ skills }));
        }
        case "geo_citation_prompts": {
          if (!input.brand || typeof input.brand !== "string") {
            return jsonRpcError(id, -32602, "Parameter 'brand' is required.");
          }
          const pack = generateCitationPromptPack({
            brand: input.brand,
            siteUrl: input.siteUrl,
            category: input.category,
            lang,
          });
          return jsonRpcResult(id, toolText(pack));
        }
        case "geo_batch_audit": {
          if (!Array.isArray(input.urls) || input.urls.length === 0) {
            return jsonRpcError(id, -32602, "Parameter 'urls' must be a non-empty array.");
          }
          const batch = await runBatchAudit(input.urls, {
            lang,
            concurrency: input.concurrency,
            auditImpl: services.auditSite,
          });
          return jsonRpcResult(
            id,
            toolText({
              batch,
              markdown: formatBatchMarkdown(batch, lang),
            })
          );
        }
        case "geo_blog_plan": {
          if (!input.projectDir || typeof input.projectDir !== "string") {
            return jsonRpcError(id, -32602, "Parameter 'projectDir' is required.");
          }
          const plan = generateBlogArchitecture(input.projectDir, {
            siteUrl: input.siteUrl,
            audience: input.audience,
            lang,
          });
          return jsonRpcResult(id, toolText({ plan, markdown: formatBlogPlanMarkdown(plan, lang) }));
        }
        case "geo_backlink_plan": {
          if (!input.projectDir || typeof input.projectDir !== "string") {
            return jsonRpcError(id, -32602, "Parameter 'projectDir' is required.");
          }
          const plan = generateBacklinkArchitecture(input.projectDir, {
            siteUrl: input.siteUrl,
            lang,
          });
          return jsonRpcResult(
            id,
            toolText({ plan, markdown: formatBacklinkPlanMarkdown(plan, lang) })
          );
        }
        case "geo_official_rules": {
          const target = input.target || "markdown";
          const content = generateAgentRulesFile(target, {
            siteUrl: input.siteUrl || "https://example.com",
            lang,
          });
          return jsonRpcResult(
            id,
            toolText({
              target,
              specs: OFFICIAL_SPECS,
              ruleCount: EVIDENCE_RULES.length,
              rules: EVIDENCE_RULES.map(({ matchPattern, ...rest }) => rest),
              content,
            })
          );
        }
        case "geo_crawl_site": {
          if (!input.url || typeof input.url !== "string") {
            return jsonRpcError(id, -32602, "Parameter 'url' is required.");
          }
          const report = await services.crawlSite(input.url, {
            maxPages: input.maxPages,
            concurrency: input.concurrency,
            lang,
          });
          return jsonRpcResult(
            id,
            toolText({
              report,
              markdown: formatCrawlMarkdown(report, lang),
            })
          );
        }
        case "geo_validate_schema": {
          if (!input.target || typeof input.target !== "string") {
            return jsonRpcError(id, -32602, "Parameter 'target' is required.");
          }
          const report = await services.validateSchemaEntities(input.target, { lang });
          return jsonRpcResult(
            id,
            toolText({
              report,
              markdown: formatSchemaMarkdown(report, lang),
            })
          );
        }
        case "geo_maps_plan": {
          if (!input.name || typeof input.name !== "string") {
            return jsonRpcError(id, -32602, "Parameter 'name' is required.");
          }
          const plan = generateLocalMapsPlan({
            name: input.name,
            city: input.city,
            category: input.category,
            siteUrl: input.siteUrl,
            phone: input.phone,
            address: input.address,
            competitors: input.competitors,
            lang,
          });
          const localAudit = input.auditTarget
            ? await services.auditLocalSiteSignals(input.auditTarget, {
                name: plan.name,
                city: plan.city,
                phone: plan.nap.phone,
                lang,
              })
            : null;
          return jsonRpcResult(
            id,
            toolText({
              plan,
              localAudit,
              markdown: formatMapsPlanMarkdown(plan, lang),
            })
          );
        }
        case "geo_presence_matrix": {
          if (!input.url && !input.name) {
            return jsonRpcError(id, -32602, "Provide at least 'url' or 'name'.");
          }
          const report = await services.checkOmniPresence({
            url: input.url || "",
            name: input.name || "",
            city: input.city || "",
            category: input.category || "",
            type: input.type || "auto",
            liveExternal: input.liveExternal === undefined ? true : Boolean(input.liveExternal),
            lang,
          });
          return jsonRpcResult(
            id,
            toolText({
              report,
              markdown: formatPresenceMarkdown(report, lang),
            })
          );
        }
        case "geo_pseo_plan": {
          const dataset = Array.isArray(input.rows) && input.rows.length > 0 ? input.rows : input.file;
          if (!dataset) {
            return jsonRpcError(id, -32602, "Provide 'rows' array or 'file' path.");
          }
          const plan = generatePseoPages(dataset, {
            siteUrl: input.siteUrl || "https://example.com",
            brand: input.brand || "",
            template: input.template || "city-service",
            format: input.format || "html",
            basePath: input.basePath || "/guides",
            maxSimilarity: typeof input.maxSimilarity === "number" ? input.maxSimilarity : 0.70,
            lang,
          });
          return jsonRpcResult(
            id,
            toolText({
              plan: {
                ...plan,
                pages: plan.pages.map(({ content, ...meta }) => meta),
              },
              markdown: formatPseoMarkdown(plan, lang),
            })
          );
        }
        case "geo_page_vitals": {
          if (!input.target || typeof input.target !== "string") {
            return jsonRpcError(id, -32602, "Parameter 'target' is required.");
          }
          const report = await services.auditPageVitals(input.target, { lang });
          return jsonRpcResult(
            id,
            toolText({
              report,
              markdown: formatVitalsMarkdown(report, lang),
            })
          );
        }
        case "geo_keyword_gaps": {
          if (!input.target || typeof input.target !== "string") {
            return jsonRpcError(id, -32602, "Parameter 'target' is required.");
          }
          const report = await services.auditPageKeywords(input.target, { lang });
          return jsonRpcResult(
            id,
            toolText({
              report,
              markdown: formatKeywordsMarkdown(report, lang),
            })
          );
        }
        case "geo_tiered_links": {
          if (!input.target || typeof input.target !== "string") {
            return jsonRpcError(id, -32602, "Parameter 'target' is required.");
          }
          const report = await services.analyzeTieredLinks(input.target, {
            moneyPaths: input.moneyPaths,
            gscCsv: input.gscCsv,
            maxPages: input.maxPages,
            lang,
          });
          return jsonRpcResult(
            id,
            toolText({
              report,
              markdown: formatTieredLinksMarkdown(report, lang),
            })
          );
        }
        default:
          return jsonRpcError(id, -32602, `Unknown tool: ${name}`);
      }
    } catch (err) {
      return jsonRpcResult(id, {
        isError: true,
        content: [{ type: "text", text: `Error: ${err?.message || String(err)}` }],
      });
    }
  }

  return jsonRpcError(id, -32601, `Method not found: ${method}`);
}

/**
 * Start the newline-delimited JSON-RPC 2.0 MCP server on stdin/stdout.
 * Never write non-JSON text to stdout.
 */
export function startMcpServer() {
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      process.stdout.write(`${JSON.stringify(jsonRpcError(null, -32700, "Parse error."))}\n`);
      return;
    }
    const response = await handleMcpMessage(parsed);
    if (response !== null) {
      process.stdout.write(`${JSON.stringify(response)}\n`);
    }
  });
}
