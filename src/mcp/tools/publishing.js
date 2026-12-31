import { generateFrameworkFixes, generateLocalPack } from "../../generators.js";
import { submitIndexNow } from "../../indexnow.js";
import { listBundledSkills } from "../../skills.js";
import { EVIDENCE_RULES, OFFICIAL_SPECS, generateAgentRulesFile } from "../../specs.js";
import { InvalidToolArguments, requireString } from "../arguments.js";

export const generateFixesTool = {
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
  run(input) {
    requireString(input, "url");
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
    return { framework, policy, files };
  },
};

export const pingIndexNowTool = {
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
  run(input, { deps }) {
    const submit = deps.submitIndexNow || submitIndexNow;
    if (!input.host || !input.key || !Array.isArray(input.urls)) {
      throw new InvalidToolArguments("Parameters 'host', 'key', and 'urls' array are required.");
    }
    const dryRun = input.dryRun === undefined ? true : Boolean(input.dryRun);
    return submit({
      host: input.host,
      key: input.key,
      keyLocation: input.keyLocation,
      urls: input.urls,
      dryRun,
    });
  },
};

export const listSkillsTool = {
  name: "geo_list_skills",
  description:
    "List the bundled Turkish heritage SEO & AI visibility agent skills (fatih, alparslan, bilge, piri, ulak, gozcu, geo-visibility).",
  inputSchema: {
    type: "object",
    properties: {
      lang: { type: "string", enum: ["en", "tr"], description: "Display language (en or tr)." },
    },
  },
  run(_input, { lang, deps }) {
    const list = deps.listBundledSkills || listBundledSkills;
    const skills = list().map((s) => ({
      name: s.name,
      title: lang === "tr" ? s.trTitle : s.title,
      role: s.role,
      description: lang === "tr" ? s.trDescription : s.description,
      flagship: s.flagship,
    }));
    return { skills };
  },
};

export const officialRulesTool = {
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
  run(input, { lang }) {
    const target = input.target || "markdown";
    const content = generateAgentRulesFile(target, {
      siteUrl: input.siteUrl || "https://example.com",
      lang,
    });
    return {
      target,
      specs: OFFICIAL_SPECS,
      ruleCount: EVIDENCE_RULES.length,
      rules: EVIDENCE_RULES.map(({ matchPattern, ...rest }) => rest),
      content,
    };
  },
};
