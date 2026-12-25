/**
 * Sitemap XML parser, soft-404 guard, AI-native content validators,
 * and X-Robots-Tag HTTP header parser — zero external dependencies.
 */

function looksLikeHtml(text, contentType = "") {
  if (/text\/html/i.test(String(contentType || ""))) return true;
  return /^\s*(?:<!doctype\s+html|<html\b)/i.test(String(text || ""));
}

/**
 * Parse XML sitemap (<urlset> or <sitemapindex>) and reject SPA soft-404 HTML responses.
 * @param {string} xml
 * @param {string} [baseOrigin]
 * @param {string} [contentType]
 */
export function parseSitemapXml(xml, baseOrigin = "", contentType = "") {
  const raw = String(xml || "");
  if (!raw.trim()) {
    return {
      valid: false,
      type: "invalid",
      isSoft404Html: false,
      count: 0,
      urls: [],
      sameOriginUrls: [],
    };
  }

  if (looksLikeHtml(raw, contentType)) {
    return {
      valid: false,
      type: "invalid",
      isSoft404Html: true,
      count: 0,
      urls: [],
      sameOriginUrls: [],
    };
  }

  const isUrlset = /<urlset\b/i.test(raw);
  const isIndex = /<sitemapindex\b/i.test(raw);
  if (!isUrlset && !isIndex) {
    return {
      valid: false,
      type: "invalid",
      isSoft404Html: false,
      count: 0,
      urls: [],
      sameOriginUrls: [],
    };
  }

  const seen = new Set();
  const urls = [];
  for (const m of raw.matchAll(/<loc[^>]*>([\s\S]*?)<\/loc>/gi)) {
    const candidate = m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").trim();
    if (!candidate) continue;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") continue;
      if (!seen.has(parsed.href)) {
        seen.add(parsed.href);
        urls.push(parsed.href);
      }
    } catch {
      // skip invalid loc URL
    }
  }

  let normalizedOrigin = "";
  if (baseOrigin) {
    try {
      normalizedOrigin = new URL(baseOrigin).origin;
    } catch {
      normalizedOrigin = "";
    }
  }

  const sameOriginUrls = normalizedOrigin
    ? urls.filter((u) => {
        try {
          return new URL(u).origin === normalizedOrigin;
        } catch {
          return false;
        }
      })
    : urls;

  return {
    valid: urls.length > 0 || isUrlset || isIndex,
    type: isIndex ? "sitemapindex" : "urlset",
    isSoft404Html: false,
    count: urls.length,
    urls,
    sameOriginUrls,
  };
}

/**
 * Extract all Sitemap: declarations from robots.txt content.
 * @param {string} robotsText
 * @returns {string[]}
 */
export function extractRobotsSitemaps(robotsText) {
  const sitemaps = [];
  const seen = new Set();
  for (const rawLine of String(robotsText || "").split(/\r?\n/)) {
    const line = rawLine.split("#")[0].trim();
    const m = line.match(/^sitemap:\s*(\S+)/i);
    if (!m) continue;
    const url = m[1].trim();
    if (url && !seen.has(url)) {
      seen.add(url);
      sitemaps.push(url);
    }
  }
  return sitemaps;
}

/**
 * Validate /llms.txt or /llms-full.txt Markdown content and reject SPA HTML soft-404s.
 * @param {string} text
 * @param {string} [contentType]
 */
export function validateLlmsTxt(text, contentType = "") {
  const raw = String(text || "");
  if (!raw.trim()) {
    return { valid: false, isSoft404Html: false, hasHeading: false, linkCount: 0, wordCount: 0 };
  }
  if (looksLikeHtml(raw, contentType)) {
    return { valid: false, isSoft404Html: true, hasHeading: false, linkCount: 0, wordCount: 0 };
  }

  const hasHeading = /^#\s+\S/m.test(raw);
  const linkCount = (raw.match(/\[[^\]]+\]\(https?:\/\/[^)]+\)/g) || []).length;
  const words = raw.replace(/\s+/g, " ").trim();
  const wordCount = words ? words.split(" ").length : 0;

  return {
    valid: (hasHeading || linkCount > 0) && wordCount >= 3,
    isSoft404Html: false,
    hasHeading,
    linkCount,
    wordCount,
  };
}

/**
 * Validate /.well-known/agent-card.json structure and reject SPA HTML soft-404s.
 * @param {string} text
 * @param {string} [contentType]
 */
export function validateAgentCard(text, contentType = "") {
  const raw = String(text || "");
  if (!raw.trim()) {
    return { valid: false, isSoft404Html: false, name: "", skillCount: 0 };
  }
  if (looksLikeHtml(raw, contentType)) {
    return { valid: false, isSoft404Html: true, name: "", skillCount: 0 };
  }

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { valid: false, isSoft404Html: false, name: "", skillCount: 0 };
    }
    const name = typeof parsed.name === "string" ? parsed.name.trim() : "";
    const hasEndpointOrDocs =
      (typeof parsed.url === "string" && parsed.url.trim().length > 0) ||
      (typeof parsed.documentationUrl === "string" && parsed.documentationUrl.trim().length > 0) ||
      Array.isArray(parsed.skills);
    return {
      valid: Boolean(name) && hasEndpointOrDocs,
      isSoft404Html: false,
      name,
      skillCount: Array.isArray(parsed.skills) ? parsed.skills.length : 0,
    };
  } catch {
    return { valid: false, isSoft404Html: false, name: "", skillCount: 0 };
  }
}

/**
 * Parse an HTTP X-Robots-Tag header (including bot-scoped directives).
 * @param {string} [headerValue]
 */
export function parseXRobotsTag(headerValue = "") {
  const raw = String(headerValue || "").trim();
  if (!raw) {
    return { raw: "", noindex: false, nofollow: false };
  }
  const lower = raw.toLowerCase();
  const directives = lower
    .split(/[,;\s]+/)
    .map((part) => part.replace(/^[a-z0-9_-]+:/, "").trim())
    .filter(Boolean);

  const hasNone = directives.includes("none");
  const noindex = hasNone || directives.includes("noindex");
  const nofollow = hasNone || directives.includes("nofollow");
  return { raw, noindex, nofollow };
}
