/**
 * Zero-dependency On-Page Keyword, Heading Intent & Question Gap Engine.
 * Supports Unicode-safe English and Turkish tokenization.
 */

import { existsSync, readFileSync } from "node:fs";

const STOPWORDS_EN = new Set([
  "the", "and", "for", "that", "this", "with", "from", "your", "you", "are", "was", "were", "have",
  "has", "had", "not", "but", "can", "will", "all", "any", "our", "out", "into", "over", "more",
  "than", "when", "what", "which", "who", "how", "why", "where", "they", "their", "them", "been",
  "also", "just", "like", "very", "its", "one", "two", "use", "using", "used", "about", "after",
  "before", "between", "through", "during", "without", "within", "each", "other", "some", "such",
  "only", "then", "now", "here", "there", "most", "make", "made", "get", "set", "new", "may", "can",
]);

const STOPWORDS_TR = new Set([
  "ve", "ile", "bir", "bu", "su", "da", "de", "ki", "mi", "mu", "icin", "için", "gibi", "daha",
  "cok", "çok", "en", "her", "ama", "fakat", "veya", "ya", "hem", "olarak", "kadar", "sonra", "once",
  "önce", "olan", "olur", "oldu", "var", "yok", "sen", "ben", "biz", "siz", "onlar", "bunu", "sana",
  "bana", "göre", "gore", "olan", "etmek", "yapmak", "tum", "tüm", "bizi", "sizin", "bizim", "nasil",
  "nasıl", "neden", "hangi", "ne", "ise", "diye", "üzere", "uzere", "artik", "artık", "bile", "sadece",
]);

function stripTags(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractFirst(regex, text) {
  const m = String(text || "").match(regex);
  return m ? stripTags(m[1]) : "";
}

function extractMetaDescription(html) {
  return (
    extractFirst(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i, html) ||
    extractFirst(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i, html)
  );
}

function normalizeText(text, lang) {
  const lowered = lang === "tr" ? String(text || "").toLocaleLowerCase("tr-TR") : String(text || "").toLowerCase();
  return lowered
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text, lang) {
  const stops = lang === "tr" ? STOPWORDS_TR : STOPWORDS_EN;
  return normalizeText(text, lang)
    .split(" ")
    .filter((w) => w.length >= 3 && !/^\d+$/.test(w) && !stops.has(w) && !STOPWORDS_EN.has(w));
}

function addWeighted(scores, tokens, weight) {
  for (const t of tokens) {
    scores.set(t, (scores.get(t) || 0) + weight);
  }
}

function collectPhrases(tokens, phraseCounts) {
  for (let i = 0; i < tokens.length - 1; i += 1) {
    const a = tokens[i];
    const b = tokens[i + 1];
    if (a === b) continue;
    const bi = `${a} ${b}`;
    phraseCounts.set(bi, (phraseCounts.get(bi) || 0) + 1);
    if (i < tokens.length - 2) {
      const c = tokens[i + 2];
      if (c !== a && c !== b) {
        const tri = `${a} ${b} ${c}`;
        phraseCounts.set(tri, (phraseCounts.get(tri) || 0) + 1);
      }
    }
  }
}

function buildQuestionOpportunities(topPhrases, topKeywords, lang) {
  const tr = lang === "tr";
  const seeds = [];
  for (const p of topPhrases) {
    if (seeds.length >= 3) break;
    seeds.push(p.phrase);
  }
  for (const k of topKeywords) {
    if (seeds.length >= 4) break;
    if (!seeds.some((s) => s.includes(k.keyword))) seeds.push(k.keyword);
  }
  const primary = seeds[0] || (tr ? "bu konu" : "this topic");
  const secondary = seeds[1] || primary;

  if (tr) {
    return [
      { intent: "definition", heading: `${primary} nedir ve nasil calisir?` },
      { intent: "how-to", heading: `${primary} adim adim nasil uygulanir?` },
      { intent: "comparison", heading: `${primary} ile ${secondary} arasindaki fark nedir?` },
      { intent: "checklist", heading: `${primary} kurarken en sik yapilan hatalar nelerdir?` },
      { intent: "cost", heading: `${primary} ne kadar surer ve ucretsiz alternatifi var mi?` },
      { intent: "faq", heading: `${secondary} kimler icin en uygun secenektir?` },
    ];
  }
  return [
    { intent: "definition", heading: `What is ${primary} and how does it work?` },
    { intent: "how-to", heading: `How do you set up ${primary} step by step?` },
    { intent: "comparison", heading: `How does ${primary} compare to ${secondary}?` },
    { intent: "mistakes", heading: `What are the most common mistakes with ${primary}?` },
    { intent: "cost", heading: `Is there a free or open-source alternative for ${primary}?` },
    { intent: "fit", heading: `Who should use ${secondary} and when?` },
  ];
}

/**
 * Analyze raw HTML for keyword focus, Title-H1-Body alignment, and AI-citable question gaps.
 * @param {string} html
 * @param {{ url?: string, lang?: "en" | "tr" }} [opts]
 */
export function analyzeKeywordsFromHtml(html, opts = {}) {
  const rawHtml = String(html || "");
  const url = String(opts.url || "");
  const lang = opts.lang === "tr" ? "tr" : "en";
  const tr = lang === "tr";

  const title = extractFirst(/<title[^>]*>([\s\S]*?)<\/title>/i, rawHtml);
  const description = extractMetaDescription(rawHtml);
  const h1List = [...rawHtml.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => stripTags(m[1])).filter(Boolean);
  const subHeadings = [...rawHtml.matchAll(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/gi)].map((m) => stripTags(m[1])).filter(Boolean);
  const firstH1 = h1List[0] || "";
  const bodyText = stripTags(rawHtml);

  let slugText = "";
  if (/^https?:\/\//i.test(url)) {
    try {
      slugText = new URL(url).pathname.replace(/[/_-]+/g, " ");
    } catch {
      slugText = "";
    }
  }

  const titleTokens = tokenize(title, lang);
  const h1Tokens = tokenize(firstH1, lang);
  const headingTokens = tokenize(subHeadings.join(" "), lang);
  const descTokens = tokenize(description, lang);
  const slugTokens = tokenize(slugText, lang);
  const bodyTokens = tokenize(bodyText, lang);

  const weighted = new Map();
  addWeighted(weighted, titleTokens, 5);
  addWeighted(weighted, h1Tokens, 4);
  addWeighted(weighted, headingTokens, 3);
  addWeighted(weighted, descTokens, 2);
  addWeighted(weighted, slugTokens, 2);
  addWeighted(weighted, bodyTokens, 1);

  const titleSet = new Set(titleTokens);
  const h1Set = new Set(h1Tokens);
  const descSet = new Set(descTokens);
  const headingSet = new Set(headingTokens);
  const bodySet = new Set(bodyTokens);

  const topKeywords = [...weighted.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 12)
    .map(([keyword, weight]) => ({
      keyword,
      weight,
      inTitle: titleSet.has(keyword),
      inH1: h1Set.has(keyword),
      inDescription: descSet.has(keyword),
      inHeadings: headingSet.has(keyword),
    }));

  const phraseCounts = new Map();
  collectPhrases(titleTokens, phraseCounts);
  collectPhrases(h1Tokens, phraseCounts);
  collectPhrases(headingTokens, phraseCounts);
  collectPhrases(bodyTokens, phraseCounts);

  const topPhrases = [...phraseCounts.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([phrase, count]) => ({ phrase, count }));

  const uniqueTitleTerms = [...titleSet];
  const matchedH1 = uniqueTitleTerms.filter((t) => h1Set.has(t)).length;
  const matchedBody = uniqueTitleTerms.filter((t) => bodySet.has(t)).length;
  const matchedDesc = uniqueTitleTerms.filter((t) => descSet.has(t)).length;
  const titleH1Ratio = uniqueTitleTerms.length > 0 ? matchedH1 / uniqueTitleTerms.length : 0;
  const titleBodyRatio = uniqueTitleTerms.length > 0 ? matchedBody / uniqueTitleTerms.length : 0;
  const titleDescRatio = uniqueTitleTerms.length > 0 ? matchedDesc / uniqueTitleTerms.length : 0;

  const alignmentScore =
    uniqueTitleTerms.length === 0
      ? 0
      : Math.round((titleH1Ratio * 0.4 + titleBodyRatio * 0.35 + titleDescRatio * 0.25) * 100);

  const existingQuestionHeadings = subHeadings.filter((h) => h.includes("?")).length;
  const questionOpportunities = buildQuestionOpportunities(topPhrases, topKeywords, lang);

  const findings = [];
  if (!title) {
    findings.push(tr ? "<title> etiketi eksik; anahtar kelime odak puani dustu." : "Missing <title> tag; topical focus cannot be aligned.");
  }
  if (!firstH1) {
    findings.push(tr ? "Sayfada <h1> basligi eksik." : "Missing <h1> heading on page.");
  } else if (uniqueTitleTerms.length > 0 && titleH1Ratio === 0) {
    findings.push(
      tr
        ? "<title> ve <h1> arasinda ortak anahtar kelime yok; arama niyeti hizalamasi zayif."
        : "Zero keyword overlap between <title> and <h1>; strengthen topical alignment."
    );
  }
  if (!description) {
    findings.push(tr ? "Meta description eksik." : "Missing meta description.");
  }
  if (existingQuestionHeadings === 0) {
    findings.push(
      tr
        ? "Hic soru bicimli alt baslik (h2/h3 ?) yok; alttaki 6 hazir sorudan ekle."
        : "No question-formatted h2/h3 headings found; add 2-3 from the opportunities list."
    );
  }

  const wordCount = bodyText ? bodyText.split(/\s+/).length : 0;
  const depthBonus = wordCount >= 300 ? 15 : wordCount >= 120 ? 10 : wordCount >= 40 ? 5 : 0;
  const questionBonus = existingQuestionHeadings >= 2 ? 15 : existingQuestionHeadings === 1 ? 8 : 0;
  const score = Math.max(0, Math.min(100, Math.round(alignmentScore * 0.7 + depthBonus + questionBonus)));

  return {
    target: url || "inline-html",
    lang,
    score,
    wordCount,
    title,
    firstH1,
    existingQuestionHeadings,
    alignment: {
      score: alignmentScore,
      titleTermsCount: uniqueTitleTerms.length,
      titleInH1: matchedH1,
      titleInDescription: matchedDesc,
      titleInBody: matchedBody,
    },
    topKeywords,
    topPhrases,
    questionOpportunities,
    findings,
  };
}

/**
 * Audit a live URL, local HTML file path, or raw HTML string for keyword & heading-intent gaps.
 * @param {string} target
 * @param {{ fetchImpl?: typeof fetch, timeoutMs?: number, lang?: "en" | "tr" }} [opts]
 */
export async function auditPageKeywords(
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
        headers: { "user-agent": "Mozilla/5.0 (compatible; geo-check-keywords/4.3)" },
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} fetching ${input}`);
      }
      const html = await res.text();
      return analyzeKeywordsFromHtml(html, { url: res.url || input, lang });
    } finally {
      clearTimeout(timer);
    }
  }

  if (input.length < 260 && existsSync(input)) {
    const html = readFileSync(input, "utf8");
    return analyzeKeywordsFromHtml(html, { url: input, lang });
  }

  return analyzeKeywordsFromHtml(input, { url: "inline-html", lang });
}

/**
 * Format keyword & intent gap report as Markdown.
 */
export function formatKeywordsMarkdown(report, lang = "en") {
  const tr = lang === "tr";
  const lines = [
    tr ? `# Anahtar Kelime & Niyet Acigi Raporu: ${report.target}` : `# Keyword & Intent Gap Report: ${report.target}`,
    "",
    `- **${tr ? "Skor" : "Score"}:** ${report.score}/100 | **Alignment:** ${report.alignment.score}% | **Words:** ${report.wordCount} | **Q-Headings:** ${report.existingQuestionHeadings}`,
  ];

  if (report.topKeywords.length > 0) {
    lines.push(
      "",
      tr ? "## En Guclu Terimler" : "## Top Weighted Terms",
      "| Keyword | Weight | Title | H1 | Desc | H2/H3 |",
      "| --- | --- | --- | --- | --- | --- |",
      ...report.topKeywords.slice(0, 8).map(
        (k) => `| \`${k.keyword}\` | ${k.weight} | ${k.inTitle ? "Y" : "-"} | ${k.inH1 ? "Y" : "-"} | ${k.inDescription ? "Y" : "-"} | ${k.inHeadings ? "Y" : "-"} |`
      )
    );
  }

  if (report.topPhrases.length > 0) {
    lines.push(
      "",
      tr ? "## Tekrar Eden Ifadeler (2-3 Kelime)" : "## Top Phrases (2-3 Words)",
      ...report.topPhrases.slice(0, 6).map((p) => `- \`${p.phrase}\` (${p.count}x)`)
    );
  }

  lines.push(
    "",
    tr ? "## AI Alintisi Icin Hazir Soru Basliklari" : "## Ready Question Heading Opportunities",
    ...report.questionOpportunities.map((q) => `- [${q.intent}] \`<h2>${q.heading}</h2>\``)
  );

  if (report.findings.length > 0) {
    lines.push("", tr ? "## Bulgular" : "## Findings", ...report.findings.map((f) => `- [!] ${f}`));
  }

  return lines.join("\n");
}
