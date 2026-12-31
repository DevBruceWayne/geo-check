import { auditLocalSiteSignals, formatMapsPlanMarkdown, generateLocalMapsPlan } from "../../maps.js";
import { checkOmniPresence, formatPresenceMarkdown } from "../../presence.js";
import { InvalidToolArguments, requireString } from "../arguments.js";

export const mapsPlanTool = {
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
  async run(input, { lang, deps }) {
    requireString(input, "name");
    const audit = deps.auditLocalSiteSignals || auditLocalSiteSignals;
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
      ? await audit(input.auditTarget, {
          name: plan.name,
          city: plan.city,
          phone: plan.nap.phone,
          lang,
        })
      : null;
    return {
      plan,
      localAudit,
      markdown: formatMapsPlanMarkdown(plan, lang),
    };
  },
};

export const presenceMatrixTool = {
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
  async run(input, { lang, deps }) {
    const check = deps.checkOmniPresence || checkOmniPresence;
    if (!input.url && !input.name) {
      throw new InvalidToolArguments("Provide at least 'url' or 'name'.");
    }
    const report = await check({
      url: input.url || "",
      name: input.name || "",
      city: input.city || "",
      category: input.category || "",
      type: input.type || "auto",
      liveExternal: input.liveExternal === undefined ? true : Boolean(input.liveExternal),
      lang,
    });
    return {
      report,
      markdown: formatPresenceMarkdown(report, lang),
    };
  },
};
