/**
 * Zero-dependency Tiered Internal Link Architecture & Semantic Vector Similarity Engine.
 * Classifies pages into 3 tiers:
 *   - Tier 1: Money / conversion pages (equity destination)
 *   - Tier 2: Supporting hubs, templates, tools, guides (best external backlink targets)
 *   - Tier 3: Long-tail blog, FAQ, detail pages (link up into Tier 2 & siblings)
 *
 * Computes TF-IDF cosine similarity (no external embedding API required),
 * overlays optional Google Search Console (GSC) CSV metrics (EN/TR headers),
 * flags downward equity leakage (Tier 1 -> Tier 3), and renders a visual 3-tier diagram.
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";

const STOPWORDS = new Set([
  // EN
  "the", "and", "for", "that", "this", "with", "from", "your", "you", "are", "was", "were", "have",
  "has", "had", "not", "but", "can", "will", "all", "any", "our", "out", "into", "over", "more",
  "than", "when", "what", "which", "who", "how", "why", "where", "they", "their", "them", "been",
  "also", "just", "like", "very", "its", "one", "two", "use", "using", "used", "about", "after",
  "before", "between", "through", "during", "without", "within", "each", "other", "some", "such",
  "only", "then", "now", "here", "there", "most", "make", "made", "get", "set", "new", "may",
  // TR
  "ve", "ile", "bir", "bu", "su", "da", "de", "ki", "mi", "mu", "icin", "için", "gibi", "daha",
  "cok", "çok", "en", "her", "ama", "fakat", "veya", "ya", "hem", "olarak", "kadar", "sonra", "once",
  "önce", "olan", "olur", "oldu", "var", "yok", "sen", "ben", "biz", "siz", "onlar", "bunu", "sana",
  "bana", "göre", "gore", "etmek", "yapmak", "tum", "tüm", "bizi", "sizin", "bizim", "nasil",
  "nasıl", "neden", "hangi", "ise", "diye", "uzere", "üzere", "artik", "artık", "bile", "sadece",
]);

const SKIP_DIRS = new Set([
  "node_modules", ".git", ".next", "dist", "build", "coverage", ".turbo", "graft", "ios", "android",
]);

const STATIC_EXT = /\.(?:png|jpe?g|gif|svg|webp|avif|ico|css|js|mjs|cjs|pdf|zip|gz|tar|mp4|webm|woff2?|ttf|xml|json|txt)$/i;

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function normalizePath(rawUrlOrPath) {
  const s = String(rawUrlOrPath || "").trim();
  if (!s) return "/";
  try {
    if (/^https?:\/\//i.test(s)) {
      const u = new URL(s);
      let p = u.pathname || "/";
      if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
      return p.toLowerCase();
    }
  } catch {
    // fall through
  }
  let p = s.split("?")[0].split("#")[0];
  if (!p.startsWith("/")) p = `/${p}`;
  if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
  return p.toLowerCase();
}

function stripTags(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text) {
  return String(text || "")
    .toLocaleLowerCase("tr-TR")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter((w) => w.length >= 3 && !/^\d+$/.test(w) && !STOPWORDS.has(w));
}

function parseCsvRow(line) {
  const cells = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

function parseNumber(val) {
  const cleaned = String(val || "").replace(/%/g, "").replace(/\s/g, "").replace(/,/g, ".");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Parse a Google Search Console CSV export (file path or raw CSV string).
 * Supports EN and TR column headers.
 * @param {string} csvInput
 * @returns {Map<string, { path: string, url: string, clicks: number, impressions: number, ctr: number, position: number }>}
 */
export function parseGscCsv(csvInput) {
  const out = new Map();
  const rawInput = String(csvInput || "").trim();
  if (!rawInput) return out;

  const csvText =
    rawInput.length < 260 && !rawInput.includes("\n") && existsSync(rawInput)
      ? readFileSync(rawInput, "utf8")
      : rawInput;

  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return out;

  const rawHeaders = parseCsvRow(lines[0]);
  const headersEn = rawHeaders.map((h) => h.toLowerCase());
  const headersTr = rawHeaders.map((h) => h.toLocaleLowerCase("tr-TR"));
  const findCol = (patterns) =>
    headersEn.findIndex((h, i) => patterns.some((p) => p.test(h) || p.test(headersTr[i])));

  const pageIdx = findCol([/top pages/, /^page$/, /^url$/, /en iyi sayfalar/, /^sayfa$/]);
  const clicksIdx = findCol([/clicks/, /tıklama/, /tiklama/]);
  const impIdx = findCol([/impressions/, /gösterim/, /gosterim/]);
  const ctrIdx = findCol([/^ctr/, /^to$/]);
  const posIdx = findCol([/position/, /konum/]);

  if (pageIdx === -1) return out;

  for (let i = 1; i < lines.length; i += 1) {
    const row = parseCsvRow(lines[i]);
    const urlVal = row[pageIdx] || "";
    if (!urlVal) continue;
    const p = normalizePath(urlVal);
    const rawCtr = ctrIdx !== -1 ? String(row[ctrIdx] || "") : "0";
    let ctr = parseNumber(rawCtr);
    if (rawCtr.includes("%") || ctr > 1) ctr = Math.round((ctr / 100) * 10000) / 10000;

    out.set(p, {
      path: p,
      url: urlVal,
      clicks: clicksIdx !== -1 ? Math.round(parseNumber(row[clicksIdx])) : 0,
      impressions: impIdx !== -1 ? Math.round(parseNumber(row[impIdx])) : 0,
      ctr,
      position: posIdx !== -1 ? Math.round(parseNumber(row[posIdx]) * 10) / 10 : 0,
    });
  }
  return out;
}

/**
 * Classify a page into Tier 1 (Money), Tier 2 (Supporting Hub), or Tier 3 (Long-Tail).
 * @param {{ path: string, title?: string }} page
 * @param {string[]} [moneyPatterns]
 * @returns {1 | 2 | 3}
 */
export function classifyPageTier(page, moneyPatterns = []) {
  const p = normalizePath(page?.path || page?.url || "/");
  for (const pat of moneyPatterns) {
    const cleaned = String(pat || "").trim().toLowerCase();
    if (!cleaned) continue;
    const norm = cleaned.startsWith("/") ? cleaned : `/${cleaned}`;
    if (p === norm || p.startsWith(`${norm}/`)) return 1;
  }

  if (
    p === "/" ||
    /^\/(?:pricing|fiyat|fiyatlar|demo|buy|signup|register|start|product|urun|features|ozellikler|contact|iletisim|software|solutions|cozumler|plans|enterprise)(?:\/|$)/i.test(p)
  ) {
    return 1;
  }

  if (
    /^\/(?:blog|articles|posts|news|faq|sss|help|yardim|glossary|sozluk|docs)\/.+/i.test(p) ||
    p.split("/").filter(Boolean).length >= 3
  ) {
    return 3;
  }

  if (
    /^\/(?:guides?|rehber|templates?|sablon|tools?|araclar|calculator|hesaplama|compare|karsilastir|vs|benchmarks?|resources?|kaynaklar|categories?|blog|docs|use-cases?)(?:\/|$)/i.test(p) ||
    p.split("/").filter(Boolean).length === 1
  ) {
    return 2;
  }

  return 3;
}

function buildIdfMap(docTokenLists) {
  const n = docTokenLists.length || 1;
  const df = new Map();
  for (const tokens of docTokenLists) {
    const seen = new Set(tokens);
    for (const t of seen) {
      df.set(t, (df.get(t) || 0) + 1);
    }
  }
  const idf = new Map();
  for (const [term, count] of df.entries()) {
    idf.set(term, Math.log((n + 1) / (count + 1)) + 1);
  }
  return idf;
}

function tfIdfVector(tokens, idfMap) {
  const tf = new Map();
  for (const t of tokens) {
    tf.set(t, (tf.get(t) || 0) + 1);
  }
  const vec = new Map();
  let normSq = 0;
  for (const [term, count] of tf.entries()) {
    const weight = (1 + Math.log(count)) * (idfMap.get(term) || 1);
    vec.set(term, weight);
    normSq += weight * weight;
  }
  return { vec, norm: Math.sqrt(normSq) };
}

/**
 * Compute TF-IDF cosine similarity (0.00 to 1.00) between two token lists.
 * @param {string[]} tokensA
 * @param {string[]} tokensB
 * @param {Map<string, number>} idfMap
 */
export function computeSemanticSimilarity(tokensA, tokensB, idfMap) {
  if (!tokensA.length || !tokensB.length) return 0;
  const a = tfIdfVector(tokensA, idfMap);
  const b = tfIdfVector(tokensB, idfMap);
  if (a.norm === 0 || b.norm === 0) return 0;
  let dot = 0;
  const [small, large] = a.vec.size <= b.vec.size ? [a.vec, b.vec] : [b.vec, a.vec];
  for (const [term, w] of small.entries()) {
    const w2 = large.get(term);
    if (w2) dot += w * w2;
  }
  return Math.round((dot / (a.norm * b.norm)) * 100) / 100;
}

function sharedTerms(tokensA, tokensB, limit = 3) {
  const setB = new Set(tokensB);
  const counts = new Map();
  for (const t of tokensA) {
    if (setB.has(t)) counts.set(t, (counts.get(t) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([t]) => t);
}

function suggestAnchor(targetPage, common, lang) {
  if (common.length >= 2) return common.slice(0, 3).join(" ");
  const cleanTitle = String(targetPage.title || "")
    .split(/[|—-]/)[0]
    .trim();
  if (cleanTitle && cleanTitle.length <= 44) return cleanTitle;
  const slugWords = normalizePath(targetPage.path).split("/").filter(Boolean).pop() || (lang === "tr" ? "detayli rehber" : "guide");
  return slugWords.replace(/[-_]+/g, " ");
}

/**
 * Core pure engine: build a 3-tier internal link architecture report from normalized pages.
 * @param {Array<{ url?: string, path: string, title?: string, h1?: string, text?: string, internalLinks?: string[] }>} rawPages
 * @param {{ moneyPaths?: string[], gscData?: Map<string, object> | null, minSimilarity?: number, lang?: "en" | "tr", target?: string }} [opts]
 */
export function buildTieredLinkArchitecture(rawPages, opts = {}) {
  const lang = opts.lang === "tr" ? "tr" : "en";
  const tr = lang === "tr";
  const moneyPaths = Array.isArray(opts.moneyPaths) ? opts.moneyPaths : [];
  const gscData = opts.gscData instanceof Map ? opts.gscData : new Map();
  const minSimilarity = typeof opts.minSimilarity === "number" ? opts.minSimilarity : 0.08;

  const byPath = new Map();
  for (const rp of rawPages || []) {
    const p = normalizePath(rp.path || rp.url || "/");
    if (byPath.has(p)) continue;
    const title = String(rp.title || "").trim();
    const h1 = String(rp.h1 || "").trim();
    const text = String(rp.text || "").trim();
    const tokens = tokenize(`${title} ${title} ${h1} ${h1} ${p.replace(/[-_/]/g, " ")} ${text.slice(0, 4000)}`);
    const links = [...new Set((rp.internalLinks || []).map(normalizePath).filter((l) => l && l !== p))];
    const gsc = gscData.get(p) || null;
    byPath.set(p, {
      path: p,
      url: rp.url || p,
      title: title || p,
      h1,
      tier: classifyPageTier({ path: p, title }, moneyPaths),
      internalLinks: links,
      inboundCount: 0,
      tokens,
      gsc,
    });
  }

  const pages = [...byPath.values()];
  const idfMap = buildIdfMap(pages.map((p) => p.tokens));

  // Count inbound links (only for known pages)
  for (const p of pages) {
    for (const target of p.internalLinks) {
      const dst = byPath.get(target);
      if (dst) dst.inboundCount += 1;
    }
  }

  const tier1 = pages.filter((p) => p.tier === 1);
  const tier2 = pages.filter((p) => p.tier === 2);
  const tier3 = pages.filter((p) => p.tier === 3);

  // Detect downward leakage (Tier 1 -> Tier 3)
  const leakageViolations = [];
  for (const src of tier1) {
    for (const dstPath of src.internalLinks) {
      const dst = byPath.get(dstPath);
      if (dst && dst.tier === 3) {
        leakageViolations.push({
          fromPath: src.path,
          fromTitle: src.title,
          toPath: dst.path,
          toTitle: dst.title,
          reason: tr
            ? "Tier 1 (para sayfasi) alt katmandaki Tier 3 uzun kuyruk sayfaya link sizdiriyor."
            : "Tier 1 money page links directly down to a Tier 3 long-tail page (equity leakage).",
          fix: tr
            ? "Baglantiyi once bir Tier 2 hub sayfasina yonlendir veya kaldir."
            : "Route authority through a Tier 2 hub or remove the downward link from the money page.",
        });
      }
    }
  }

  // Generate upward contextual link opportunities (Tier 3 -> Tier 2, Tier 2 -> Tier 1, plus strong T3 siblings)
  const opportunities = [];
  for (const src of pages) {
    const existing = new Set(src.internalLinks);
    let candidates = [];
    if (src.tier === 3) {
      candidates = [...tier2, ...tier3.filter((c) => c.path !== src.path)];
    } else if (src.tier === 2) {
      candidates = tier1;
    } else {
      continue;
    }

    const scored = [];
    for (const dst of candidates) {
      if (existing.has(dst.path)) continue;
      const similarity = computeSemanticSimilarity(src.tokens, dst.tokens, idfMap);
      if (similarity < minSimilarity) continue;
      const common = sharedTerms(src.tokens, dst.tokens, 3);
      const gscBoost = dst.gsc ? Math.min(0.25, dst.gsc.impressions / 10000) : 0;
      const priorityScore = Math.round((similarity + gscBoost) * 100) / 100;
      const direction = `Tier ${src.tier} -> Tier ${dst.tier}`;
      scored.push({
        fromPath: src.path,
        fromTitle: src.title,
        toPath: dst.path,
        toTitle: dst.title,
        fromTier: src.tier,
        toTier: dst.tier,
        direction,
        suggestedAnchor: suggestAnchor(dst, common, lang),
        placement:
          src.tier === 3 && dst.tier === 2
            ? tr ? "Ilk 200 kelime icinde baglamsal" : "Contextual inside first 200 words"
            : tr ? "Ana bolum ici veya CTA oncesi" : "Mid-article contextual or pre-CTA",
        similarity,
        sharedTerms: common,
        priorityScore,
      });
    }

    scored.sort((a, b) => b.priorityScore - a.priorityScore || b.similarity - a.similarity);
    opportunities.push(...scored.slice(0, 3));
  }

  opportunities.sort((a, b) => b.priorityScore - a.priorityScore || b.similarity - a.similarity);
  const topOpportunities = opportunities.slice(0, 25);

  // Rank Tier 2 pages as external backlink targets
  const tier2BacklinkTargets = tier2
    .map((p) => {
      const t3Inbound = tier3.filter((c) => c.internalLinks.includes(p.path)).length;
      const linksToT1 = p.internalLinks.filter((l) => byPath.get(l)?.tier === 1).length;
      const imp = p.gsc?.impressions || 0;
      const score = t3Inbound * 3 + linksToT1 * 4 + p.inboundCount + Math.min(10, Math.round(imp / 500));
      return {
        path: p.path,
        title: p.title,
        inboundFromTier3: t3Inbound,
        linksUpToTier1: linksToT1,
        impressions: imp,
        priorityScore: score,
      };
    })
    .sort((a, b) => b.priorityScore - a.priorityScore);

  // GSC striking-distance pages (high impressions, position 4-20 or low CTR)
  const strikingDistancePages = pages
    .filter(
      (p) =>
        p.gsc &&
        ((p.gsc.impressions >= 100 && p.gsc.position >= 4 && p.gsc.position <= 20) ||
          (p.gsc.impressions >= 500 && p.gsc.ctr < 0.03))
    )
    .sort((a, b) => (b.gsc?.impressions || 0) - (a.gsc?.impressions || 0))
    .slice(0, 15)
    .map((p) => ({
      path: p.path,
      tier: p.tier,
      clicks: p.gsc.clicks,
      impressions: p.gsc.impressions,
      ctr: p.gsc.ctr,
      position: p.gsc.position,
    }));

  // Compute transparent 0-100 architecture score
  const orphanCount = pages.filter((p) => p.path !== "/" && p.inboundCount === 0).length;
  const t2LinkingToT1 = tier2.filter((p) => p.internalLinks.some((l) => byPath.get(l)?.tier === 1)).length;
  const upwardCoveragePts = tier2.length === 0 ? 30 : Math.round((t2LinkingToT1 / tier2.length) * 30);
  const noLeakagePts = Math.max(0, 30 - leakageViolations.length * 10);
  const noOrphansPts = pages.length <= 1 ? 25 : Math.max(0, Math.round((1 - orphanCount / pages.length) * 25));
  const tierBalancePts = (tier1.length > 0 ? 5 : 0) + (tier2.length > 0 ? 5 : 0) + (tier3.length > 0 ? 5 : 0);
  const score = Math.max(0, Math.min(100, upwardCoveragePts + noLeakagePts + noOrphansPts + tierBalancePts));

  const findings = [];
  if (leakageViolations.length > 0) {
    findings.push(
      tr
        ? `${leakageViolations.length} adet Tier 1 -> Tier 3 asagi link sizintisi bulundu.`
        : `Found ${leakageViolations.length} downward Tier 1 -> Tier 3 equity leakage link(s).`
    );
  }
  if (orphanCount > 0) {
    findings.push(
      tr
        ? `${orphanCount} sayfaya hic ic link gelmiyor (yetim sayfa).`
        : `${orphanCount} orphan page(s) have zero inbound internal links.`
    );
  }
  if (tier2.length > 0 && t2LinkingToT1 < tier2.length) {
    findings.push(
      tr
        ? `${tier2.length - t2LinkingToT1}/${tier2.length} Tier 2 hub sayfasi henuz Tier 1 para sayfasina link vermiyor.`
        : `${tier2.length - t2LinkingToT1}/${tier2.length} Tier 2 hub page(s) do not yet link up to a Tier 1 money page.`
    );
  }
  if (topOpportunities.length > 0) {
    findings.push(
      tr
        ? `Anlamsal benzerlige gore ${topOpportunities.length} yukari yonlu ic link firsati tespit edildi.`
        : `Identified ${topOpportunities.length} semantic upward contextual link opportunity(ies).`
    );
  }

  return {
    target: opts.target || "pages",
    lang,
    score,
    reviewCadence: tr ? "Her 14 gunde bir" : "Every 14 days",
    gscAttached: gscData.size > 0,
    summary: {
      totalPages: pages.length,
      tier1Count: tier1.length,
      tier2Count: tier2.length,
      tier3Count: tier3.length,
      orphanCount,
      leakageCount: leakageViolations.length,
      opportunityCount: topOpportunities.length,
    },
    categories: {
      upwardCoverage: { score: upwardCoveragePts, max: 30 },
      noLeakage: { score: noLeakagePts, max: 30 },
      noOrphans: { score: noOrphansPts, max: 25 },
      tierBalance: { score: tierBalancePts, max: 15 },
    },
    tiers: {
      tier1: tier1.map(({ path, title, inboundCount, gsc }) => ({ path, title, inboundCount, gsc })),
      tier2: tier2.map(({ path, title, inboundCount, gsc }) => ({ path, title, inboundCount, gsc })),
      tier3: tier3.map(({ path, title, inboundCount, gsc }) => ({ path, title, inboundCount, gsc })),
    },
    opportunities: topOpportunities,
    leakageViolations,
    tier2BacklinkTargets,
    strikingDistancePages,
    findings,
  };
}

function scanLocalDirForPages(dir) {
  const root = resolve(dir);
  const pages = [];

  const walk = (cur, depth) => {
    if (!existsSync(cur) || depth > 5) return;
    for (const entry of readdirSync(cur, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || SKIP_DIRS.has(entry.name)) continue;
      const full = join(cur, entry.name);
      if (entry.isDirectory()) {
        walk(full, depth + 1);
        continue;
      }
      const ext = extname(entry.name).toLowerCase();
      if (![".html", ".md", ".mdx", ".astro"].includes(ext)) continue;
      const raw = readFileSync(full, "utf8");
      const rel = relative(root, full).replace(/\\/g, "/");
      let route = `/${rel.replace(/\.(?:html|md|mdx|astro)$/i, "").replace(/(?:^|\/)index$/i, "")}`;
      route = normalizePath(route.replace(/^\/content/, "").replace(/^\/pages/, ""));

      let title = "";
      let h1 = "";
      let text = "";
      const internalLinks = [];

      if (ext === ".html" || ext === ".astro") {
        const tm = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        title = tm ? stripTags(tm[1]) : "";
        const hm = raw.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
        h1 = hm ? stripTags(hm[1]) : "";
        text = stripTags(raw);
        for (const m of raw.matchAll(/<a[^>]+href=["']([^"'#]+)["']/gi)) {
          const href = m[1].trim();
          if (href.startsWith("/") && !href.startsWith("//") && !STATIC_EXT.test(href)) {
            internalLinks.push(normalizePath(href));
          }
        }
      } else {
        const fmTitle = raw.match(/^title:\s*["']?([^"'\n]+)["']?/im);
        const mdH1 = raw.match(/^#\s+(.+)$/m);
        title = fmTitle ? fmTitle[1].trim() : mdH1 ? mdH1[1].trim() : "";
        h1 = mdH1 ? mdH1[1].trim() : title;
        text = raw.replace(/^---[\s\S]*?---/, " ").replace(/[#*_`>|[\]()]/g, " ").replace(/\s+/g, " ").trim();
        for (const m of raw.matchAll(/\[[^\]]+\]\((\/[^)#\s]+)\)/g)) {
          if (!STATIC_EXT.test(m[1])) internalLinks.push(normalizePath(m[1]));
        }
      }

      pages.push({ path: route, url: route, title, h1, text, internalLinks });
    }
  };
  walk(root, 0);
  return pages;
}

async function crawlSiteForLinks(startUrl, { maxPages = 25, concurrency = 4, fetchImpl = fetch, timeoutMs = 8000 } = {}) {
  const origin = new URL(startUrl).origin;
  const visited = new Set();
  const queue = [new URL(startUrl).href];
  const pages = [];

  while (queue.length > 0 && pages.length < maxPages) {
    const batch = [];
    while (batch.length < concurrency && queue.length > 0 && pages.length + batch.length < maxPages) {
      const next = queue.shift();
      const norm = `${origin}${normalizePath(next)}`;
      if (visited.has(norm)) continue;
      visited.add(norm);
      batch.push(next);
    }
    if (batch.length === 0) break;

    const results = await Promise.all(
      batch.map(async (url) => {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), timeoutMs);
        try {
          const res = await fetchImpl(url, {
            redirect: "follow",
            headers: { "user-agent": "Mozilla/5.0 (compatible; geo-check-links/4.5)" },
            signal: ctrl.signal,
          });
          if (!res.ok) return null;
          const ct = res.headers?.get?.("content-type") || "";
          if (ct && !/text\/html/i.test(ct)) return null;
          const html = await res.text();
          const finalUrl = res.url || url;
          const tm = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
          const hm = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
          const internalLinks = [];
          for (const m of html.matchAll(/<a[^>]+href=["']([^"'#]+)["']/gi)) {
            try {
              const u = new URL(m[1].trim(), finalUrl);
              if (u.origin === origin && !STATIC_EXT.test(u.pathname)) {
                internalLinks.push(normalizePath(u.pathname));
                const abs = `${origin}${normalizePath(u.pathname)}`;
                if (!visited.has(abs) && queue.length < maxPages * 3) queue.push(abs);
              }
            } catch {
              // ignore bad href
            }
          }
          return {
            path: normalizePath(finalUrl),
            url: finalUrl,
            title: tm ? stripTags(tm[1]) : "",
            h1: hm ? stripTags(hm[1]) : "",
            text: stripTags(html),
            internalLinks,
          };
        } catch {
          return null;
        } finally {
          clearTimeout(timer);
        }
      })
    );

    for (const r of results) {
      if (r && pages.length < maxPages) pages.push(r);
    }
  }
  return pages;
}

/**
 * Run Tiered Internal Link Architecture analysis on a live URL, local directory, or pre-parsed pages array.
 * @param {string | Array<object>} target
 * @param {{ moneyPaths?: string[] | string, gscCsv?: string, maxPages?: number, concurrency?: number, minSimilarity?: number, fetchImpl?: typeof fetch, lang?: "en" | "tr" }} [opts]
 */
export async function analyzeTieredLinks(target, opts = {}) {
  const moneyPaths = Array.isArray(opts.moneyPaths)
    ? opts.moneyPaths
    : String(opts.moneyPaths || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
  const gscData = opts.gscCsv ? parseGscCsv(opts.gscCsv) : new Map();

  let pages = [];
  let label = "pages";
  if (Array.isArray(target)) {
    pages = target;
  } else {
    const input = String(target || "").trim();
    if (!input) throw new Error("Provide a live URL, local directory path, or page array.");
    label = input;
    if (/^https?:\/\//i.test(input)) {
      pages = await crawlSiteForLinks(input, {
        maxPages: Math.min(80, Math.max(2, Number(opts.maxPages || 25))),
        concurrency: Math.min(8, Math.max(1, Number(opts.concurrency || 4))),
        fetchImpl: opts.fetchImpl || fetch,
      });
    } else if (existsSync(input)) {
      pages = scanLocalDirForPages(input);
    } else {
      throw new Error(`Target not found: ${input}`);
    }
  }

  return buildTieredLinkArchitecture(pages, {
    target: label,
    moneyPaths,
    gscData,
    minSimilarity: opts.minSimilarity,
    lang: opts.lang === "tr" ? "tr" : "en",
  });
}

/**
 * Format Tiered Internal Link Architecture report as clean Markdown.
 */
export function formatTieredLinksMarkdown(report, lang = "en") {
  const tr = lang === "tr";
  const s = report.summary;
  const lines = [
    tr ? `# Katmanli Ic Link Mimarisi: ${report.target}` : `# Tiered Internal Link Architecture: ${report.target}`,
    "",
    `- **${tr ? "Skor" : "Score"}:** ${report.score}/100 | **Pages:** ${s.totalPages} (T1: ${s.tier1Count} · T2: ${s.tier2Count} · T3: ${s.tier3Count}) | **Leakage:** ${s.leakageCount} | **Orphans:** ${s.orphanCount} | **Cadence:** ${report.reviewCadence}`,
  ];

  if (report.opportunities.length > 0) {
    lines.push(
      "",
      tr ? "## Anlamsal Yukari Ic Link Firsatlari" : "## Contextual Upward Link Opportunities",
      "| Flow | Source | Suggested Anchor | Target | Similarity |",
      "| --- | --- | --- | --- | --- |",
      ...report.opportunities.slice(0, 12).map(
        (o) => `| \`${o.direction}\` | \`${o.fromPath}\` | "${o.suggestedAnchor}" | \`${o.toPath}\` | ${o.similarity.toFixed(2)} |`
      )
    );
  }

  if (report.leakageViolations.length > 0) {
    lines.push(
      "",
      tr ? "## Asagi Link Sizintisi (Tier 1 -> Tier 3)" : "## Downward Equity Leakage (Tier 1 -> Tier 3)",
      ...report.leakageViolations.map((v) => `- [!] \`${v.fromPath}\` -> \`${v.toPath}\`: ${v.fix}`)
    );
  }

  if (report.tier2BacklinkTargets.length > 0) {
    lines.push(
      "",
      tr ? "## Tier 2 Dis Backlink Hedefleri" : "## Priority Tier 2 Backlink Targets",
      ...report.tier2BacklinkTargets.slice(0, 8).map(
        (t) => `- \`${t.path}\` (T3 inbound: ${t.inboundFromTier3}, T1 links: ${t.linksUpToTier1}, GSC imp: ${t.impressions})`
      )
    );
  }

  if (report.strikingDistancePages.length > 0) {
    lines.push(
      "",
      tr ? "## GSC Firsat Sayfalari (Pozisyon 4-20)" : "## GSC Striking-Distance Pages (Pos 4-20)",
      ...report.strikingDistancePages.slice(0, 8).map(
        (p) => `- \`${p.path}\` (T${p.tier} · imp: ${p.impressions}, pos: ${p.position}, CTR: ${(p.ctr * 100).toFixed(1)}%)`
      )
    );
  }

  return lines.join("\n");
}

/**
 * Render cream-paper editorial HTML dashboard with visual 3-tier link diagram.
 */
export function renderHtmlTieredLinksReport(report, lang = "en") {
  const tr = lang === "tr";
  const s = report.summary;
  const pillColor = (sim) => (sim >= 0.45 ? "#0F766E" : sim >= 0.25 ? "#1D4ED8" : "#57534E");

  const tierList = (items) =>
    items.length === 0
      ? `<span class="muted">${tr ? "Sayfa yok" : "No pages"}</span>`
      : items
          .slice(0, 6)
          .map((i) => `<span class="node">${escapeHtml(i.path)}</span>`)
          .join("");

  const leakageHtml =
    report.leakageViolations.length > 0
      ? `<section class="alert"><h2>${tr ? "Asagi Link Sizintisi (Tier 1 -> Tier 3)" : "Downward Equity Leakage (Tier 1 -> Tier 3)"}</h2><ul>${report.leakageViolations
          .map((v) => `<li><code>${escapeHtml(v.fromPath)}</code> &rarr; <code>${escapeHtml(v.toPath)}</code>: ${escapeHtml(v.fix)}</li>`)
          .join("")}</ul></section>`
      : "";

  const oppRows = report.opportunities
    .slice(0, 15)
    .map(
      (o) =>
        `<tr><td><code>${escapeHtml(o.direction)}</code></td><td><code>${escapeHtml(o.fromPath)}</code></td><td><strong>${escapeHtml(o.suggestedAnchor)}</strong></td><td><code>${escapeHtml(o.toPath)}</code></td><td><span class="pill" style="color:${pillColor(o.similarity)};border-color:${pillColor(o.similarity)}">${o.similarity.toFixed(2)}</span></td></tr>`
    )
    .join("");

  return `<!doctype html>
<html lang="${tr ? "tr" : "en"}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>geo-check Tiered Internal Links — ${escapeHtml(report.target)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #F4F0E8; color: #161514; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif; padding: 48px 24px; line-height: 1.5; }
  main { max-width: 1020px; margin: 0 auto; }
  .eyebrow { display: flex; justify-content: space-between; font-family: "SF Mono", Menlo, monospace; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #6B665E; padding-bottom: 12px; border-bottom: 2px solid #161514; margin-bottom: 22px; }
  h1 { font-family: Georgia, serif; font-size: 38px; font-weight: 400; margin-bottom: 18px; }
  .kpis { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; margin-bottom: 20px; }
  .kpi { background: #FAF8F3; border: 1px solid #D8D1C5; border-radius: 10px; padding: 12px 14px; }
  .kpi-lbl { font-family: "SF Mono", Menlo, monospace; font-size: 10.5px; text-transform: uppercase; color: #6B665E; margin-bottom: 4px; }
  .kpi-val { font-family: Georgia, serif; font-size: 24px; font-weight: 700; }
  .diagram { background: #FAF8F3; border: 1px solid #D8D1C5; border-radius: 12px; padding: 20px; margin-bottom: 18px; display: flex; flex-direction: column; gap: 10px; align-items: center; }
  .tier-box { width: 100%; border: 1.5px solid #D8D1C5; border-radius: 10px; padding: 12px 16px; background: #FFFFFF; }
  .tier-box.t1 { border-color: #0F766E; }
  .tier-box.t2 { border-color: #1D4ED8; }
  .tier-lbl { font-family: "SF Mono", Menlo, monospace; font-size: 11px; font-weight: 700; text-transform: uppercase; margin-bottom: 6px; color: #44403C; }
  .node { display: inline-block; background: #F4F0E8; border: 1px solid #D8D1C5; border-radius: 6px; padding: 3px 8px; font-family: "SF Mono", Menlo, monospace; font-size: 12px; margin: 2px 4px 2px 0; }
  .arrow { font-family: "SF Mono", Menlo, monospace; font-size: 12px; color: #0F766E; font-weight: 700; }
  .alert { background: #FDF4F3; border: 1px solid #E7B8B3; border-radius: 10px; padding: 16px 20px; margin-bottom: 16px; }
  .alert h2 { font-family: Georgia, serif; font-size: 20px; color: #991B1B; margin-bottom: 8px; }
  .alert ul { padding-left: 18px; font-size: 13.5px; }
  .card { background: #FAF8F3; border: 1px solid #D8D1C5; border-radius: 10px; padding: 18px 20px; margin-bottom: 16px; }
  .card h2 { font-family: Georgia, serif; font-size: 21px; margin-bottom: 10px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { padding: 9px 10px; border-bottom: 1px solid #E5DFD3; text-align: left; }
  th { font-family: "SF Mono", Menlo, monospace; font-size: 10.5px; text-transform: uppercase; color: #6B665E; background: #EFECE4; }
  .pill { display: inline-block; padding: 2px 7px; border-radius: 4px; border: 1px solid; font-family: "SF Mono", Menlo, monospace; font-size: 11px; font-weight: 700; }
  .muted { color: #6B665E; font-size: 12.5px; }
</style>
</head>
<body>
<main>
  <div class="eyebrow"><span>GEO-CHECK V4.5 · TIERED INTERNAL LINKS</span><span>${escapeHtml(report.reviewCadence)}</span></div>
  <h1>${tr ? "3 Katmanli Ic Link Mimarisi" : "3-Tier Internal Link Architecture"}</h1>
  <div class="kpis">
    <div class="kpi"><div class="kpi-lbl">SCORE</div><div class="kpi-val">${report.score}/100</div></div>
    <div class="kpi"><div class="kpi-lbl">TIER 1</div><div class="kpi-val">${s.tier1Count}</div></div>
    <div class="kpi"><div class="kpi-lbl">TIER 2</div><div class="kpi-val">${s.tier2Count}</div></div>
    <div class="kpi"><div class="kpi-lbl">TIER 3</div><div class="kpi-val">${s.tier3Count}</div></div>
    <div class="kpi"><div class="kpi-lbl">LEAKAGE</div><div class="kpi-val">${s.leakageCount}</div></div>
  </div>
  <section class="diagram">
    <div class="tier-box t1"><div class="tier-lbl">TIER 1 · ${tr ? "Para / Donusum Sayfalari" : "Money / Conversion Pages"}</div>${tierList(report.tiers.tier1)}</div>
    <div class="arrow">&uarr; ${tr ? "Yukari ic link akisi (asagi sizinti yok)" : "Upward equity flow (no downward leakage)"} &uarr;</div>
    <div class="tier-box t2"><div class="tier-lbl">TIER 2 · ${tr ? "Destek Hublari + Dis Backlink Hedefleri" : "Supporting Hubs + External Backlink Targets"}</div>${tierList(report.tiers.tier2)}</div>
    <div class="arrow">&uarr; ${tr ? "TF-IDF anlamsal benzerlikle bagla" : "Connect via TF-IDF semantic similarity"} &uarr;</div>
    <div class="tier-box"><div class="tier-lbl">TIER 3 · ${tr ? "Uzun Kuyruk Blog / SSS" : "Long-Tail Blog / FAQ Pages"}</div>${tierList(report.tiers.tier3)}</div>
  </section>
  ${leakageHtml}
  <section class="card">
    <h2>${tr ? "Anlamsal Baglamsal Link Firsatlari" : "Contextual Link Opportunities"}</h2>
    <table>
      <thead><tr><th>Flow</th><th>Source</th><th>Suggested Anchor</th><th>Target</th><th>Sim</th></tr></thead>
      <tbody>${oppRows || `<tr><td colspan="5" class="muted">${tr ? "Yeni firsat yok" : "No new opportunities"}</td></tr>`}</tbody>
    </table>
  </section>
</main>
</body>
</html>`;
}
