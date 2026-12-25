/**
 * Core SEO & GEO (AI Search Visibility) audit logic — zero external dependencies.
 */

export const AI_BOTS = [
  "OAI-SearchBot",
  "GPTBot",
  "PerplexityBot",
  "Claude-SearchBot",
  "ClaudeBot",
  "Googlebot",
];

/**
 * Parse robots.txt and return blocked status per bot.
 * @param {string} content
 * @param {string[]} bots
 * @returns {Record<string, "allowed" | "blocked">}
 */
export function parseRobotsTxt(content, bots = AI_BOTS) {
  const groups = [];
  let currentAgents = [];
  let currentRules = [];

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.split("#")[0].trim();
    if (!line) {
      if (currentAgents.length > 0) {
        groups.push({ agents: currentAgents, rules: currentRules });
        currentAgents = [];
        currentRules = [];
      }
      continue;
    }
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim().toLowerCase();
    const val = line.slice(colonIdx + 1).trim();
    if (key === "user-agent") {
      if (currentRules.length > 0 && currentAgents.length > 0) {
        groups.push({ agents: currentAgents, rules: currentRules });
        currentAgents = [];
        currentRules = [];
      }
      currentAgents.push(val.toLowerCase());
    } else if (key === "disallow" || key === "allow") {
      currentRules.push({ type: key, path: val });
    }
  }
  if (currentAgents.length > 0) {
    groups.push({ agents: currentAgents, rules: currentRules });
  }

  const result = {};
  for (const bot of bots) {
    const botLower = bot.toLowerCase();
    const specific = groups.filter((g) => g.agents.includes(botLower));
    const wildcard = groups.filter((g) => g.agents.includes("*"));
    const matching = specific.length > 0 ? specific : wildcard;

    let blocked = false;
    for (const grp of matching) {
      const hasAllowRoot = grp.rules.some((r) => r.type === "allow" && r.path === "/");
      const hasDisallowRoot = grp.rules.some((r) => r.type === "disallow" && r.path === "/");
      if (hasDisallowRoot && !hasAllowRoot) {
        blocked = true;
      }
    }
    result[bot] = blocked ? "blocked" : "allowed";
  }
  return result;
}

function extractFirst(regex, text) {
  const m = text.match(regex);
  return m ? m[1].replace(/\s+/g, " ").trim() : "";
}

/**
 * Inspect raw HTML for SSR readability, meta tags, canonical, and JSON-LD schema.
 * @param {string} html
 */
export function analyzeHtml(html) {
  const title = extractFirst(/<title[^>]*>([\s\S]*?)<\/title>/i, html);
  const description =
    extractFirst(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i, html) ||
    extractFirst(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i, html);
  const robotsMeta =
    extractFirst(/<meta[^>]+name=["']robots["'][^>]+content=["']([^"']*)["']/i, html) ||
    extractFirst(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']robots["']/i, html);
  const canonical =
    extractFirst(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i, html) ||
    extractFirst(/<link[^>]+href=["']([^"']*)["'][^>]+rel=["']canonical["']/i, html);
  const ogTitle =
    extractFirst(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']*)["']/i, html) ||
    extractFirst(/<meta[^>]+content=["']([^"']*)["'][^>]+property=["']og:title["']/i, html);

  const h1Matches = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) =>
    m[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()
  );

  const jsonLdBlocks = [];
  let hasSameAs = false;
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(m[1].trim());
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        if (item && item["@type"]) jsonLdBlocks.push(String(item["@type"]));
        if (item && Array.isArray(item.sameAs) && item.sameAs.length > 0) hasSameAs = true;
      }
    } catch {
      jsonLdBlocks.push("INVALID_JSON");
    }
  }

  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const wordCount = stripped ? stripped.split(" ").length : 0;

  return {
    title,
    description,
    noindex: /noindex/i.test(robotsMeta),
    canonical,
    ogTitle,
    h1Count: h1Matches.length,
    firstH1: h1Matches[0] || "",
    wordCount,
    ssrReadable: wordCount >= 40 && (Boolean(title) || h1Matches.length > 0),
    jsonLdTypes: jsonLdBlocks,
    hasSameAs,
  };
}

/**
 * Score an audit report from 0 to 100 and emit actionable fixes.
 * @param {object} report
 */
export function scoreAudit(report) {
  let score = 0;
  const fixes = [];

  const bots = report.robots?.bots || {};
  const blockedSearchBots = ["OAI-SearchBot", "PerplexityBot", "Claude-SearchBot", "Googlebot"].filter(
    (b) => bots[b] === "blocked"
  );
  if (blockedSearchBots.length === 0) {
    score += 25;
  } else {
    fixes.push(`robots.txt icinde su arama botlarini ac: ${blockedSearchBots.join(", ")}`);
  }

  if (report.aiFetchStatus === 200) {
    score += 15;
  } else {
    fixes.push(`OAI-SearchBot istegi HTTP ${report.aiFetchStatus || "ERR"} dondu; WAF/Cloudflare kuralini kontrol et.`);
  }

  if (report.html?.ssrReadable && !report.html?.noindex) {
    score += 25;
  } else if (report.html?.noindex) {
    fixes.push("Sayfada meta robots=noindex var; dizine girmesi icin kaldir.");
  } else {
    fixes.push(`Ham HTML icinde yalniz ${report.html?.wordCount || 0} kelime var; ana metni SSR/SSG ile sunucudan bas.`);
  }

  if ((report.html?.jsonLdTypes || []).length > 0 && !report.html.jsonLdTypes.includes("INVALID_JSON")) {
    score += 15;
    if (!report.html.hasSameAs) {
      fixes.push("JSON-LD icine X/GitHub/LinkedIn baglantilari icin sameAs dizisi ekle.");
    }
  } else {
    fixes.push("Ana sayfaya Organization veya SoftwareApplication JSON-LD schema ekle.");
  }

  let tech = 0;
  if (report.html?.title) tech += 5;
  else fixes.push("<title> etiketi eksik.");
  if (report.html?.description) tech += 5;
  else fixes.push("<meta name=\"description\"> etiketi eksik.");
  if (report.html?.canonical) tech += 5;
  else fixes.push("<link rel=\"canonical\"> etiketi eksik.");
  if (report.sitemapStatus === 200) tech += 5;
  else fixes.push("/sitemap.xml bulunamadi veya erisilemiyor.");
  score += tech;

  return { score, fixes };
}

async function safeFetch(url, headers = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, { headers, redirect: "follow", signal: controller.signal });
    const text = await res.text();
    return { ok: res.ok, status: res.status, text };
  } catch (err) {
    return { ok: false, status: 0, text: "", error: String(err?.message || err) };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Run a live SEO + GEO audit against a target URL.
 * @param {string} targetUrl
 */
export async function auditSite(targetUrl) {
  const normalized = /^https?:\/\//i.test(targetUrl) ? targetUrl : `https://${targetUrl}`;
  const parsed = new URL(normalized);
  const origin = parsed.origin;

  const [pageRes, aiRes, robotsRes, sitemapRes] = await Promise.all([
    safeFetch(normalized, { "User-Agent": "Mozilla/5.0 (compatible; geo-check/0.1)" }),
    safeFetch(normalized, { "User-Agent": "OAI-SearchBot/1.0" }),
    safeFetch(`${origin}/robots.txt`),
    safeFetch(`${origin}/sitemap.xml`),
  ]);

  const bots = robotsRes.status === 200 ? parseRobotsTxt(robotsRes.text) : Object.fromEntries(AI_BOTS.map((b) => [b, "allowed"]));
  const htmlReport = analyzeHtml(pageRes.text || "");

  const report = {
    url: normalized,
    pageStatus: pageRes.status,
    aiFetchStatus: aiRes.status,
    robots: {
      found: robotsRes.status === 200,
      bots,
    },
    sitemapStatus: sitemapRes.status,
    html: htmlReport,
  };

  return { ...report, ...scoreAudit(report) };
}
