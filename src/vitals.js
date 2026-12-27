/**
 * Zero-dependency Page Vitals, HTML Budget & Security Header Auditor.
 * Accepts a live HTTP(S) URL, a local HTML file path, or raw HTML string.
 */

import { existsSync, readFileSync } from "node:fs";

function toLowerHeaders(headers) {
  const out = {};
  if (!headers) return out;
  if (typeof headers.forEach === "function") {
    headers.forEach((v, k) => {
      out[String(k).toLowerCase()] = String(v);
    });
    return out;
  }
  for (const [k, v] of Object.entries(headers)) {
    out[String(k).toLowerCase()] = String(v ?? "");
  }
  return out;
}

/**
 * Analyze raw HTML string + optional HTTP response metadata across 6 performance & trust categories (100 pts).
 * @param {string} html
 * @param {{ url?: string, ttfbMs?: number | null, headers?: Record<string, string>, isLive?: boolean, lang?: "en" | "tr" }} [meta]
 */
export function analyzePageVitalsHtml(html, meta = {}) {
  const rawHtml = String(html || "");
  const tr = meta.lang === "tr";
  const isLive = Boolean(meta.isLive);
  const url = String(meta.url || "");
  const headers = toLowerHeaders(meta.headers);
  const ttfbMs = typeof meta.ttfbMs === "number" ? Math.round(meta.ttfbMs) : null;

  const htmlBytes = Buffer.byteLength(rawHtml, "utf8");
  const htmlKb = Math.round((htmlBytes / 1024) * 10) / 10;

  const headMatch = rawHtml.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
  const headHtml = headMatch ? headMatch[1] : rawHtml.slice(0, 8000);

  const headScripts = [...headHtml.matchAll(/<script\b([^>]*)>/gi)].map((m) => m[1]);
  const blockingScripts = headScripts.filter((attrs) => {
    const hasSrc = /\bsrc\s*=\s*["'][^"']+["']/i.test(attrs);
    if (!hasSrc) return false;
    const isAsync = /\basync\b/i.test(attrs);
    const isDefer = /\bdefer\b/i.test(attrs);
    const isModule = /\btype\s*=\s*["']module["']/i.test(attrs);
    return !isAsync && !isDefer && !isModule;
  }).length;

  const stylesheetCount = (rawHtml.match(/<link\b[^>]*rel\s*=\s*["']stylesheet["'][^>]*>/gi) || []).length;
  const hasViewport = /<meta\b[^>]*name\s*=\s*["']viewport["']/i.test(rawHtml);

  const imgTags = [...rawHtml.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const imgsMissingDimensions = imgTags.filter(
    (tag) => !(/\bwidth\s*=\s*["']?\d+/i.test(tag) && /\bheight\s*=\s*["']?\d+/i.test(tag))
  ).length;
  const belowFoldImgs = imgTags.slice(2);
  const belowFoldNotLazy = belowFoldImgs.filter((tag) => !/\bloading\s*=\s*["']lazy["']/i.test(tag)).length;

  const domElements = (rawHtml.match(/<[a-z][a-z0-9-]*\b/gi) || []).length;
  const contentEncoding = headers["content-encoding"] || "";
  const isCompressed = /\b(br|gzip|zstd|deflate)\b/i.test(contentEncoding);
  const cacheControl = headers["cache-control"] || "";
  const etag = headers["etag"] || "";
  const hasCaching = Boolean(cacheControl || etag);

  const isHttps = !isLive || url.startsWith("https://");
  const hasHsts = Boolean(headers["strict-transport-security"]);
  const hasNosniff = /nosniff/i.test(headers["x-content-type-options"] || "");
  const hasCspOrReferrer = Boolean(headers["content-security-policy"] || headers["referrer-policy"]);

  const findings = [];
  const warnings = [];

  // 1. TTFB & Response (20 pts)
  let ttfbPts = 20;
  if (ttfbMs !== null) {
    if (ttfbMs <= 600) ttfbPts = 20;
    else if (ttfbMs <= 1200) {
      ttfbPts = 14;
      warnings.push(
        tr
          ? `TTFB orta seviyede (${ttfbMs} ms); 600 ms altina indirmek icin CDN/cache ekle.`
          : `Moderate TTFB (${ttfbMs} ms); add edge caching to stay under 600 ms.`
      );
    } else if (ttfbMs <= 2500) {
      ttfbPts = 8;
      findings.push(
        tr
          ? `Yavas sunucu yaniti (TTFB ${ttfbMs} ms > 1200 ms).`
          : `Slow server response (TTFB ${ttfbMs} ms > 1200 ms).`
      );
    } else {
      ttfbPts = 0;
      findings.push(
        tr
          ? `Kritik TTFB gecikmesi (${ttfbMs} ms > 2500 ms); tarama ve siralama zarar gorur.`
          : `Critical TTFB delay (${ttfbMs} ms > 2500 ms); hurts crawl budget and rankings.`
      );
    }
  }

  // 2. HTML Payload & Compression (15 pts)
  let payloadPts = 0;
  if (htmlKb <= 150) payloadPts += 8;
  else if (htmlKb <= 300) {
    payloadPts += 4;
    warnings.push(
      tr
        ? `HTML boyutu yuksek (${htmlKb} KB); 150 KB altinda tut.`
        : `Large HTML payload (${htmlKb} KB); aim for <= 150 KB.`
    );
  } else {
    findings.push(
      tr
        ? `Asiri buyuk HTML (${htmlKb} KB > 300 KB); inline veri/SSR yukunu azalt.`
        : `Oversized HTML payload (${htmlKb} KB > 300 KB); trim inline state/SSR blobs.`
    );
  }
  if (!isLive || isCompressed) {
    payloadPts += 7;
  } else {
    findings.push(
      tr
        ? "Content-Encoding (br/gzip) basligi gorulmedi; metin sikistirmayi ac."
        : "Missing Brotli/gzip Content-Encoding header; enable HTTP compression."
    );
  }

  // 3. Render-Blocking <head> Assets (20 pts)
  let renderPts = 20;
  if (blockingScripts > 0) {
    renderPts -= Math.min(12, blockingScripts * 6);
    findings.push(
      tr
        ? `<head> icinde ${blockingScripts} engelleyici <script> var; defer, async veya type="module" ekle.`
        : `Found ${blockingScripts} render-blocking <script> tag(s) in <head>; add defer, async, or type="module".`
    );
  }
  if (stylesheetCount > 3) {
    renderPts -= Math.min(8, (stylesheetCount - 3) * 2);
    warnings.push(
      tr
        ? `${stylesheetCount} harici stylesheet bagli; kritik CSS birlestirerek <= 3 tut.`
        : `Loaded ${stylesheetCount} external stylesheets; bundle or inline critical CSS to stay <= 3.`
    );
  }
  renderPts = Math.max(0, renderPts);

  // 4. Layout Stability / Image Hygiene (15 pts)
  let stabilityPts = 0;
  if (hasViewport) stabilityPts += 5;
  else {
    findings.push(
      tr
        ? '<meta name="viewport"> etiketi eksik; mobil uyumluluk bozulur.'
        : 'Missing <meta name="viewport"> tag; breaks mobile rendering.'
    );
  }
  if (imgTags.length === 0 || imgsMissingDimensions === 0) {
    stabilityPts += 6;
  } else {
    const ratio = imgsMissingDimensions / imgTags.length;
    stabilityPts += ratio <= 0.25 ? 3 : 0;
    findings.push(
      tr
        ? `${imgsMissingDimensions}/${imgTags.length} gorselde width/height eksik (CLS kayma riski).`
        : `${imgsMissingDimensions}/${imgTags.length} image(s) missing explicit width/height (CLS risk).`
    );
  }
  if (belowFoldImgs.length === 0 || belowFoldNotLazy === 0) {
    stabilityPts += 4;
  } else {
    stabilityPts += 2;
    warnings.push(
      tr
        ? `Ekran disi ${belowFoldNotLazy} gorselde loading="lazy" eksik.`
        : `${belowFoldNotLazy} below-the-fold image(s) missing loading="lazy".`
    );
  }

  // 5. DOM & Caching Budget (15 pts)
  let domCachePts = 0;
  if (domElements <= 1500) domCachePts += 8;
  else if (domElements <= 2500) {
    domCachePts += 4;
    warnings.push(
      tr
        ? `DOM dugum sayisi yuksek (~${domElements}); 1500 altinda tut.`
        : `Elevated DOM node count (~${domElements}); target <= 1500.`
    );
  } else {
    findings.push(
      tr
        ? `Asiri buyuk DOM (~${domElements} dugum > 2500); mobil CPU ve bellegi yorar.`
        : `Excessive DOM size (~${domElements} nodes > 2500); slows mobile layout & JS.`
    );
  }
  if (!isLive || hasCaching) {
    domCachePts += 7;
  } else {
    findings.push(
      tr
        ? "Cache-Control veya ETag basligi eksik."
        : "Missing Cache-Control or ETag caching headers."
    );
  }

  // 6. Security & Trust Headers (15 pts)
  let secPts = 0;
  if (isHttps) secPts += 5;
  else findings.push(tr ? "Sayfa HTTPS kullanmiyor." : "Page is not served over HTTPS.");

  if (!isLive) {
    secPts += 10;
  } else {
    if (hasHsts) secPts += 4;
    else warnings.push(tr ? "Strict-Transport-Security (HSTS) basligi eksik." : "Missing Strict-Transport-Security (HSTS) header.");
    if (hasNosniff) secPts += 3;
    else warnings.push(tr ? "X-Content-Type-Options: nosniff basligi eksik." : "Missing X-Content-Type-Options: nosniff header.");
    if (hasCspOrReferrer) secPts += 3;
    else warnings.push(tr ? "Content-Security-Policy veya Referrer-Policy basligi eksik." : "Missing Content-Security-Policy or Referrer-Policy header.");
  }

  const score = Math.max(0, Math.min(100, ttfbPts + payloadPts + renderPts + stabilityPts + domCachePts + secPts));

  return {
    target: url || "inline-html",
    score,
    isLive,
    metrics: {
      ttfbMs,
      htmlKb,
      isCompressed: isLive ? isCompressed : null,
      blockingScripts,
      stylesheetCount,
      hasViewport,
      imgCount: imgTags.length,
      imgsMissingDimensions,
      belowFoldNotLazy,
      domElements,
      hasCaching: isLive ? hasCaching : null,
      isHttps,
      hasHsts: isLive ? hasHsts : null,
      hasNosniff: isLive ? hasNosniff : null,
      hasCspOrReferrer: isLive ? hasCspOrReferrer : null,
    },
    categories: {
      ttfb: { score: ttfbPts, max: 20 },
      payload: { score: payloadPts, max: 15 },
      renderBlocking: { score: renderPts, max: 20 },
      layoutStability: { score: stabilityPts, max: 15 },
      domAndCaching: { score: domCachePts, max: 15 },
      security: { score: secPts, max: 15 },
    },
    findings,
    warnings,
    summary: tr
      ? `Sayfa vitals ve butce skoru: ${score}/100 (${findings.length} sorun, ${warnings.length} uyari).`
      : `Page vitals & budget score: ${score}/100 (${findings.length} issue(s), ${warnings.length} warning(s)).`,
  };
}

/**
 * Audit a live URL, local HTML file path, or raw HTML string for vitals, payload budget, and security headers.
 * @param {string} target
 * @param {{ fetchImpl?: typeof fetch, timeoutMs?: number, lang?: "en" | "tr" }} [opts]
 */
export async function auditPageVitals(
  target,
  { fetchImpl = fetch, timeoutMs = 8000, lang = "en" } = {}
) {
  const input = String(target || "").trim();
  if (!input) {
    throw new Error("Provide a URL, local HTML file path, or raw HTML string.");
  }

  if (/^https?:\/\//i.test(input)) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const started = Date.now();
    try {
      const res = await fetchImpl(input, {
        redirect: "follow",
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; geo-check-vitals/4.3)",
          "accept-encoding": "gzip, deflate, br",
        },
        signal: controller.signal,
      });
      const ttfbMs = Date.now() - started;
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} fetching ${input}`);
      }
      const html = await res.text();
      return analyzePageVitalsHtml(html, {
        url: res.url || input,
        ttfbMs,
        headers: toLowerHeaders(res.headers),
        isLive: true,
        lang,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  if (input.length < 260 && existsSync(input)) {
    const html = readFileSync(input, "utf8");
    return analyzePageVitalsHtml(html, { url: input, isLive: false, lang });
  }

  return analyzePageVitalsHtml(input, { url: "inline-html", isLive: false, lang });
}

/**
 * Format page vitals report as clean Markdown.
 */
export function formatVitalsMarkdown(report, lang = "en") {
  const tr = lang === "tr";
  const m = report.metrics;
  const lines = [
    tr ? `# Sayfa Hiz, Butce & Guvenlik Raporu: ${report.target}` : `# Page Vitals, Budget & Security Report: ${report.target}`,
    "",
    `- **${tr ? "Skor" : "Score"}:** ${report.score}/100 | HTML: ${m.htmlKb} KB | DOM: ~${m.domElements} | Blocking JS: ${m.blockingScripts} | CSS: ${m.stylesheetCount}${m.ttfbMs !== null ? ` | TTFB: ${m.ttfbMs} ms` : ""}`,
    `- ${report.summary}`,
    "",
    "| Category | Score |",
    "| --- | --- |",
    `| TTFB & Response | ${report.categories.ttfb.score}/${report.categories.ttfb.max} |`,
    `| HTML Payload & Compression | ${report.categories.payload.score}/${report.categories.payload.max} |`,
    `| Render-Blocking Assets | ${report.categories.renderBlocking.score}/${report.categories.renderBlocking.max} |`,
    `| Layout Stability (CLS / Lazy) | ${report.categories.layoutStability.score}/${report.categories.layoutStability.max} |`,
    `| DOM & Caching Budget | ${report.categories.domAndCaching.score}/${report.categories.domAndCaching.max} |`,
    `| Security & Trust Headers | ${report.categories.security.score}/${report.categories.security.max} |`,
  ];

  if (report.findings.length > 0) {
    lines.push("", tr ? "## Oncelikli Duzeltmeler" : "## Priority Fixes", ...report.findings.map((f) => `- [!] ${f}`));
  }
  if (report.warnings.length > 0) {
    lines.push("", tr ? "## Uyarilar" : "## Warnings", ...report.warnings.map((w) => `- [~] ${w}`));
  }
  return lines.join("\n");
}
