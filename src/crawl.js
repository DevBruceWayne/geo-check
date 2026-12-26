/**
 * Zero-dependency Full-Site Technical SEO Crawler — lightweight Screaming Frog alternative.
 * Crawls same-origin pages via BFS with bounded concurrency and detects broken internal
 * links, redirect chains, duplicate titles/descriptions, missing metadata, noindex traps,
 * canonical mismatches, and thin content.
 */

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const STATIC_ASSET_EXT = /\.(?:png|jpe?g|gif|svg|webp|avif|ico|css|js|mjs|cjs|pdf|zip|gz|tar|mp4|webm|mp3|wav|woff2?|ttf|eot|xml|json|txt)$/i;

function normalizePageUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    u.hash = "";
    if (u.pathname !== "/" && u.pathname.endsWith("/")) {
      u.pathname = u.pathname.slice(0, -1);
    }
    return u.href;
  } catch {
    return "";
  }
}

function decodeBasicEntities(str) {
  return String(str || "")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function extractAttr(tag, name) {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i");
  const m = String(tag || "").match(re);
  return m ? decodeBasicEntities(m[1] ?? m[2] ?? m[3] ?? "") : "";
}

function extractHtmlSignals(html, baseUrl, baseOrigin) {
  const raw = String(html || "");
  const titleMatch = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeBasicEntities(titleMatch[1]) : "";

  let description = "";
  let robotsMeta = "";
  for (const m of raw.matchAll(/<meta\b[^>]*>/gi)) {
    const name = extractAttr(m[0], "name").toLowerCase();
    if (name === "description" && !description) description = extractAttr(m[0], "content");
    if (name === "robots" && !robotsMeta) robotsMeta = extractAttr(m[0], "content").toLowerCase();
  }

  let canonical = "";
  for (const m of raw.matchAll(/<link\b[^>]*>/gi)) {
    const rel = extractAttr(m[0], "rel").toLowerCase();
    if (rel.split(/\s+/).includes("canonical")) {
      const href = extractAttr(m[0], "href");
      if (href) {
        try {
          canonical = normalizePageUrl(new URL(href, baseUrl).href);
        } catch {
          canonical = href;
        }
      }
      break;
    }
  }

  const imgs = [...raw.matchAll(/<img\b[^>]*>/gi)];
  const missingAltCount = imgs.filter((m) => !extractAttr(m[0], "alt").trim()).length;

  const textOnly = raw
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const wordCount = textOnly ? textOnly.split(" ").length : 0;

  const links = new Set();
  for (const m of raw.matchAll(/<a\b[^>]*>/gi)) {
    const href = extractAttr(m[0], "href");
    if (!href || href.startsWith("#") || /^(?:mailto|tel|javascript|data):/i.test(href)) continue;
    try {
      const resolved = new URL(href, baseUrl);
      if (resolved.protocol !== "http:" && resolved.protocol !== "https:") continue;
      if (resolved.origin !== baseOrigin) continue;
      if (STATIC_ASSET_EXT.test(resolved.pathname)) continue;
      const norm = normalizePageUrl(resolved.href);
      if (norm) links.add(norm);
    } catch {
      // skip invalid href
    }
  }

  return {
    title,
    description,
    canonical,
    metaNoindex: /\bnoindex\b/i.test(robotsMeta),
    wordCount,
    imageCount: imgs.length,
    missingAltCount,
    links: [...links],
  };
}

/**
 * Fetch a URL manually tracking every redirect hop to catch chains and loops.
 */
export async function fetchWithRedirectChain(
  startUrl,
  { fetchImpl = fetch, timeoutMs = 8000, maxHops = 5 } = {}
) {
  let currentUrl = startUrl;
  const hops = [];
  const seen = new Set([normalizePageUrl(startUrl)]);

  for (let i = 0; i <= maxHops; i += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl(currentUrl, {
        redirect: "manual",
        headers: { "user-agent": "geo-check-crawler/3.2" },
        signal: controller.signal,
      });
      const status = Number(res.status || 0);
      const location = res.headers?.get?.("location") || "";
      const contentType = res.headers?.get?.("content-type") || "";
      const xRobotsTag = res.headers?.get?.("x-robots-tag") || "";

      if (REDIRECT_STATUSES.has(status) && location) {
        const nextUrl = new URL(location, currentUrl).href;
        hops.push({ from: currentUrl, to: nextUrl, status });
        const normNext = normalizePageUrl(nextUrl);
        if (seen.has(normNext)) {
          return {
            status,
            finalUrl: nextUrl,
            hops,
            loopDetected: true,
            contentType,
            xRobotsTag,
            html: "",
            error: "Redirect loop detected",
          };
        }
        seen.add(normNext);
        currentUrl = nextUrl;
        continue;
      }

      const body = typeof res.text === "function" ? await res.text() : "";
      return {
        status,
        finalUrl: currentUrl,
        hops,
        loopDetected: false,
        contentType,
        xRobotsTag,
        html: body,
        error: "",
      };
    } catch (err) {
      return {
        status: 0,
        finalUrl: currentUrl,
        hops,
        loopDetected: false,
        contentType: "",
        xRobotsTag: "",
        html: "",
        error: err?.message || String(err),
      };
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    status: 0,
    finalUrl: currentUrl,
    hops,
    loopDetected: true,
    contentType: "",
    xRobotsTag: "",
    html: "",
    error: `Exceeded max redirect hops (${maxHops})`,
  };
}

/**
 * Crawl same-origin pages starting from startUrl using bounded BFS concurrency.
 * @param {string} startUrl
 * @param {{ maxPages?: number, concurrency?: number, timeoutMs?: number, fetchImpl?: typeof fetch, lang?: "en" | "tr" }} [opts]
 */
export async function crawlSite(
  startUrl,
  { maxPages = 25, concurrency = 4, timeoutMs = 8000, fetchImpl = fetch, lang = "en" } = {}
) {
  const normalizedStart = normalizePageUrl(startUrl);
  if (!normalizedStart) {
    throw new Error(`Invalid crawl URL: ${startUrl}`);
  }
  const baseOrigin = new URL(normalizedStart).origin;
  const pageCap = Math.max(1, Math.min(Number(maxPages) || 25, 100));
  const workers = Math.max(1, Math.min(Number(concurrency) || 4, 8));

  const queued = new Set([normalizedStart]);
  const queue = [normalizedStart];
  const inbound = new Map();
  const pages = [];

  async function processOne(targetUrl) {
    const res = await fetchWithRedirectChain(targetUrl, { fetchImpl, timeoutMs });
    const looksHtml =
      /text\/html/i.test(res.contentType) || /^\s*(?:<!doctype\s+html|<html\b)/i.test(res.html);
    const signals =
      res.status >= 200 && res.status < 300 && looksHtml
        ? extractHtmlSignals(res.html, res.finalUrl || targetUrl, baseOrigin)
        : null;

    const record = {
      url: targetUrl,
      finalUrl: normalizePageUrl(res.finalUrl || targetUrl) || targetUrl,
      status: res.status,
      hops: res.hops,
      loopDetected: Boolean(res.loopDetected),
      xRobotsTag: res.xRobotsTag,
      xRobotsNoindex: /\bnoindex\b/i.test(res.xRobotsTag),
      metaNoindex: Boolean(signals?.metaNoindex),
      title: signals?.title || "",
      description: signals?.description || "",
      canonical: signals?.canonical || "",
      wordCount: signals?.wordCount ?? 0,
      imageCount: signals?.imageCount ?? 0,
      missingAltCount: signals?.missingAltCount ?? 0,
      outLinks: signals?.links || [],
      error: res.error || "",
    };
    pages.push(record);

    if (signals) {
      for (const link of signals.links) {
        if (!inbound.has(link)) inbound.set(link, []);
        inbound.get(link).push(targetUrl);
        if (!queued.has(link) && queued.size < pageCap) {
          queued.add(link);
          queue.push(link);
        }
      }
    }
  }

  let running = 0;
  let cursor = 0;
  await new Promise((resolveAll) => {
    const pump = () => {
      if (cursor >= queue.length && running === 0) {
        resolveAll();
        return;
      }
      while (running < workers && cursor < queue.length) {
        const url = queue[cursor++];
        running += 1;
        processOne(url).finally(() => {
          running -= 1;
          pump();
        });
      }
    };
    pump();
  });

  const brokenLinks = pages
    .filter((p) => p.status >= 400 || p.status === 0)
    .map((p) => ({
      targetUrl: p.url,
      status: p.status,
      error: p.error,
      sourceUrls: [...new Set(inbound.get(p.url) || [])],
    }));

  const redirectChains = pages
    .filter((p) => p.hops.length >= 2 || p.loopDetected)
    .map((p) => ({
      url: p.url,
      finalUrl: p.finalUrl,
      hopCount: p.hops.length,
      loopDetected: p.loopDetected,
      hops: p.hops,
    }));

  const htmlPages = pages.filter((p) => p.status >= 200 && p.status < 300);

  const byTitle = new Map();
  const byDesc = new Map();
  for (const p of htmlPages) {
    if (p.title) {
      if (!byTitle.has(p.title)) byTitle.set(p.title, []);
      byTitle.get(p.title).push(p.url);
    }
    if (p.description) {
      if (!byDesc.has(p.description)) byDesc.set(p.description, []);
      byDesc.get(p.description).push(p.url);
    }
  }

  const duplicateTitles = [...byTitle.entries()]
    .filter(([, urls]) => urls.length >= 2)
    .map(([title, urls]) => ({ title, urls }));

  const duplicateDescriptions = [...byDesc.entries()]
    .filter(([, urls]) => urls.length >= 2)
    .map(([description, urls]) => ({ description, urls }));

  const missingTitles = htmlPages.filter((p) => !p.title).map((p) => p.url);
  const missingDescriptions = htmlPages.filter((p) => !p.description).map((p) => p.url);
  const noindexPages = htmlPages
    .filter((p) => p.metaNoindex || p.xRobotsNoindex)
    .map((p) => p.url);
  const canonicalMismatches = htmlPages
    .filter((p) => p.canonical && p.canonical !== p.finalUrl)
    .map((p) => ({ url: p.url, finalUrl: p.finalUrl, canonical: p.canonical }));
  const thinPages = htmlPages
    .filter((p) => p.wordCount < 150)
    .map((p) => ({ url: p.url, wordCount: p.wordCount }));

  const penalty =
    Math.min(30, brokenLinks.length * 8) +
    Math.min(16, redirectChains.length * 4) +
    Math.min(15, duplicateTitles.length * 5) +
    Math.min(10, duplicateDescriptions.length * 3) +
    Math.min(15, missingTitles.length * 5) +
    Math.min(12, noindexPages.length * 4) +
    Math.min(12, canonicalMismatches.length * 3);
  const healthScore = Math.max(0, Math.min(100, 100 - penalty));

  return {
    startUrl: normalizedStart,
    origin: baseOrigin,
    lang,
    crawledCount: pages.length,
    maxPages: pageCap,
    healthScore,
    brokenLinks,
    redirectChains,
    duplicateTitles,
    duplicateDescriptions,
    missingTitles,
    missingDescriptions,
    noindexPages,
    canonicalMismatches,
    thinPages,
    pages,
  };
}

/**
 * Format crawl results as a readable Markdown report.
 */
export function formatCrawlMarkdown(report, lang = "en") {
  const tr = lang === "tr";
  const lines = [
    tr ? `# Tam Site SEO Tarama Raporu: ${report.startUrl}` : `# Full-Site SEO Crawl Report: ${report.startUrl}`,
    "",
    `- **${tr ? "Sağlık Skoru" : "Health Score"}:** ${report.healthScore}/100 | **${tr ? "Taranan Sayfa" : "Pages Crawled"}:** ${report.crawledCount}/${report.maxPages}`,
    `- **${tr ? "Kırık Link" : "Broken Links"}:** ${report.brokenLinks.length} | **${tr ? "Yönlendirme Zinciri" : "Redirect Chains"}:** ${report.redirectChains.length} | **${tr ? "Kopya Title" : "Duplicate Titles"}:** ${report.duplicateTitles.length}`,
    `- **${tr ? "Kopya Description" : "Duplicate Descriptions"}:** ${report.duplicateDescriptions.length} | **${tr ? "Noindex" : "Noindex Pages"}:** ${report.noindexPages.length} | **${tr ? "Canonical Çakışması" : "Canonical Mismatches"}:** ${report.canonicalMismatches.length}`,
  ];

  if (report.brokenLinks.length > 0) {
    lines.push("", tr ? "## Kırık Linkler" : "## Broken Links");
    for (const b of report.brokenLinks) {
      const from = b.sourceUrls.length > 0 ? ` (from: ${b.sourceUrls.join(", ")})` : "";
      lines.push(`- \`${b.status}\` ${b.targetUrl}${from}`);
    }
  }
  if (report.redirectChains.length > 0) {
    lines.push("", tr ? "## Yönlendirme Zincirleri" : "## Redirect Chains");
    for (const rc of report.redirectChains) {
      lines.push(`- ${rc.url} -> ${rc.finalUrl} (${rc.hopCount} hops${rc.loopDetected ? ", LOOP" : ""})`);
    }
  }
  if (report.duplicateTitles.length > 0) {
    lines.push("", tr ? "## Kopya Title Etiketleri" : "## Duplicate Titles");
    for (const d of report.duplicateTitles) {
      lines.push(`- "${d.title}" -> ${d.urls.join(", ")}`);
    }
  }
  if (report.canonicalMismatches.length > 0) {
    lines.push("", tr ? "## Canonical Çakışmaları" : "## Canonical Mismatches");
    for (const cm of report.canonicalMismatches) {
      lines.push(`- ${cm.finalUrl} (canonical: ${cm.canonical})`);
    }
  }
  return lines.join("\n");
}

/**
 * Render cream editorial HTML report for a full-site crawl.
 */
export function renderHtmlCrawlReport(report, lang = "en") {
  const tr = lang === "tr";
  const rows = report.pages
    .map((p) => {
      const tone = p.status >= 400 || p.status === 0 ? "#B91C1C" : p.hops.length >= 2 ? "#B45309" : "#0F766E";
      return `<tr>
        <td><span class="pill" style="color:${tone};border-color:${tone}">${p.status || "ERR"}</span></td>
        <td class="url">${escapeHtml(p.url)}</td>
        <td>${escapeHtml(p.title || (tr ? "(eksik)" : "(missing)"))}</td>
        <td class="num">${p.wordCount}</td>
        <td class="num">${p.hops.length}</td>
      </tr>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="${tr ? "tr" : "en"}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>geo-check Crawl — ${escapeHtml(report.origin)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #F4F0E8; color: #161514; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif; padding: 48px 24px; line-height: 1.5; }
  main { max-width: 1020px; margin: 0 auto; }
  .eyebrow { display: flex; justify-content: space-between; font-family: "SF Mono", Menlo, monospace; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #6B665E; padding-bottom: 12px; border-bottom: 2px solid #161514; margin-bottom: 22px; }
  h1 { font-family: Georgia, serif; font-size: 38px; font-weight: 400; margin-bottom: 20px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 22px; }
  .kpi { background: #FAF8F3; border: 1px solid #D8D1C5; border-radius: 10px; padding: 14px 16px; }
  .kpi-lbl { font-family: "SF Mono", Menlo, monospace; font-size: 11px; text-transform: uppercase; color: #6B665E; margin-bottom: 4px; }
  .kpi-val { font-family: Georgia, serif; font-size: 26px; font-weight: 700; }
  table { width: 100%; border-collapse: collapse; background: #FAF8F3; border: 1px solid #D8D1C5; border-radius: 10px; overflow: hidden; }
  th, td { padding: 10px 12px; border-bottom: 1px solid #E5DFD3; text-align: left; font-size: 13px; vertical-align: top; }
  th { font-family: "SF Mono", Menlo, monospace; font-size: 11px; text-transform: uppercase; color: #6B665E; background: #EFECE4; }
  .num { text-align: right; font-family: "SF Mono", Menlo, monospace; white-space: nowrap; }
  .url { word-break: break-all; font-weight: 600; }
  .pill { display: inline-block; padding: 2px 7px; border-radius: 4px; border: 1px solid; font-family: "SF Mono", Menlo, monospace; font-size: 11.5px; font-weight: 700; }
</style>
</head>
<body>
<main>
  <div class="eyebrow"><span>GEO-CHECK V3.2 · FULL-SITE CRAWL</span><span>${escapeHtml(report.origin)}</span></div>
  <h1>${tr ? "Teknik SEO Tarama Raporu" : "Technical SEO Crawl Report"}</h1>
  <div class="kpis">
    <div class="kpi"><div class="kpi-lbl">${tr ? "SAĞLIK SKORU" : "HEALTH SCORE"}</div><div class="kpi-val">${report.healthScore}/100</div></div>
    <div class="kpi"><div class="kpi-lbl">${tr ? "TARANAN SAYFA" : "PAGES CRAWLED"}</div><div class="kpi-val">${report.crawledCount}</div></div>
    <div class="kpi"><div class="kpi-lbl">${tr ? "KIRIK LİNK" : "BROKEN LINKS"}</div><div class="kpi-val">${report.brokenLinks.length}</div></div>
    <div class="kpi"><div class="kpi-lbl">${tr ? "YÖNLENDİRME ZİNCİRİ" : "REDIRECT CHAINS"}</div><div class="kpi-val">${report.redirectChains.length}</div></div>
  </div>
  <table>
    <thead><tr><th>HTTP</th><th>URL</th><th>Title</th><th class="num">${tr ? "Kelime" : "Words"}</th><th class="num">Hops</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
</main>
</body>
</html>`;
}
