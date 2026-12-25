/**
 * Core SEO & GEO (AI Search Visibility) live URL audit engine — zero external dependencies.
 */

export { generateFixes, generateLocalPack } from "./generators.js";
export { formatMarkdownReport } from "./report.js";

export const AI_BOTS = [
  "OAI-SearchBot",
  "GPTBot",
  "ChatGPT-User",
  "PerplexityBot",
  "Claude-SearchBot",
  "ClaudeBot",
  "Applebot-Extended",
  "Google-Extended",
  "Googlebot",
  "Bingbot",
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

function extractMeta(attrName, attrValue, html) {
  const esc = attrValue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return (
    extractFirst(new RegExp(`<meta[^>]+${attrName}=["']${esc}["'][^>]+content=["']([^"']*)["']`, "i"), html) ||
    extractFirst(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+${attrName}=["']${esc}["']`, "i"), html)
  );
}

/**
 * Detect the underlying web platform / stack from HTML and HTTP headers.
 * @param {string} html
 * @param {Record<string, string>} headers
 * @returns {string[]}
 */
export function detectPlatform(html, headers = {}) {
  const detected = [];
  const server = (headers["server"] || "").toLowerCase();
  const powered = (headers["x-powered-by"] || "").toLowerCase();

  if (server.includes("cloudflare") || headers["cf-ray"]) detected.push("Cloudflare");
  if (html.includes("__NEXT_DATA__") || powered.includes("next.js")) detected.push("Next.js");
  if (html.includes("wp-content/") || html.includes("wp-includes/")) detected.push("WordPress");
  if (html.includes("cdn.shopify.com") || headers["x-shopify-stage"]) detected.push("Shopify");
  if (/<div[^>]+id=["'](root|app)["'][^>]*><\/div>/i.test(html) && !html.includes("__NEXT_DATA__")) {
    detected.push("Client-Side SPA");
  }
  if (detected.length === 0) detected.push("Static / Custom HTML");
  return detected;
}

/**
 * Inspect raw HTML for SSR readability, meta tags, canonical, OG/Twitter tags, citability, and JSON-LD schema.
 * @param {string} html
 */
export function analyzeHtml(html) {
  const title = extractFirst(/<title[^>]*>([\s\S]*?)<\/title>/i, html);
  const description = extractMeta("name", "description", html);
  const robotsMeta = extractMeta("name", "robots", html);
  const canonical =
    extractFirst(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i, html) ||
    extractFirst(/<link[^>]+href=["']([^"']*)["'][^>]+rel=["']canonical["']/i, html);
  const ogTitle = extractMeta("property", "og:title", html);
  const ogDescription = extractMeta("property", "og:description", html);
  const ogImage = extractMeta("property", "og:image", html);
  const twitterCard = extractMeta("name", "twitter:card", html);

  const h1Matches = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) =>
    m[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()
  );
  const headingMatches = [...html.matchAll(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/gi)].map((m) =>
    m[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()
  );
  const questionHeadings = headingMatches.filter((h) => h.includes("?")).length;
  const listOrTableCount = (html.match(/<(ul|ol|table)\b/gi) || []).length;

  const imgTags = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const imgsWithAlt = imgTags.filter((tag) => /\balt=["'][^"']+["']/i.test(tag)).length;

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
    ogDescription,
    ogImage,
    twitterCard,
    h1Count: h1Matches.length,
    firstH1: h1Matches[0] || "",
    questionHeadings,
    listOrTableCount,
    imgCount: imgTags.length,
    imgsWithAlt,
    wordCount,
    ssrReadable: wordCount >= 40 && (Boolean(title) || h1Matches.length > 0),
    jsonLdTypes: jsonLdBlocks,
    hasSameAs,
  };
}

/**
 * Extract unique same-origin internal page URLs from raw HTML.
 * @param {string} html
 * @param {string} baseUrl
 * @param {number} limit
 * @returns {string[]}
 */
export function discoverInternalUrls(html, baseUrl, limit = 5) {
  const origin = new URL(baseUrl).origin;
  const seen = new Set([new URL(baseUrl).href]);
  const found = [];

  for (const m of html.matchAll(/<a[^>]+href=["']([^"'#?]+)["']/gi)) {
    const raw = m[1].trim();
    if (!raw || raw.startsWith("mailto:") || raw.startsWith("tel:") || raw.startsWith("javascript:")) continue;
    try {
      const resolved = new URL(raw, origin);
      if (resolved.origin !== origin) continue;
      if (/\.(png|jpe?g|gif|svg|webp|ico|css|js|pdf|zip|xml|txt)$/i.test(resolved.pathname)) continue;
      if (!seen.has(resolved.href)) {
        seen.add(resolved.href);
        found.push(resolved.href);
        if (found.length >= limit) break;
      }
    } catch {
      // ignore invalid href
    }
  }
  return found;
}

/**
 * Score an audit report across 6 transparent categories totaling 100 points.
 * @param {object} report
 * @param {"en" | "tr"} lang
 */
export function scoreAudit(report, lang = "en") {
  const fixes = [];
  const tr = lang === "tr";
  const platforms = report.platforms || [];

  // 1. AI Crawler & WAF Access (20 pts)
  let crawlerPts = 0;
  const bots = report.robots?.bots || {};
  const blockedSearchBots = ["OAI-SearchBot", "PerplexityBot", "Claude-SearchBot", "Googlebot"].filter(
    (b) => bots[b] === "blocked"
  );
  if (blockedSearchBots.length === 0) {
    crawlerPts += 10;
  } else {
    fixes.push(
      tr
        ? `robots.txt icinde su arama botlarini ac: ${blockedSearchBots.join(", ")}`
        : `Allow search crawlers in robots.txt: ${blockedSearchBots.join(", ")}`
    );
  }

  const aiOk = report.aiFetchStatus === 200;
  const pplxOk = report.perplexityFetchStatus === undefined || report.perplexityFetchStatus === 200;
  const claudeOk = report.claudeFetchStatus === undefined || report.claudeFetchStatus === 200;
  if (aiOk && pplxOk && claudeOk) {
    crawlerPts += 10;
  } else {
    const cfHint = platforms.includes("Cloudflare")
      ? tr
        ? " (Cloudflare Security -> Bots altinda AI search bot istisnasi ekle)"
        : " (Add an exception in Cloudflare Security -> Bots)"
      : "";
    if (!aiOk) {
      fixes.push(
        tr
          ? `OAI-SearchBot istegi HTTP ${report.aiFetchStatus || "ERR"} dondu${cfHint}.`
          : `OAI-SearchBot returned HTTP ${report.aiFetchStatus || "ERR"}${cfHint}.`
      );
    }
    if (!pplxOk) {
      fixes.push(
        tr
          ? `PerplexityBot istegi HTTP ${report.perplexityFetchStatus || "ERR"} dondu${cfHint}.`
          : `PerplexityBot returned HTTP ${report.perplexityFetchStatus || "ERR"}${cfHint}.`
      );
    }
    if (!claudeOk) {
      fixes.push(
        tr
          ? `Claude-SearchBot istegi HTTP ${report.claudeFetchStatus || "ERR"} dondu${cfHint}.`
          : `Claude-SearchBot returned HTTP ${report.claudeFetchStatus || "ERR"}${cfHint}.`
      );
    }
  }

  // 2. No-JS Readability / SSR (20 pts)
  let readabilityPts = 0;
  if (report.html?.ssrReadable && !report.html?.noindex) {
    readabilityPts = 20;
  } else if (report.html?.noindex) {
    fixes.push(
      tr
        ? "Sayfada meta robots=noindex var; dizine girmesi icin kaldir."
        : "Remove meta robots=noindex so search engines and AI can index this page."
    );
  } else {
    const spaHint = platforms.includes("Client-Side SPA")
      ? tr
        ? " (SPA tespit edildi: Astro/Next.js SSR veya pre-render ekle)"
        : " (Client-Side SPA detected: add SSR/SSG pre-rendering)"
      : "";
    fixes.push(
      tr
        ? `Ham HTML icinde yalniz ${report.html?.wordCount || 0} kelime var; ana metni SSR/SSG ile sunucudan bas${spaHint}.`
        : `Raw HTML only contains ${report.html?.wordCount || 0} words; server-render key copy${spaHint}.`
    );
  }

  // 3. Structured Data / Schema (15 pts)
  let schemaPts = 0;
  if ((report.html?.jsonLdTypes || []).length > 0 && !report.html.jsonLdTypes.includes("INVALID_JSON")) {
    schemaPts += 10;
    if (report.html.hasSameAs) {
      schemaPts += 5;
    } else {
      fixes.push(
        tr
          ? "JSON-LD icine X/GitHub/LinkedIn baglantilari icin sameAs dizisi ekle."
          : "Add sameAs social/GitHub profile links inside your JSON-LD schema."
      );
    }
  } else {
    fixes.push(
      tr
        ? "Ana sayfaya Organization veya SoftwareApplication JSON-LD schema ekle."
        : "Add Organization or SoftwareApplication JSON-LD schema to the page."
    );
  }

  // 4. Technical Basics (20 pts)
  let technicalPts = 0;
  if (report.html?.title) technicalPts += 4;
  else fixes.push(tr ? "<title> etiketi eksik." : "Missing <title> tag.");
  if (report.html?.description) technicalPts += 4;
  else fixes.push(tr ? '<meta name="description"> etiketi eksik.' : 'Missing <meta name="description"> tag.');
  if (report.html?.canonical) technicalPts += 4;
  else fixes.push(tr ? '<link rel="canonical"> etiketi eksik.' : 'Missing <link rel="canonical"> tag.');
  if (report.sitemapStatus === 200) technicalPts += 4;
  else fixes.push(tr ? "/sitemap.xml bulunamadi veya erisilemiyor." : "/sitemap.xml not found or unreachable.");
  if (report.html?.ogTitle || report.html?.ogImage) technicalPts += 4;
  else fixes.push(tr ? "Open Graph (og:title / og:image) etiketleri eksik." : "Missing Open Graph (og:title / og:image) tags.");

  // 5. AI-Native Discovery (15 pts)
  let aiNativePts = 0;
  if (report.llmsTxtStatus === 200) aiNativePts += 7;
  else fixes.push(tr ? "/llms.txt bulunamadi (geo-check fix ile uretilebilir)." : "Missing /llms.txt for AI agents (generate with geo-check fix).");
  if (report.llmsFullTxtStatus === 200) aiNativePts += 4;
  else fixes.push(tr ? "/llms-full.txt bulunamadi." : "Missing /llms-full.txt expanded AI context file.");
  if (report.agentCardStatus === 200) aiNativePts += 4;
  else fixes.push(tr ? "/.well-known/agent-card.json bulunamadi." : "Missing /.well-known/agent-card.json discovery descriptor.");

  // 6. Citability (10 pts)
  let citabilityPts = 0;
  if ((report.html?.questionHeadings || 0) > 0 || (report.html?.listOrTableCount || 0) > 0) {
    citabilityPts += 5;
  } else {
    fixes.push(
      tr
        ? "AI alintilanabilirligi icin soru basliklari (h2/h3 ?) veya liste/tablo ekle."
        : "Add question headings (h2/h3 ?) or structured lists/tables to improve AI citability."
    );
  }
  const imgCount = report.html?.imgCount || 0;
  const imgRatio = imgCount === 0 ? 1 : (report.html?.imgsWithAlt || 0) / imgCount;
  if (imgRatio >= 0.8) {
    citabilityPts += 5;
  } else {
    fixes.push(
      tr
        ? `Gorsellerin %${Math.round(imgRatio * 100)}'inde alt metni var; en az %80'ine aciklayici alt ekle.`
        : `Only ${Math.round(imgRatio * 100)}% of images have alt text; target >= 80%.`
    );
  }

  const score = crawlerPts + readabilityPts + schemaPts + technicalPts + aiNativePts + citabilityPts;
  return {
    score,
    categories: {
      crawlers: { score: crawlerPts, max: 20 },
      readability: { score: readabilityPts, max: 20 },
      schema: { score: schemaPts, max: 15 },
      technical: { score: technicalPts, max: 20 },
      aiNative: { score: aiNativePts, max: 15 },
      citability: { score: citabilityPts, max: 10 },
    },
    fixes,
  };
}

async function safeFetch(url, headers = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, { headers, redirect: "follow", signal: controller.signal });
    const text = await res.text();
    const resHeaders = {};
    res.headers.forEach((v, k) => {
      resHeaders[k.toLowerCase()] = v;
    });
    return { ok: res.ok, status: res.status, text, headers: resHeaders };
  } catch (err) {
    return { ok: false, status: 0, text: "", headers: {}, error: String(err?.message || err) };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Run a live SEO + GEO audit against a target URL.
 * @param {string} targetUrl
 * @param {"en" | "tr"} lang
 */
export async function auditSite(targetUrl, lang = "en") {
  const normalized = /^https?:\/\//i.test(targetUrl) ? targetUrl : `https://${targetUrl}`;
  const parsed = new URL(normalized);
  const origin = parsed.origin;

  const [pageRes, aiRes, pplxRes, claudeRes, robotsRes, sitemapRes, llmsRes, llmsFullRes, agentCardRes] =
    await Promise.all([
      safeFetch(normalized, { "User-Agent": "Mozilla/5.0 (compatible; geo-check/1.0)" }),
      safeFetch(normalized, { "User-Agent": "OAI-SearchBot/1.0" }),
      safeFetch(normalized, { "User-Agent": "PerplexityBot/1.0" }),
      safeFetch(normalized, { "User-Agent": "Claude-SearchBot/1.0" }),
      safeFetch(`${origin}/robots.txt`),
      safeFetch(`${origin}/sitemap.xml`),
      safeFetch(`${origin}/llms.txt`),
      safeFetch(`${origin}/llms-full.txt`),
      safeFetch(`${origin}/.well-known/agent-card.json`),
    ]);

  const bots =
    robotsRes.status === 200
      ? parseRobotsTxt(robotsRes.text)
      : Object.fromEntries(AI_BOTS.map((b) => [b, "allowed"]));
  const htmlReport = analyzeHtml(pageRes.text || "");
  const platforms = detectPlatform(pageRes.text || "", pageRes.headers || {});

  const report = {
    url: normalized,
    platforms,
    pageStatus: pageRes.status,
    aiFetchStatus: aiRes.status,
    perplexityFetchStatus: pplxRes.status,
    claudeFetchStatus: claudeRes.status,
    robots: {
      found: robotsRes.status === 200,
      bots,
    },
    sitemapStatus: sitemapRes.status,
    llmsTxtStatus: llmsRes.status,
    llmsFullTxtStatus: llmsFullRes.status,
    agentCardStatus: agentCardRes.status,
    html: htmlReport,
    internalUrls: discoverInternalUrls(pageRes.text || "", normalized, 10),
  };

  return { ...report, ...scoreAudit(report, lang) };
}
