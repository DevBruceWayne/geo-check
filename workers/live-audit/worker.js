/**
 * Zero-dependency Cloudflare Worker Live Audit API & SVG Badge endpoint for geo-check.
 * Strict SSRF protection blocks localhost, private IPv4/IPv6 ranges, and non-HTTP schemes.
 */

const WORKER_VERSION = "4.4.0";
const FETCH_TIMEOUT_MS = 7000;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const CORE_BOTS = [
  "Googlebot",
  "Bingbot",
  "OAI-SearchBot",
  "PerplexityBot",
  "Claude-SearchBot",
  "Google-Extended",
];

/**
 * Return true when a hostname is a private, loopback, link-local, or internal target (SSRF guard).
 * @param {string} hostname
 */
export function isBlockedHost(hostname) {
  const host = String(hostname || "").trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) return true;
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "metadata.google.internal"
  ) {
    return true;
  }

  // IPv4 private / loopback / link-local / unspecified
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [, a, b] = ipv4.map(Number);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }

  // IPv6 loopback / unique local / link-local
  if (
    host === "::" ||
    host === "::1" ||
    host === "0:0:0:0:0:0:0:1" ||
    /^fc[0-9a-f]{2}:/i.test(host) ||
    /^fd[0-9a-f]{2}:/i.test(host) ||
    /^fe80:/i.test(host)
  ) {
    return true;
  }

  return false;
}

function escapeXml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderBadgeSvg(score, label = "GEO Score") {
  const safeScore = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  const color = safeScore >= 85 ? "#0F766E" : safeScore >= 65 ? "#B45309" : "#B91C1C";
  const valueText = `${safeScore}/100`;
  const labelW = Math.max(70, Math.round(label.length * 6.8 + 16));
  const valueW = Math.max(54, Math.round(valueText.length * 7.2 + 14));
  const totalW = labelW + valueW;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="22" role="img" aria-label="${escapeXml(label)}: ${escapeXml(valueText)}">
  <rect width="${labelW}" height="22" rx="3" fill="#161514"/>
  <rect x="${labelW}" width="${valueW}" height="22" rx="3" fill="${color}"/>
  <rect x="${labelW}" width="4" height="22" fill="${color}"/>
  <g fill="#FFFFFF" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">
    <text x="${Math.round(labelW / 2)}" y="15">${escapeXml(label)}</text>
    <text x="${Math.round(labelW + valueW / 2)}" y="15" font-weight="700">${escapeXml(valueText)}</text>
  </g>
</svg>`;
}

async function safeFetch(url, fetchImpl, headers = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetchImpl(url, {
      redirect: "follow",
      signal: ctrl.signal,
      headers: { "User-Agent": "geo-check-live-audit/4.4", ...headers },
    });
    const text = await res.text();
    const contentType = res.headers?.get?.("content-type") || "";
    const xRobots = res.headers?.get?.("x-robots-tag") || "";
    const contentEncoding = res.headers?.get?.("content-encoding") || "";
    const cacheControl = res.headers?.get?.("cache-control") || "";
    const etag = res.headers?.get?.("etag") || "";
    const hsts = res.headers?.get?.("strict-transport-security") || "";
    const nosniff = res.headers?.get?.("x-content-type-options") || "";
    const csp = res.headers?.get?.("content-security-policy") || "";
    const referrerPolicy = res.headers?.get?.("referrer-policy") || "";
    return { ok: res.ok, status: res.status, text, contentType, xRobots, contentEncoding, cacheControl, etag, hsts, nosniff, csp, referrerPolicy };
  } catch (err) {
    return { ok: false, status: 0, text: "", contentType: "", xRobots: "", contentEncoding: "", cacheControl: "", etag: "", hsts: "", nosniff: "", csp: "", referrerPolicy: "", error: err?.message || String(err) };
  } finally {
    clearTimeout(timer);
  }
}

function parseRobotsBots(robotsText) {
  const lines = String(robotsText || "")
    .split(/\r?\n/)
    .map((l) => l.replace(/#.*/, "").trim())
    .filter(Boolean);

  const rules = new Map();
  let currentAgents = [];
  for (const line of lines) {
    const [rawKey, ...rest] = line.split(":");
    if (!rawKey || rest.length === 0) continue;
    const key = rawKey.trim().toLowerCase();
    const val = rest.join(":").trim();
    if (key === "user-agent") {
      if (currentAgents.length && rules.get(currentAgents[0])?._hasRule) currentAgents = [];
      const agent = val.toLowerCase();
      currentAgents.push(agent);
      if (!rules.has(agent)) rules.set(agent, { disallowRoot: false, allowRoot: false, _hasRule: false });
    } else if ((key === "disallow" || key === "allow") && currentAgents.length) {
      for (const ag of currentAgents) {
        const entry = rules.get(ag);
        entry._hasRule = true;
        if (key === "disallow" && val === "/") entry.disallowRoot = true;
        if (key === "allow" && val === "/") entry.allowRoot = true;
      }
    }
  }

  const wildcardBlocked = Boolean(rules.get("*")?.disallowRoot && !rules.get("*")?.allowRoot);
  const bots = {};
  for (const bot of CORE_BOTS) {
    const specific = rules.get(bot.toLowerCase());
    if (specific) {
      bots[bot] = specific.disallowRoot && !specific.allowRoot ? "blocked" : "allowed";
    } else {
      bots[bot] = wildcardBlocked ? "blocked" : "allowed";
    }
  }
  return bots;
}

function looksLikeHtml(text, contentType) {
  return /text\/html/i.test(contentType) || /^\s*(?:<!doctype\s+html|<html\b)/i.test(text);
}

/**
 * Lightweight 6-category SEO & GEO live audit suitable for edge Workers (zero Node APIs).
 * @param {string} targetUrl
 * @param {typeof fetch} [fetchImpl]
 */
export async function auditUrlLite(targetUrl, fetchImpl = fetch) {
  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch {
    throw new Error("Invalid URL format.");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Only http:// and https:// URLs are allowed.");
  }
  if (isBlockedHost(parsed.hostname)) {
    throw new Error("Private, loopback, and internal hosts are blocked.");
  }

  const origin = parsed.origin;
  const normalizedUrl = parsed.toString();

  const [pageRes, robotsRes, sitemapRes, llmsRes, llmsFullRes, cardRes] = await Promise.all([
    safeFetch(normalizedUrl, fetchImpl),
    safeFetch(`${origin}/robots.txt`, fetchImpl),
    safeFetch(`${origin}/sitemap.xml`, fetchImpl),
    safeFetch(`${origin}/llms.txt`, fetchImpl),
    safeFetch(`${origin}/llms-full.txt`, fetchImpl),
    safeFetch(`${origin}/.well-known/agent-card.json`, fetchImpl),
  ]);

  const bots = parseRobotsBots(robotsRes.ok ? robotsRes.text : "");
  const robotsOk = robotsRes.status === 200 && !looksLikeHtml(robotsRes.text, robotsRes.contentType);
  const sitemapOk = sitemapRes.status === 200 && /<(?:urlset|sitemapindex)\b/i.test(sitemapRes.text);
  const llmsOk = llmsRes.status === 200 && llmsRes.text.trim().length > 20 && !looksLikeHtml(llmsRes.text, llmsRes.contentType);
  const llmsFullOk = llmsFullRes.status === 200 && llmsFullRes.text.trim().length > 40 && !looksLikeHtml(llmsFullRes.text, llmsFullRes.contentType);
  let cardOk = false;
  if (cardRes.status === 200 && !looksLikeHtml(cardRes.text, cardRes.contentType)) {
    try {
      const card = JSON.parse(cardRes.text);
      cardOk = Boolean(card && card.name && card.url);
    } catch {
      cardOk = false;
    }
  }

  const html = pageRes.text || "";
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, " ").trim() : "";
  const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)
    || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i);
  const description = descMatch ? descMatch[1].trim() : "";
  const hasCanonical = /<link[^>]+rel=["']canonical["']/i.test(html);
  const hasOgTitle = /<meta[^>]+property=["']og:title["']/i.test(html);
  const hasJsonLd = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/i.test(html);
  const hasNoindex = /\bnoindex\b/i.test(pageRes.xRobots) || /<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html);

  const visibleText = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const wordCount = visibleText ? visibleText.split(/\s+/).length : 0;

  const fixes = [];
  let crawlers = 0;
  if (robotsOk) crawlers += 8;
  else fixes.push("Serve a valid /robots.txt (plain text, non-HTML).");
  if (bots["OAI-SearchBot"] === "allowed" && bots.PerplexityBot === "allowed" && bots["Claude-SearchBot"] === "allowed") {
    crawlers += 12;
  } else {
    fixes.push("Allow OAI-SearchBot, PerplexityBot, and Claude-SearchBot in robots.txt.");
  }

  let readability = 0;
  if (pageRes.status === 200) readability += 8;
  else fixes.push(`Homepage returned HTTP ${pageRes.status || "ERR"}.`);
  if (wordCount >= 120) readability += 12;
  else if (wordCount >= 40) readability += 6;
  else fixes.push(`Thin raw HTML (${wordCount} words); ensure SSR/SSG copy.`);

  let schema = 0;
  if (hasJsonLd) schema += 15;
  else fixes.push("Add Organization or SoftwareApplication JSON-LD schema.");

  let technical = 0;
  if (title.length >= 10) technical += 5;
  else fixes.push("Add a descriptive <title> tag.");
  if (description.length >= 50) technical += 5;
  else fixes.push("Add a 50-160 character meta description.");
  if (hasCanonical && !hasNoindex) technical += 5;
  else fixes.push(hasNoindex ? "Remove accidental noindex directive." : "Add a canonical <link> tag.");
  if (sitemapOk) technical += 5;
  else fixes.push("Serve a valid XML /sitemap.xml.");

  let aiNative = 0;
  if (llmsOk) aiNative += 7;
  else fixes.push("Publish a clean Markdown /llms.txt.");
  if (llmsFullOk) aiNative += 4;
  else fixes.push("Publish /llms-full.txt for expanded AI context.");
  if (cardOk) aiNative += 4;
  else fixes.push("Publish /.well-known/agent-card.json.");

  let citability = 0;
  if (hasOgTitle) citability += 5;
  else fixes.push("Add Open Graph tags (og:title, og:description, og:image).");
  if (wordCount >= 200 && /\b(?:202\d|\d+%)\b/.test(visibleText)) citability += 5;
  else if (wordCount >= 100) citability += 3;

  const score = crawlers + readability + schema + technical + aiNative + citability;

  return {
    url: normalizedUrl,
    score,
    pageStatus: pageRes.status,
    title,
    wordCount,
    categories: {
      crawlers: { score: crawlers, max: 20 },
      readability: { score: readability, max: 20 },
      schema: { score: schema, max: 15 },
      technical: { score: technical, max: 20 },
      aiNative: { score: aiNative, max: 15 },
      citability: { score: citability, max: 10 },
    },
    files: {
      robots: robotsOk,
      sitemap: sitemapOk,
      llmsTxt: llmsOk,
      llmsFullTxt: llmsFullOk,
      agentCard: cardOk,
      jsonLd: hasJsonLd,
    },
    bots,
    fixes,
    measuredAt: new Date().toISOString(),
  };
}

/**
 * Lightweight edge Page Vitals, HTML Budget & Security Header audit (zero Node APIs).
 * @param {string} targetUrl
 * @param {typeof fetch} [fetchImpl]
 */
export async function auditVitalsLite(targetUrl, fetchImpl = fetch) {
  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch {
    throw new Error("Invalid URL format.");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Only http:// and https:// URLs are allowed.");
  }
  if (isBlockedHost(parsed.hostname)) {
    throw new Error("Private, loopback, and internal hosts are blocked.");
  }

  const normalizedUrl = parsed.toString();
  const started = Date.now();
  const pageRes = await safeFetch(normalizedUrl, fetchImpl, {
    "accept-encoding": "gzip, deflate, br",
  });
  const ttfbMs = Date.now() - started;
  const html = pageRes.text || "";
  const htmlKb = Math.round((new TextEncoder().encode(html).length / 1024) * 10) / 10;

  const headMatch = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
  const headHtml = headMatch ? headMatch[1] : html.slice(0, 8000);
  const headScripts = [...headHtml.matchAll(/<script\b([^>]*)>/gi)].map((m) => m[1]);
  const blockingScripts = headScripts.filter(
    (attrs) => /\bsrc\s*=\s*["'][^"']+["']/i.test(attrs) && !/\b(async|defer)\b/i.test(attrs) && !/\btype\s*=\s*["']module["']/i.test(attrs)
  ).length;
  const stylesheetCount = (html.match(/<link\b[^>]*rel\s*=\s*["']stylesheet["'][^>]*>/gi) || []).length;
  const hasViewport = /<meta\b[^>]*name\s*=\s*["']viewport["']/i.test(html);
  const imgTags = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const imgsMissingDimensions = imgTags.filter(
    (tag) => !(/\bwidth\s*=\s*["']?\d+/i.test(tag) && /\bheight\s*=\s*["']?\d+/i.test(tag))
  ).length;
  const domElements = (html.match(/<[a-z][a-z0-9-]*\b/gi) || []).length;
  const isCompressed = /\b(br|gzip|zstd|deflate)\b/i.test(pageRes.contentEncoding || "");
  const hasCaching = Boolean(pageRes.cacheControl || pageRes.etag);
  const isHttps = normalizedUrl.startsWith("https://");
  const hasHsts = Boolean(pageRes.hsts);
  const hasNosniff = /nosniff/i.test(pageRes.nosniff || "");
  const hasCspOrReferrer = Boolean(pageRes.csp || pageRes.referrerPolicy);

  const fixes = [];
  let ttfbPts = ttfbMs <= 600 ? 20 : ttfbMs <= 1200 ? 14 : ttfbMs <= 2500 ? 8 : 0;
  if (ttfbPts < 14) fixes.push(`Slow TTFB (${ttfbMs} ms); enable edge caching.`);

  let payloadPts = (htmlKb <= 150 ? 8 : htmlKb <= 300 ? 4 : 0) + (isCompressed ? 7 : 0);
  if (htmlKb > 150) fixes.push(`Trim HTML payload (${htmlKb} KB > 150 KB).`);
  if (!isCompressed) fixes.push("Enable Brotli or gzip compression.");

  let renderPts = 20;
  if (blockingScripts > 0) {
    renderPts -= Math.min(12, blockingScripts * 6);
    fixes.push(`Found ${blockingScripts} render-blocking <script> tag(s) in <head>.`);
  }
  if (stylesheetCount > 3) {
    renderPts -= Math.min(8, (stylesheetCount - 3) * 2);
  }
  renderPts = Math.max(0, renderPts);

  let stabilityPts = (hasViewport ? 5 : 0) + (imgTags.length === 0 || imgsMissingDimensions === 0 ? 6 : 0) + 4;
  if (!hasViewport) fixes.push("Add <meta name=\"viewport\">.");
  if (imgsMissingDimensions > 0) fixes.push(`Add width/height to ${imgsMissingDimensions} image(s) to prevent CLS.`);

  let domCachePts = (domElements <= 1500 ? 8 : domElements <= 2500 ? 4 : 0) + (hasCaching ? 7 : 0);
  if (!hasCaching) fixes.push("Add Cache-Control or ETag header.");

  let secPts = (isHttps ? 5 : 0) + (hasHsts ? 4 : 0) + (hasNosniff ? 3 : 0) + (hasCspOrReferrer ? 3 : 0);
  if (!isHttps) fixes.push("Serve page over HTTPS.");

  const score = Math.max(0, Math.min(100, ttfbPts + payloadPts + renderPts + stabilityPts + domCachePts + secPts));
  return {
    url: normalizedUrl,
    score,
    pageStatus: pageRes.status,
    metrics: {
      ttfbMs,
      htmlKb,
      isCompressed,
      blockingScripts,
      stylesheetCount,
      hasViewport,
      imgCount: imgTags.length,
      imgsMissingDimensions,
      domElements,
      hasCaching,
      isHttps,
      hasHsts,
      hasNosniff,
      hasCspOrReferrer,
    },
    categories: {
      ttfb: { score: ttfbPts, max: 20 },
      payload: { score: payloadPts, max: 15 },
      renderBlocking: { score: renderPts, max: 20 },
      layoutStability: { score: stabilityPts, max: 15 },
      domAndCaching: { score: domCachePts, max: 15 },
      security: { score: secPts, max: 15 },
    },
    fixes,
    measuredAt: new Date().toISOString(),
  };
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

export default {
  async fetch(request) {
    const reqUrl = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return jsonResponse({ error: "Method not allowed" }, 405);
    }
    const isHead = request.method === "HEAD";
    const finalize = (res) =>
      isHead ? new Response(null, { status: res.status, headers: res.headers }) : res;

    if (reqUrl.pathname === "/api/health" || reqUrl.pathname === "/") {
      return finalize(
        jsonResponse({
          ok: true,
          service: "geo-check-live-audit",
          version: WORKER_VERSION,
          endpoints: [
            "/api/audit?url=https://example.com",
            "/api/badge?url=https://example.com",
            "/api/vitals?url=https://example.com",
          ],
        })
      );
    }

    if (reqUrl.pathname === "/api/vitals") {
      const target = reqUrl.searchParams.get("url") || "";
      if (!target) {
        return finalize(jsonResponse({ error: "Missing required query parameter: url" }, 400));
      }
      try {
        const result = await auditVitalsLite(target);
        return finalize(jsonResponse(result, 200, { "Cache-Control": "public, max-age=300" }));
      } catch (err) {
        return finalize(jsonResponse({ error: err?.message || String(err) }, 400));
      }
    }

    if (reqUrl.pathname === "/api/audit" || reqUrl.pathname === "/api/badge") {
      const target = reqUrl.searchParams.get("url") || "";
      if (!target) {
        return finalize(jsonResponse({ error: "Missing required query parameter: url" }, 400));
      }
      try {
        const result = await auditUrlLite(target);
        if (reqUrl.pathname === "/api/badge") {
          const label = (reqUrl.searchParams.get("label") || "GEO Score").slice(0, 32);
          return finalize(
            new Response(renderBadgeSvg(result.score, label), {
              status: 200,
              headers: {
                "Content-Type": "image/svg+xml; charset=utf-8",
                "Cache-Control": "public, max-age=300",
                ...CORS_HEADERS,
              },
            })
          );
        }
        return finalize(jsonResponse(result, 200, { "Cache-Control": "public, max-age=300" }));
      } catch (err) {
        return finalize(jsonResponse({ error: err?.message || String(err) }, 400));
      }
    }

    return finalize(jsonResponse({ error: "Not found" }, 404));
  },
};
