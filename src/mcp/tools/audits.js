import { auditSite } from "../../audit.js";
import { formatBatchMarkdown, runBatchAudit } from "../../batch.js";
import { compareAudits, formatCompareMarkdown } from "../../compare.js";
import { auditLocalProject } from "../../project.js";
import { InvalidToolArguments, requireString } from "../arguments.js";

export const auditUrlTool = {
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
  async run(input, { lang, deps }) {
    requireString(input, "url");
    const audit = deps.auditSite || auditSite;
    const primary = await audit(input.url, lang);
    const crawl = Math.min(10, Math.max(0, Number(input.crawl || 0)));
    if (crawl > 0 && Array.isArray(primary.internalUrls) && primary.internalUrls.length > 0) {
      const extras = primary.internalUrls.filter((u) => u !== primary.url).slice(0, crawl);
      const crawled = await Promise.all(extras.map((u) => audit(u, lang)));
      return { primary, crawled };
    }
    return primary;
  },
};

export const auditProjectTool = {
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
  run(input, { lang, deps }) {
    requireString(input, "projectDir");
    const audit = deps.auditLocalProject || auditLocalProject;
    return audit(input.projectDir, lang);
  },
};

export const compareUrlsTool = {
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
  async run(input, { lang, deps }) {
    const audit = deps.auditSite || auditSite;
    if (!input.primaryUrl || !input.competitorUrl) {
      throw new InvalidToolArguments("Parameters 'primaryUrl' and 'competitorUrl' are required.");
    }
    const [primary, competitor] = await Promise.all([
      audit(input.primaryUrl, lang),
      audit(input.competitorUrl, lang),
    ]);
    const comparison = compareAudits(primary, competitor, lang);
    return {
      comparison,
      markdown: formatCompareMarkdown(comparison, lang),
    };
  },
};

export const batchAuditTool = {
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
  async run(input, { lang, deps }) {
    const audit = deps.auditSite || auditSite;
    if (!Array.isArray(input.urls) || input.urls.length === 0) {
      throw new InvalidToolArguments("Parameter 'urls' must be a non-empty array.");
    }
    const batch = await runBatchAudit(input.urls, {
      lang,
      concurrency: input.concurrency,
      auditImpl: audit,
    });
    return {
      batch,
      markdown: formatBatchMarkdown(batch, lang),
    };
  },
};
