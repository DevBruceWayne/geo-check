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
 * Inspect raw HTML for SSR readability, meta tags, canonical, OG tags, citability, and JSON-LD schema.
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

  const h1Matches = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) =>
    m[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()
  );
  const headingMatches = [...html.matchAll(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/gi)].map((m) =>
    m[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()
  );
  const questionHeadings = headingMatches.filter((h) => h.includes("?")).length;
  const listOrTableCount =
    (html.match(/<(ul|ol|table)\b/gi) || []).length;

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
 * Score an audit report from 0 to 100 and emit actionable, platform-aware fixes.
 * @param {object} report
 * @param {"en" | "tr"} lang
 */
export function scoreAudit(report, lang = "en") {
  let score = 0;
  const fixes = [];
  const tr = lang === "tr";
  const platforms = report.platforms || [];

  const bots = report.robots?.bots || {};
  const blockedSearchBots = ["OAI-SearchBot", "PerplexityBot", "Claude-SearchBot", "Googlebot"].filter(
    (b) => bots[b] === "blocked"
  );
  if (blockedSearchBots.length === 0) {
    score += 25;
  } else {
    fixes.push(
      tr
        ? `robots.txt icinde su arama botlarini ac: ${blockedSearchBots.join(", ")}`
        : `Allow search crawlers in robots.txt: ${blockedSearchBots.join(", ")}`
    );
  }

  if (report.aiFetchStatus === 200 && (report.perplexityFetchStatus === undefined || report.perplexityFetchStatus === 200)) {
    score += 15;
  } else {
    const cfHint = platforms.includes("Cloudflare")
      ? tr
        ? " (Cloudflare Security -> Bots altinda AI search bot istisnasi ekle)"
        : " (Add an exception in Cloudflare Security -> Bots)"
      : "";
    if (report.aiFetchStatus !== 200) {
      fixes.push(
        tr
          ? `OAI-SearchBot istegi HTTP ${report.aiFetchStatus || "ERR"} dondu${cfHint}.`
          : `OAI-SearchBot returned HTTP ${report.aiFetchStatus || "ERR"}${cfHint}.`
      );
    }
    if (report.perplexityFetchStatus !== undefined && report.perplexityFetchStatus !== 200) {
      fixes.push(
        tr
          ? `PerplexityBot istegi HTTP ${report.perplexityFetchStatus || "ERR"} dondu${cfHint}.`
          : `PerplexityBot returned HTTP ${report.perplexityFetchStatus || "ERR"}${cfHint}.`
      );
    }
  }

  if (report.html?.ssrReadable && !report.html?.noindex) {
    score += 25;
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

  if ((report.html?.jsonLdTypes || []).length > 0 && !report.html.jsonLdTypes.includes("INVALID_JSON")) {
    score += 15;
    if (!report.html.hasSameAs) {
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

  let tech = 0;
  if (report.html?.title) tech += 5;
  else fixes.push(tr ? "<title> etiketi eksik." : "Missing <title> tag.");
  if (report.html?.description) tech += 5;
  else fixes.push(tr ? "<meta name=\"description\"> etiketi eksik." : "Missing <meta name=\"description\"> tag.");
  if (report.html?.canonical) tech += 5;
  else fixes.push(tr ? "<link rel=\"canonical\"> etiketi eksik." : "Missing <link rel=\"canonical\"> tag.");
  if (report.sitemapStatus === 200) tech += 5;
  else fixes.push(tr ? "/sitemap.xml bulunamadi veya erisilemiyor." : "/sitemap.xml not found or unreachable.");
  score += tech;

  if (report.llmsTxtStatus !== undefined && report.llmsTxtStatus !== 200) {
    fixes.push(
      tr
        ? "Onerilen: AI ajanlari icin kok dizine /llms.txt ekle (--fix ile uretilebilir)."
        : "Recommended: Add /llms.txt at site root for AI agents (generate with --fix)."
    );
  }

  return { score, fixes };
}

/**
 * Generate ready-to-use robots.txt, sitemap.xml, llms.txt, and JSON-LD snippets.
 * @param {object} report
 */
export function generateFixes(report) {
  const origin = new URL(report.url).origin;
  const siteName = report.html?.title || new URL(report.url).hostname;
  const desc = report.html?.description || `${siteName} official website.`;
  const today = new Date().toISOString().slice(0, 10);

  return {
    "robots.txt": `User-agent: *\nAllow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nUser-agent: Claude-SearchBot\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
    "sitemap.xml": `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${origin}/</loc>\n    <lastmod>${today}</lastmod>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`,
    "llms.txt": `# ${siteName}\n\n> ${desc}\n\n## Key Pages\n- [Home](${origin}/): Main overview and product details.\n`,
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
      `# Yerel Gorunurluk Kontrol Listesi (${name})`,
      ``,
      `Altin Kural: Isletme Adi, Adres ve Telefon (NAP) her 3 platformda harfi harfine ayni olmali.`,
      ``,
      `- [ ] **Google Business Profile (Google Maps + Gemini):** https://business.google.com`,
      `- [ ] **Bing Places (Edge + ChatGPT Arama):** https://www.bingplaces.com (Google profilinden tek tikla ice aktarilabilir)`,
      `- [ ] **Yandex Business (Yandex Maps):** https://yandex.com/business`,
      `- [ ] **Web Sitesi:** \`local-business.html\` JSON-LD blokunu ana sayfa \`<head>\` icine ekle.`,
    ].join("\n"),
  };
}

/**
 * Format an audit report as shareable Markdown.
 * @param {object} result
 * @param {"en" | "tr"} lang
 */
export function formatMarkdownReport(result, lang = "en") {
  const tr = lang === "tr";
  const botLines = Object.entries(result.robots?.bots || {})
    .map(([bot, status]) => `- **${bot}:** \`${status}\``)
    .join("\n");
  const fixLines =
    result.fixes.length > 0
      ? result.fixes.map((f) => `- [ ] ${f}`).join("\n")
      : tr
        ? "- [x] Temel SEO & GEO kontrollerinin tamami gecti."
        : "- [x] All core SEO & GEO checks passed.";

  return [
    tr ? `# SEO & GEO Denetim Raporu` : `# SEO & GEO Audit Report`,
    ``,
    `- **URL:** ${result.url}`,
    `- **${tr ? "Skor" : "Score"}:** **${result.score}/100**`,
    `- **${tr ? "Platform" : "Stack"}:** ${(result.platforms || []).join(", ")}`,
    `- **HTTP:** Page \`${result.pageStatus}\` | OAI-SearchBot \`${result.aiFetchStatus}\` | PerplexityBot \`${result.perplexityFetchStatus ?? "-"}\` | Sitemap \`${result.sitemapStatus}\` | llms.txt \`${result.llmsTxtStatus ?? "-"}\``,
    `- **${tr ? "Ham HTML Kelime" : "Raw HTML Words"}:** ${result.html.wordCount} | **SSR:** ${result.html.ssrReadable ? "YES" : "NO"}`,
    `- **JSON-LD:** ${result.html.jsonLdTypes.length ? result.html.jsonLdTypes.join(", ") : "(none)"}`,
    ``,
    tr ? `## AI Bot İzinleri (robots.txt)` : `## AI Bot Access (robots.txt)`,
    botLines,
    ``,
    tr ? `## Öncelikli Düzeltmeler` : `## Priority Fixes`,
    fixLines,
  ].join("\n");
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

  const [pageRes, aiRes, pplxRes, robotsRes, sitemapRes, llmsRes] = await Promise.all([
    safeFetch(normalized, { "User-Agent": "Mozilla/5.0 (compatible; geo-check/0.4)" }),
    safeFetch(normalized, { "User-Agent": "OAI-SearchBot/1.0" }),
    safeFetch(normalized, { "User-Agent": "PerplexityBot/1.0" }),
    safeFetch(`${origin}/robots.txt`),
    safeFetch(`${origin}/sitemap.xml`),
    safeFetch(`${origin}/llms.txt`),
  ]);

  const bots = robotsRes.status === 200 ? parseRobotsTxt(robotsRes.text) : Object.fromEntries(AI_BOTS.map((b) => [b, "allowed"]));
  const htmlReport = analyzeHtml(pageRes.text || "");
  const platforms = detectPlatform(pageRes.text || "", pageRes.headers || {});

  const report = {
    url: normalized,
    platforms,
    pageStatus: pageRes.status,
    aiFetchStatus: aiRes.status,
    perplexityFetchStatus: pplxRes.status,
    robots: {
      found: robotsRes.status === 200,
      bots,
    },
    sitemapStatus: sitemapRes.status,
    llmsTxtStatus: llmsRes.status,
    html: htmlReport,
    internalUrls: discoverInternalUrls(pageRes.text || "", normalized, 10),
  };

  return { ...report, ...scoreAudit(report, lang) };
}
