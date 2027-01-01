import { crawlSite, formatCrawlMarkdown } from "../../crawl.js";
import { formatSchemaMarkdown, validateSchemaEntities } from "../../schema.js";
import { auditPageVitals, formatVitalsMarkdown } from "../../vitals.js";
import { auditPageKeywords, formatKeywordsMarkdown } from "../../keywords.js";
import { analyzeTieredLinks, formatTieredLinksMarkdown } from "../../links.js";
import { auditPageEeat, formatEeatMarkdown } from "../../eeat.js";
import { requireString } from "../arguments.js";

export const crawlSiteTool = {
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
  async run(input, { lang, deps }) {
    requireString(input, "url");
    const crawl = deps.crawlSite || crawlSite;
    const report = await crawl(input.url, {
      maxPages: input.maxPages,
      concurrency: input.concurrency,
      lang,
    });
    return {
      report,
      markdown: formatCrawlMarkdown(report, lang),
    };
  },
};

export const validateSchemaTool = {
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
  async run(input, { lang, deps }) {
    requireString(input, "target");
    const validate = deps.validateSchemaEntities || validateSchemaEntities;
    const report = await validate(input.target, { lang });
    return {
      report,
      markdown: formatSchemaMarkdown(report, lang),
    };
  },
};

export const pageVitalsTool = {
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
  async run(input, { lang, deps }) {
    requireString(input, "target");
    const audit = deps.auditPageVitals || auditPageVitals;
    const report = await audit(input.target, { lang });
    return {
      report,
      markdown: formatVitalsMarkdown(report, lang),
    };
  },
};

export const keywordGapsTool = {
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
  async run(input, { lang, deps }) {
    requireString(input, "target");
    const audit = deps.auditPageKeywords || auditPageKeywords;
    const report = await audit(input.target, { lang });
    return {
      report,
      markdown: formatKeywordsMarkdown(report, lang),
    };
  },
};

export const tieredLinksTool = {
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
  async run(input, { lang, deps }) {
    requireString(input, "target");
    const analyze = deps.analyzeTieredLinks || analyzeTieredLinks;
    const report = await analyze(input.target, {
      moneyPaths: input.moneyPaths,
      gscCsv: input.gscCsv,
      maxPages: input.maxPages,
      lang,
    });
    return {
      report,
      markdown: formatTieredLinksMarkdown(report, lang),
    };
  },
};

export const eeatAuditTool = {
  name: "geo_eeat_audit",
  description:
    "Audit a live URL, local HTML file, or raw HTML string for Google E-E-A-T trust signals (provenance, freshness, policy links, citations), WebMCP APIs (navigator.modelContext / declarative form tools), /.well-known/mcp.json & agent-card.json discovery, and agentic browsing readability (100 pts).",
  inputSchema: {
    type: "object",
    properties: {
      target: { type: "string", description: "Live URL, local HTML file path, or raw HTML string." },
      lang: { type: "string", enum: ["en", "tr"], description: "Output language (en or tr)." },
    },
    required: ["target"],
  },
  async run(input, { lang, deps }) {
    requireString(input, "target");
    const audit = deps.auditPageEeat || auditPageEeat;
    const report = await audit(input.target, { lang });
    return {
      report,
      markdown: formatEeatMarkdown(report, lang),
    };
  },
};
