/**
 * Zero-dependency E-E-A-T Trust, WebMCP & Agentic Browsing Readiness Auditor (100 pts).
 * Supports live HTTP(S) URLs, local HTML file paths, and raw HTML strings.
 */

import { existsSync, readFileSync } from "node:fs";
import { analyzeHtml } from "./audit.js";

const TRUST_POLICY_PATTERNS = [
  { key: "about", re: /href\s*=\s*["'][^"']*\/(?:about|hakkimizda|company|team|ekip)\b/i },
  { key: "contact", re: /href\s*=\s*["'][^"']*\/(?:contact|iletisim|support|destek)\b/i },
  { key: "privacy", re: /href\s*=\s*["'][^"']*\/(?:privacy|gizlilik|gdpr|kvkk)\b/i },
  { key: "terms", re: /href\s*=\s*["'][^"']*\/(?:terms|kosullar|legal|tos)\b/i },
  { key: "editorial", re: /href\s*=\s*["'][^"']*\/(?:editorial|methodology|review-policy|fact-check)\b/i },
  { key: "security", re: /href\s*=\s*["'][^"']*\/(?:security|guvenlik|trust|disclosure)\b/i },
];

const ENTITY_SCHEMA_TYPES = new Set([
  "Person",
  "Organization",
  "Corporation",
  "SoftwareApplication",
  "WebApplication",
  "MobileApplication",
  "WebSite",
  "ProfilePage",
  "NewsMediaOrganization",
  "EducationalOrganization",
  "LocalBusiness",
]);

function hasNestedSameAsOrEntity(jsonLdScripts) {
  let hasSameAs = false;
  let hasEntity = false;
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    const rawType = node["@type"];
    if (rawType) {
      for (const t of Array.isArray(rawType) ? rawType : [rawType]) {
        if (ENTITY_SCHEMA_TYPES.has(String(t))) hasEntity = true;
      }
    }
    if (typeof node.sameAs === "string" && node.sameAs.trim()) hasSameAs = true;
    else if (Array.isArray(node.sameAs) && node.sameAs.some((u) => typeof u === "string" && u.trim())) hasSameAs = true;
    for (const val of Object.values(node)) {
      if (val && typeof val === "object") walk(val);
    }
  };
  for (const script of jsonLdScripts) {
    try {
      walk(JSON.parse(script.trim()));
    } catch {
      // Ignore malformed JSON-LD blocks (validated by geo-check schema)
    }
  }
  return { hasSameAs, hasEntity };
}

function countExternalLinks(html, baseUrl) {
  let baseOrigin = "";
  if (/^https?:\/\//i.test(String(baseUrl || ""))) {
    try {
      baseOrigin = new URL(baseUrl).origin;
    } catch {
      baseOrigin = "";
    }
  }
  const links = new Set();
  for (const m of html.matchAll(/<a\b[^>]+href\s*=\s*["'](https?:\/\/[^"']+)["']/gi)) {
    const href = m[1].trim();
    if (baseOrigin && href.startsWith(baseOrigin)) continue;
    links.add(href);
  }
  return links.size;
}

function isJsonDiscoveryResponse(res, body) {
  if (!res || !res.ok) return false;
  const trimmed = String(body || "").trim();
  if (!trimmed || /^<!doctype\s+html|^<html\b/i.test(trimmed)) return false;
  try {
    const parsed = JSON.parse(trimmed);
    return Boolean(parsed && typeof parsed === "object");
  } catch {
    return false;
  }
}

async function probeWellKnown(origin, path, fetchImpl, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(`${origin}${path}`, {
      redirect: "follow",
      headers: { "user-agent": "Mozilla/5.0 (compatible; geo-check-eeat/4.6)" },
      signal: controller.signal,
    });
    if (!res.ok) return false;
    const text = await res.text();
    if (path.endsWith(".json")) return isJsonDiscoveryResponse(res, text);
    const trimmed = text.trim();
    return Boolean(trimmed && !/^<!doctype\s+html|^<html\b/i.test(trimmed));
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Analyze raw HTML for E-E-A-T trust signals, WebMCP APIs, and agentic browsing readiness.
 * @param {string} html
 * @param {{ url?: string, isLive?: boolean, lang?: "en" | "tr", probes?: { mcpJson?: boolean, agentCard?: boolean, llmsTxt?: boolean } }} [meta]
 */
export function analyzeEeatWebMcpHtml(html, meta = {}) {
  const rawHtml = String(html || "");
  const tr = meta.lang === "tr";
  const isLive = Boolean(meta.isLive);
  const url = String(meta.url || "");
  const probes = meta.probes || {};

  const parsed = analyzeHtml(rawHtml);
  const jsonLdScripts = [...rawHtml.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map(
    (m) => m[1]
  );
  const combinedJsonLd = jsonLdScripts.join("\n");

  const nestedSignals = hasNestedSameAsOrEntity(jsonLdScripts);
  const hasVisibleByline = /\b(?:written by|reviewed by|fact[- ]checked by|author\s*:|byline|yazar\s*:|hazirlayan\s*:)\b/i.test(
    rawHtml
  );
  const hasAuthorSignal = Boolean(parsed.hasAuthor || hasVisibleByline);
  const hasEntitySchema =
    parsed.jsonLdTypes.some((t) => ENTITY_SCHEMA_TYPES.has(t)) || nestedSignals.hasEntity;
  const hasSameAs = Boolean(parsed.hasSameAs || nestedSignals.hasSameAs);

  const hasFreshnessMeta =
    /<meta[^>]+(?:property|name)\s*=\s*["'](?:article:published_time|article:modified_time|og:updated_time|last-modified)["']/i.test(
      rawHtml
    );
  const hasFreshnessSignal = Boolean(parsed.hasDates || hasFreshnessMeta);

  const matchedTrustPolicies = TRUST_POLICY_PATTERNS.filter((p) => p.re.test(rawHtml)).map((p) => p.key);

  const externalCitationCount = countExternalLinks(rawHtml, url);
  const hasCiteOrQuote = /<(?:cite|blockquote)\b/i.test(rawHtml);
  const proofBlockCount = (rawHtml.match(/<(?:table|ul|ol|pre|code)\b/gi) || []).length;

  const hasImperativeWebMcp = /\bnavigator\.modelContext\b|\bregisterTool\s*\(/i.test(rawHtml);
  const hasDeclarativeWebMcp = /<form\b[^>]*\b(?:toolname|tooldescription)\s*=/i.test(rawHtml);
  const hasWebMcpApi = hasImperativeWebMcp || hasDeclarativeWebMcp;

  const htmlMentionsMcpJson = /\.well-known\/mcp\.json\b/i.test(rawHtml);
  const htmlMentionsAgentCard = /\.well-known\/agent-card\.json\b/i.test(rawHtml);
  const hasDiscoveryManifest = Boolean(
    probes.mcpJson || probes.agentCard || htmlMentionsMcpJson || htmlMentionsAgentCard
  );

  const hasPotentialAction = /\b(?:potentialAction|SearchAction|EntryPoint)\b/i.test(combinedJsonLd);
  const htmlMentionsLlms = /\bllms(?:-full)?\.txt\b/i.test(rawHtml);
  const hasLlmsHint = Boolean(probes.llmsTxt || htmlMentionsLlms);

  const hasMainOrArticle = /<(?:main|article)\b/i.test(rawHtml);
  const hasNavOrHeader = /<(?:nav|header)\b/i.test(rawHtml);
  const altClean = parsed.meaningfulImgCount === 0 || parsed.missingAltImgs === 0;

  const findings = [];

  // 1. Provenance & Entity Trust (20 pts)
  let provenancePts = 0;
  if (hasAuthorSignal) provenancePts += 8;
  else {
    findings.push({
      category: "provenance",
      severity: "high",
      issue: tr ? "Yazar/sorumlu sinyali eksik (meta author, rel=author, JSON-LD author veya byline)." : "Missing author provenance (meta author, rel=author, JSON-LD author, or visible byline).",
      fix: tr ? "Icerige acik yazar bilgisi ve JSON-LD author ekle." : "Add a visible author byline and structured JSON-LD author.",
    });
  }
  if (hasEntitySchema) provenancePts += 6;
  else {
    findings.push({
      category: "provenance",
      severity: "medium",
      issue: tr ? "JSON-LD varlik semasi eksik (Organization, Person, SoftwareApplication vb.)." : "Missing entity JSON-LD schema (Organization, Person, SoftwareApplication, etc.).",
      fix: tr ? "Sayfaya Organization veya Person @graph JSON-LD ekle." : "Add Organization or Person @graph JSON-LD markup.",
    });
  }
  if (hasSameAs) provenancePts += 6;
  else {
    findings.push({
      category: "provenance",
      severity: "low",
      issue: tr ? "JSON-LD sameAs dogrulama baglantilari eksik." : "Missing JSON-LD sameAs entity verification links.",
      fix: tr ? "GitHub, X ve resmi profilleri sameAs dizisine ekle." : "Link verified GitHub, X, and official profiles via sameAs.",
    });
  }

  // 2. Transparency & Freshness (20 pts)
  let transparencyPts = 0;
  if (hasFreshnessSignal) transparencyPts += 10;
  else {
    findings.push({
      category: "transparency",
      severity: "medium",
      issue: tr ? "Tarih/guncellik sinyali eksik (datePublished, dateModified veya <time datetime>)." : "Missing freshness signal (datePublished, dateModified, or <time datetime>).",
      fix: tr ? "Yayin ve guncelleme tarihlerini JSON-LD veya <time> etiketiyle belirt." : "Expose publication and update dates via JSON-LD or <time datetime>.",
    });
  }
  if (matchedTrustPolicies.length >= 2) transparencyPts += 10;
  else if (matchedTrustPolicies.length === 1) {
    transparencyPts += 5;
    findings.push({
      category: "transparency",
      severity: "low",
      issue: tr ? `Yalniz 1 guven/politika baglantisi bulundu (${matchedTrustPolicies.join(", ")}).` : `Only 1 trust/policy link detected (${matchedTrustPolicies.join(", ")}).`,
      fix: tr ? "En az /about, /contact, /privacy veya /security baglantilarindan birini daha ekle." : "Add links to at least two trust pages (/about, /contact, /privacy, /terms, /security).",
    });
  } else {
    findings.push({
      category: "transparency",
      severity: "high",
      issue: tr ? "Guven ve politika baglantisi bulunamadi (/about, /contact, /privacy, /terms, /security)." : "No trust or policy links found (/about, /contact, /privacy, /terms, /security).",
      fix: tr ? "Footer/header icine hakkimizda, iletisim, gizlilik ve guvenlik baglantilari ekle." : "Add /about, /contact, /privacy, /terms, or /security links in navigation or footer.",
    });
  }

  // 3. Evidence & Citability (20 pts)
  let evidencePts = 0;
  if (parsed.statMentions >= 2) evidencePts += 6;
  else if (parsed.statMentions === 1) evidencePts += 3;
  else {
    findings.push({
      category: "evidence",
      severity: "low",
      issue: tr ? "Dogrulanabilir sayi/istatistik sinyali tespit edilmedi (%, $, yil)." : "No verifiable numeric/stat mentions detected (%, $, years).",
      fix: tr ? "Somut veri, olcum veya kaynak yili ekleyerek alintilanabilirligi artir." : "Include concrete benchmarks, percentages, or dated primary data points.",
    });
  }
  if (externalCitationCount >= 2 || (externalCitationCount >= 1 && hasCiteOrQuote)) evidencePts += 8;
  else if (externalCitationCount === 1 || hasCiteOrQuote) evidencePts += 4;
  else {
    findings.push({
      category: "evidence",
      severity: "medium",
      issue: tr ? "Dis birincil kaynak atfi bulunamadi (https baglantisi, <cite> veya <blockquote>)." : "No outbound primary-source citations detected (external https links, <cite>, or <blockquote>).",
      fix: tr ? "Iddialari resmi dokumantasyon veya birincil kaynak baglantilariyla destekle." : "Cite official specs, research, or primary documentation via outbound links.",
    });
  }
  if (proofBlockCount >= 2) evidencePts += 6;
  else if (proofBlockCount === 1) evidencePts += 3;
  else {
    findings.push({
      category: "evidence",
      severity: "low",
      issue: tr ? "Yapilandirilmis kanit ogesi yok (<table>, <ul>, <ol>, <pre>/<code>)." : "No structured proof elements detected (<table>, <ul>, <ol>, <pre>/<code>).",
      fix: tr ? "Karsilastirma tablosu, adim listesi veya kod ornegi ekle." : "Add structured lists, comparison tables, or reproducible code snippets.",
    });
  }

  // 4. WebMCP & Agentic Discovery (25 pts)
  let webMcpPts = 0;
  if (hasWebMcpApi) webMcpPts += 8;
  else {
    findings.push({
      category: "webMcp",
      severity: "medium",
      issue: tr ? "WebMCP API sinyali yok (navigator.modelContext / registerTool / form toolname)." : "No WebMCP API signal found (navigator.modelContext, registerTool, or form toolname/tooldescription).",
      fix: tr ? "Ajan etkilesimi icin navigator.modelContext.registerTool veya bildirimli form toolname ekle." : "Expose key site actions with navigator.modelContext.registerTool or declarative form toolname/tooldescription attributes.",
    });
  }
  if (hasDiscoveryManifest) webMcpPts += 9;
  else {
    findings.push({
      category: "webMcp",
      severity: "high",
      issue: tr ? "/.well-known/mcp.json veya /.well-known/agent-card.json kesif dosyasi tespit edilmedi." : "No /.well-known/mcp.json or /.well-known/agent-card.json discovery manifest detected.",
      fix: tr ? "Ajan kesfi icin /.well-known/agent-card.json veya /.well-known/mcp.json yayinla." : "Publish /.well-known/agent-card.json or /.well-known/mcp.json (or link it from HTML).",
    });
  }
  if (hasPotentialAction) webMcpPts += 4;
  else {
    findings.push({
      category: "webMcp",
      severity: "low",
      issue: tr ? "JSON-LD SearchAction / potentialAction tanimi eksik." : "Missing JSON-LD SearchAction / potentialAction declaration.",
      fix: tr ? "WebSite JSON-LD icine potentialAction SearchAction ekle." : "Add potentialAction (SearchAction) inside your WebSite JSON-LD block.",
    });
  }
  if (hasLlmsHint) webMcpPts += 4;
  else {
    findings.push({
      category: "webMcp",
      severity: "low",
      issue: tr ? "llms.txt kesif baglantisi veya sinyali gorulmedi." : "No llms.txt discovery link or signal found.",
      fix: tr ? "/llms.txt yayinla ve HTML icinden kesfedilebilir yap." : "Publish /llms.txt and expose a clear reference for AI agents.",
    });
  }

  // 5. Agentic Browsing Readability (15 pts)
  let agentReadabilityPts = 0;
  if (hasMainOrArticle) agentReadabilityPts += 2;
  if (hasNavOrHeader) agentReadabilityPts += 2;
  if (!hasMainOrArticle || !hasNavOrHeader) {
    findings.push({
      category: "agentReadability",
      severity: "low",
      issue: tr ? "Semantik HTML bolge etiketleri eksik (<main>/<article> ve <nav>/<header>)." : "Missing semantic landmarks (<main>/<article> and <nav>/<header>).",
      fix: tr ? "Ana icerigi <main>/<article>, gezinmeyi <nav>/<header> icine al." : "Wrap primary content in <main>/<article> and navigation in <nav>/<header>.",
    });
  }
  if (parsed.h1Count === 1) agentReadabilityPts += 3;
  else if (parsed.h1Count > 1) agentReadabilityPts += 1;
  else {
    findings.push({
      category: "agentReadability",
      severity: "medium",
      issue: tr ? "Sayfada tek bir <h1> basligi bulunamadi." : "Missing a single clear <h1> heading.",
      fix: tr ? "Sayfa amacini ozetleyen tek bir <h1> ekle." : "Add one concise <h1> summarizing the page.",
    });
  }
  if (parsed.lang) agentReadabilityPts += 2;
  else {
    findings.push({
      category: "agentReadability",
      severity: "low",
      issue: tr ? "<html> etiketinde lang ozelligi eksik." : "Missing lang attribute on <html>.",
      fix: tr ? '<html lang="en"> veya <html lang="tr"> ekle.' : 'Add lang="en" (or your page locale) to <html>.',
    });
  }
  if (parsed.ssrReadable) agentReadabilityPts += 4;
  else {
    findings.push({
      category: "agentReadability",
      severity: "high",
      issue: tr ? `Ham HTML yetersiz (${parsed.wordCount} kelime); ajanlar JS olmadan icerigi goremez.` : `Raw HTML is thin (${parsed.wordCount} words); agents reading without JS miss core content.`,
      fix: tr ? "En az 40 kelimelik anlamsal metni dogrudan HTML olarak sun." : "Server-render at least 40 words of semantic copy directly in HTML.",
    });
  }
  if (altClean) agentReadabilityPts += 2;
  else {
    findings.push({
      category: "agentReadability",
      severity: "low",
      issue: tr ? `${parsed.missingAltImgs} gorselde alt metni eksik.` : `${parsed.missingAltImgs} meaningful image(s) missing alt text.`,
      fix: tr ? "Bilgi tasiyan tum <img> etiketlerine aciklayici alt ekle." : "Add descriptive alt text to every meaningful <img> element.",
    });
  }

  const score = Math.min(100, provenancePts + transparencyPts + evidencePts + webMcpPts + agentReadabilityPts);

  return {
    mode: "eeat",
    target: url || "inline-html",
    isLive,
    score,
    categories: {
      provenance: { score: provenancePts, max: 20 },
      transparency: { score: transparencyPts, max: 20 },
      evidence: { score: evidencePts, max: 20 },
      webMcp: { score: webMcpPts, max: 25 },
      agentReadability: { score: agentReadabilityPts, max: 15 },
    },
    signals: {
      hasAuthorSignal,
      hasEntitySchema,
      hasSameAs,
      hasFreshnessSignal,
      matchedTrustPolicies,
      statMentions: parsed.statMentions,
      externalCitationCount,
      hasCiteOrQuote,
      proofBlockCount,
      hasImperativeWebMcp,
      hasDeclarativeWebMcp,
      hasDiscoveryManifest,
      mcpJsonLive: Boolean(probes.mcpJson),
      agentCardLive: Boolean(probes.agentCard),
      llmsTxtLive: Boolean(probes.llmsTxt),
      hasPotentialAction,
      hasLlmsHint,
      hasMainOrArticle,
      hasNavOrHeader,
      h1Count: parsed.h1Count,
      lang: parsed.lang || null,
      wordCount: parsed.wordCount,
      missingAltImgs: parsed.missingAltImgs,
    },
    findings,
    summary: tr
      ? `E-E-A-T, WebMCP & Ajan Okunabilirlik skoru: ${score}/100 (${findings.length} bulgu).`
      : `E-E-A-T, WebMCP & agentic readiness score: ${score}/100 (${findings.length} finding(s)).`,
  };
}

/**
 * Audit a live URL, local HTML file, or raw HTML string for E-E-A-T & WebMCP readiness.
 * @param {string} target
 * @param {{ fetchImpl?: typeof fetch, timeoutMs?: number, lang?: "en" | "tr" }} [opts]
 */
export async function auditPageEeat(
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
    try {
      const res = await fetchImpl(input, {
        redirect: "follow",
        headers: { "user-agent": "Mozilla/5.0 (compatible; geo-check-eeat/4.6)" },
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} fetching ${input}`);
      }
      const finalUrl = res.url || input;
      const html = await res.text();
      const origin = new URL(finalUrl).origin;
      const probeTimeout = Math.min(3000, timeoutMs);
      const [mcpJson, agentCard, llmsTxt] = await Promise.all([
        probeWellKnown(origin, "/.well-known/mcp.json", fetchImpl, probeTimeout),
        probeWellKnown(origin, "/.well-known/agent-card.json", fetchImpl, probeTimeout),
        probeWellKnown(origin, "/llms.txt", fetchImpl, probeTimeout),
      ]);
      return analyzeEeatWebMcpHtml(html, {
        url: finalUrl,
        isLive: true,
        lang,
        probes: { mcpJson, agentCard, llmsTxt },
      });
    } finally {
      clearTimeout(timer);
    }
  }

  if (input.length < 260 && existsSync(input)) {
    const html = readFileSync(input, "utf8");
    return analyzeEeatWebMcpHtml(html, { url: input, isLive: false, lang });
  }

  return analyzeEeatWebMcpHtml(input, { url: "inline-html", isLive: false, lang });
}

/**
 * Format E-E-A-T & WebMCP audit report as Markdown.
 */
export function formatEeatMarkdown(report, lang = "en") {
  const tr = lang === "tr";
  const c = report.categories;
  const s = report.signals;
  const lines = [
    tr
      ? `# E-E-A-T, WebMCP & Ajan Okunabilirlik Raporu: ${report.target}`
      : `# E-E-A-T, WebMCP & Agentic Readiness Report: ${report.target}`,
    "",
    `- **${tr ? "Skor" : "Score"}:** ${report.score}/100 | WebMCP API: ${s.hasImperativeWebMcp || s.hasDeclarativeWebMcp ? "YES" : "NO"} | Discovery: ${s.hasDiscoveryManifest ? "YES" : "NO"} | Citations: ${s.externalCitationCount} | Trust links: ${s.matchedTrustPolicies.length}`,
    `- ${report.summary}`,
    "",
    "| Category | Score |",
    "| --- | --- |",
    `| Provenance & Entity Trust | ${c.provenance.score}/${c.provenance.max} |`,
    `| Transparency & Freshness | ${c.transparency.score}/${c.transparency.max} |`,
    `| Evidence & Citability | ${c.evidence.score}/${c.evidence.max} |`,
    `| WebMCP & Agent Discovery | ${c.webMcp.score}/${c.webMcp.max} |`,
    `| Agentic Browsing Readability | ${c.agentReadability.score}/${c.agentReadability.max} |`,
  ];

  if (report.findings.length > 0) {
    lines.push("", tr ? "## Bulgular & Oneriler" : "## Findings & Recommended Fixes");
    for (const f of report.findings) {
      lines.push(`- **[${f.severity.toUpperCase()}]** (${f.category}) ${f.issue} -> ${f.fix}`);
    }
  }
  return lines.join("\n");
}
