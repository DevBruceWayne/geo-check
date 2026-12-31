import { formatBacklinkPlanMarkdown, generateBacklinkArchitecture } from "../../backlinks.js";
import { formatBlogPlanMarkdown, generateBlogArchitecture } from "../../blog.js";
import { generateCitationPromptPack } from "../../generators.js";
import { formatPseoMarkdown, generatePseoPages } from "../../pseo.js";
import { InvalidToolArguments, requireString } from "../arguments.js";

export const citationPromptsTool = {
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
  run(input, { lang }) {
    requireString(input, "brand");
    return generateCitationPromptPack({
      brand: input.brand,
      siteUrl: input.siteUrl,
      category: input.category,
      lang,
    });
  },
};

export const blogPlanTool = {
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
  run(input, { lang }) {
    requireString(input, "projectDir");
    const plan = generateBlogArchitecture(input.projectDir, {
      siteUrl: input.siteUrl,
      audience: input.audience,
      lang,
    });
    return { plan, markdown: formatBlogPlanMarkdown(plan, lang) };
  },
};

export const backlinkPlanTool = {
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
  run(input, { lang }) {
    requireString(input, "projectDir");
    const plan = generateBacklinkArchitecture(input.projectDir, {
      siteUrl: input.siteUrl,
      lang,
    });
    return { plan, markdown: formatBacklinkPlanMarkdown(plan, lang) };
  },
};

export const pseoPlanTool = {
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
  run(input, { lang }) {
    const dataset = Array.isArray(input.rows) && input.rows.length > 0 ? input.rows : input.file;
    if (!dataset) {
      throw new InvalidToolArguments("Provide 'rows' array or 'file' path.");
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
    return {
      plan: {
        ...plan,
        pages: plan.pages.map(({ content, ...meta }) => meta),
      },
      markdown: formatPseoMarkdown(plan, lang),
    };
  },
};
