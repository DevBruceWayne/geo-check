/**
 * Competitor comparison engine — side-by-side SEO & AI Search Visibility (GEO) diff.
 */

import { VERSION } from "./version.js";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const CATEGORY_KEYS = [
  ["crawlers", "AI Crawler Access", "AI Bot Erişimi", 20],
  ["readability", "No-JS Readability", "No-JS Okunabilirlik", 20],
  ["schema", "Structured Data", "Yapısal Veri (Schema)", 15],
  ["technical", "Technical Basics", "Teknik Temel", 20],
  ["aiNative", "AI-Native Discovery", "AI-Native Keşif", 15],
  ["citability", "Citability", "Alıntılanabilirlik", 10],
];

function extractSignals(audit) {
  const bots = audit.robots?.bots || {};
  const crawlersOpen = ["OAI-SearchBot", "PerplexityBot", "Claude-SearchBot", "Googlebot"].every(
    (b) => bots[b] !== "blocked"
  );
  const liveFetchOk =
    audit.aiFetchStatus === 200 &&
    (audit.perplexityFetchStatus === undefined || audit.perplexityFetchStatus === 200) &&
    (audit.claudeFetchStatus === undefined || audit.claudeFetchStatus === 200);
  const sitemapOk = audit.sitemap ? audit.sitemap.valid : audit.sitemapStatus === 200;
  const llmsOk = audit.llmsValidation ? audit.llmsValidation.valid : audit.llmsTxtStatus === 200;
  const llmsFullOk = audit.llmsFullValidation
    ? audit.llmsFullValidation.valid
    : audit.llmsFullTxtStatus === 200;
  const agentCardOk = audit.agentCardValidation
    ? audit.agentCardValidation.valid
    : audit.agentCardStatus === 200;
  const imgCount = audit.html?.imgCount || 0;
  const imgAltOk = imgCount === 0 || (audit.html?.imgsWithAlt || 0) / imgCount >= 0.8;

  return [
    {
      id: "ai-bots",
      en: "AI search bots allowed in robots.txt",
      tr: "robots.txt içinde AI arama botları açık",
      ok: crawlersOpen,
    },
    {
      id: "live-fetch",
      en: "HTTP 200 for OAI-SearchBot, PerplexityBot & Claude-SearchBot",
      tr: "OAI-SearchBot, PerplexityBot ve Claude-SearchBot için HTTP 200",
      ok: liveFetchOk,
    },
    {
      id: "ssr",
      en: "No-JS SSR/SSG readability (no noindex)",
      tr: "JS olmadan SSR/SSG okunabilirlik (noindex yok)",
      ok: Boolean(audit.html?.ssrReadable && !audit.html?.noindex && !audit.xRobotsNoindex),
    },
    {
      id: "json-ld",
      en: "Valid JSON-LD structured data",
      tr: "Geçerli JSON-LD yapısal veri",
      ok:
        (audit.html?.jsonLdTypes || []).length > 0 &&
        !audit.html.jsonLdTypes.includes("INVALID_JSON"),
    },
    {
      id: "same-as",
      en: "Entity sameAs profile links in JSON-LD",
      tr: "JSON-LD içinde sameAs profil bağlantıları",
      ok: Boolean(audit.html?.hasSameAs),
    },
    {
      id: "sitemap",
      en: "Valid XML sitemap.xml",
      tr: "Geçerli XML sitemap.xml",
      ok: Boolean(sitemapOk),
    },
    {
      id: "og-tags",
      en: "Open Graph tags (og:title / og:image)",
      tr: "Open Graph etiketleri (og:title / og:image)",
      ok: Boolean(audit.html?.ogTitle || audit.html?.ogImage),
    },
    {
      id: "llms-txt",
      en: "Valid /llms.txt Markdown index",
      tr: "Geçerli /llms.txt Markdown dizini",
      ok: Boolean(llmsOk),
    },
    {
      id: "llms-full",
      en: "Valid /llms-full.txt expanded AI context",
      tr: "Geçerli /llms-full.txt genişletilmiş AI bağlamı",
      ok: Boolean(llmsFullOk),
    },
    {
      id: "agent-card",
      en: "Valid /.well-known/agent-card.json",
      tr: "Geçerli /.well-known/agent-card.json",
      ok: Boolean(agentCardOk),
    },
    {
      id: "citability-struct",
      en: "Question headings or lists/tables for AI citation",
      tr: "AI alıntısı için soru başlıkları veya liste/tablo",
      ok: (audit.html?.questionHeadings || 0) > 0 || (audit.html?.listOrTableCount || 0) > 0,
    },
    {
      id: "img-alt",
      en: "Image alt text coverage >= 80%",
      tr: "Görsel alt metin oranı >= %80",
      ok: imgAltOk,
    },
  ];
}

/**
 * Compare a primary site audit against a competitor site audit.
 * @param {object} primary
 * @param {object} competitor
 * @param {"en" | "tr"} lang
 */
export function compareAudits(primary, competitor, lang = "en") {
  const tr = lang === "tr";
  const pScore = primary.score ?? 0;
  const cScore = competitor.score ?? 0;
  const delta = pScore - cScore;
  const winner = delta > 0 ? "primary" : delta < 0 ? "competitor" : "tie";

  const categories = CATEGORY_KEYS.map(([key, enLabel, trLabel, max]) => {
    const pVal = primary.categories?.[key]?.score ?? 0;
    const cVal = competitor.categories?.[key]?.score ?? 0;
    return {
      key,
      label: tr ? trLabel : enLabel,
      primary: pVal,
      competitor: cVal,
      max,
      delta: pVal - cVal,
    };
  });

  const pSignals = extractSignals(primary);
  const cSignals = extractSignals(competitor);

  const gaps = [];
  const advantages = [];
  for (let i = 0; i < pSignals.length; i += 1) {
    const pSig = pSignals[i];
    const cSig = cSignals[i];
    if (!pSig.ok && cSig.ok) {
      gaps.push({ id: pSig.id, signal: tr ? pSig.tr : pSig.en });
    } else if (pSig.ok && !cSig.ok) {
      advantages.push({ id: pSig.id, signal: tr ? pSig.tr : pSig.en });
    }
  }

  return {
    primary: { url: primary.url, score: pScore, platforms: primary.platforms || [] },
    competitor: { url: competitor.url, score: cScore, platforms: competitor.platforms || [] },
    delta,
    winner,
    categories,
    gaps,
    advantages,
  };
}

function fmtDelta(n) {
  return n > 0 ? `+${n}` : `${n}`;
}

/**
 * Format a competitor comparison as Markdown.
 * @param {object} comparison
 * @param {"en" | "tr"} lang
 */
export function formatCompareMarkdown(comparison, lang = "en") {
  const tr = lang === "tr";
  const rows = comparison.categories
    .map(
      (c) =>
        `| ${c.label} | ${c.primary}/${c.max} | ${c.competitor}/${c.max} | ${fmtDelta(c.delta)} |`
    )
    .join("\n");

  const gapLines =
    comparison.gaps.length > 0
      ? comparison.gaps.map((g) => `- [ ] ${g.signal}`).join("\n")
      : tr
        ? "- Rakibin senden üstün olduğu bir sinyal bulunmadı."
        : "- No signals where competitor leads.";

  const advLines =
    comparison.advantages.length > 0
      ? comparison.advantages.map((a) => `- [x] ${a.signal}`).join("\n")
      : tr
        ? "- Belirgin bir ek avantaj sinyali yok."
        : "- No unique advantage signals detected.";

  return [
    tr ? "# SEO & GEO Rakip Karşılaştırması" : "# SEO & GEO Competitor Comparison",
    "",
    `- **${tr ? "Birincil" : "Primary"}:** ${comparison.primary.url} (**${comparison.primary.score}/100**)`,
    `- **${tr ? "Rakip" : "Competitor"}:** ${comparison.competitor.url} (**${comparison.competitor.score}/100**)`,
    `- **${tr ? "Fark" : "Delta"}:** **${fmtDelta(comparison.delta)}** (${
      comparison.winner === "primary"
        ? tr
          ? "Öndesin"
          : "Primary leads"
        : comparison.winner === "competitor"
          ? tr
            ? "Rakip önde"
            : "Competitor leads"
          : tr
            ? "Berabere"
            : "Tie"
    })`,
    "",
    `| ${tr ? "Kategori" : "Category"} | ${tr ? "Birincil" : "Primary"} | ${tr ? "Rakip" : "Competitor"} | ${tr ? "Fark" : "Delta"} |`,
    "| --- | ---: | ---: | ---: |",
    rows,
    "",
    tr
      ? "## Rakibin Önde Olduğu Noktalar (Öncelikli Açıklar)"
      : "## Where Competitor Leads (Actionable Gaps)",
    gapLines,
    "",
    tr ? "## Senin Avantajların" : "## Your Advantages",
    advLines,
  ].join("\n");
}

/**
 * Render a cream-paper editorial HTML competitor comparison report.
 * @param {object} comparison
 * @param {"en" | "tr"} lang
 */
export function renderHtmlCompareReport(comparison, lang = "en") {
  const tr = lang === "tr";
  const deltaColor =
    comparison.delta > 0 ? "#0F766E" : comparison.delta < 0 ? "#B91C1C" : "#57534E";

  const tableRows = comparison.categories
    .map((c) => {
      const cls = c.delta > 0 ? "d-pos" : c.delta < 0 ? "d-neg" : "d-even";
      return `<tr>
        <td>${escapeHtml(c.label)}</td>
        <td class="num">${c.primary}/${c.max}</td>
        <td class="num">${c.competitor}/${c.max}</td>
        <td class="num"><span class="delta ${cls}">${fmtDelta(c.delta)}</span></td>
      </tr>`;
    })
    .join("\n");

  const gapItems =
    comparison.gaps.length > 0
      ? comparison.gaps
          .map((g) => `<li><span class="badge-gap">GAP</span> ${escapeHtml(g.signal)}</li>`)
          .join("\n")
      : `<li class="empty">${
          tr ? "Rakibin üstün olduğu bir sinyal yok." : "No gaps detected vs competitor."
        }</li>`;

  const advItems =
    comparison.advantages.length > 0
      ? comparison.advantages
          .map((a) => `<li><span class="badge-win">WIN</span> ${escapeHtml(a.signal)}</li>`)
          .join("\n")
      : `<li class="empty">${
          tr ? "Henüz ayrışan bir avantaj sinyali yok." : "No unique advantages detected yet."
        }</li>`;

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>geo-check Compare — ${escapeHtml(comparison.primary.url)} vs ${escapeHtml(comparison.competitor.url)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #F4F0E8; color: #161514; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif; padding: 52px 24px; line-height: 1.5; }
  main { max-width: 900px; margin: 0 auto; }
  .eyebrow { display: flex; justify-content: space-between; font-family: "SF Mono", Menlo, monospace; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #6B665E; padding-bottom: 12px; border-bottom: 2px solid #161514; margin-bottom: 24px; }
  .hero { display: grid; grid-template-columns: 1fr auto 1fr; gap: 20px; align-items: center; padding-bottom: 24px; border-bottom: 1px solid #D8D1C5; margin-bottom: 24px; }
  .card { background: #FAF8F3; border: 1px solid #D8D1C5; border-radius: 10px; padding: 18px 20px; }
  .card-lbl { font-family: "SF Mono", Menlo, monospace; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: #6B665E; margin-bottom: 6px; }
  .card-url { font-size: 14px; font-weight: 600; word-break: break-all; margin-bottom: 10px; }
  .card-score { font-family: Georgia, serif; font-size: 42px; font-weight: 700; line-height: 1; }
  .vs { text-align: center; font-family: "SF Mono", Menlo, monospace; }
  .vs-delta { font-size: 26px; font-weight: 700; color: ${deltaColor}; }
  .vs-lbl { font-size: 11px; color: #6B665E; text-transform: uppercase; letter-spacing: 0.08em; }
  table { width: 100%; border-collapse: collapse; background: #FAF8F3; border: 1px solid #D8D1C5; border-radius: 10px; overflow: hidden; margin-bottom: 26px; }
  th, td { padding: 12px 16px; border-bottom: 1px solid #E5DFD3; text-align: left; font-size: 14px; }
  th { font-family: "SF Mono", Menlo, monospace; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #6B665E; background: #EFECE4; }
  tr:last-child td { border-bottom: none; }
  .num { text-align: right; font-variant-numeric: tabular-nums; font-family: "SF Mono", Menlo, monospace; }
  .delta { padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: 700; }
  .d-pos { background: #ECFDF5; color: #065F46; border: 1px solid #A7F3D0; }
  .d-neg { background: #FEF2F2; color: #991B1B; border: 1px solid #FECACA; }
  .d-even { background: #F4F0E8; color: #57534E; border: 1px solid #D6D3D1; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
  h2 { font-family: "SF Mono", Menlo, monospace; font-size: 11.5px; letter-spacing: 0.1em; text-transform: uppercase; color: #6B665E; margin-bottom: 12px; }
  ul { list-style: none; }
  li { padding: 8px 0; border-bottom: 1px solid #EAE4D8; font-size: 14px; display: flex; align-items: baseline; gap: 8px; }
  li:last-child { border-bottom: none; }
  .badge-gap { font-family: "SF Mono", Menlo, monospace; font-size: 10px; font-weight: 700; color: #991B1B; background: #FEF2F2; border: 1px solid #FECACA; padding: 1px 6px; border-radius: 3px; flex-shrink: 0; }
  .badge-win { font-family: "SF Mono", Menlo, monospace; font-size: 10px; font-weight: 700; color: #065F46; background: #ECFDF5; border: 1px solid #A7F3D0; padding: 1px 6px; border-radius: 3px; flex-shrink: 0; }
  .empty { color: #78716C; font-style: italic; }
  footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #D8D1C5; font-family: "SF Mono", Menlo, monospace; font-size: 12px; color: #6B665E; display: flex; justify-content: space-between; }
  @media (max-width: 720px) { .hero, .cols { grid-template-columns: 1fr; } }
  @media print { body { background: #FFFFFF; padding: 16px; } }
</style>
</head>
<body>
  <main>
    <div class="eyebrow">
      <span>GEO-CHECK V${escapeHtml(VERSION)} · ${tr ? "RAKİP KARŞILAŞTIRMASI" : "COMPETITOR COMPARISON"}</span>
      <span>SEO & AI SEARCH</span>
    </div>

    <div class="hero">
      <div class="card">
        <div class="card-lbl">${tr ? "BİRİNCİL SİTE" : "PRIMARY SITE"}</div>
        <div class="card-url">${escapeHtml(comparison.primary.url)}</div>
        <div class="card-score">${comparison.primary.score}<span style="font-size:20px;color:#78716C">/100</span></div>
      </div>
      <div class="vs">
        <div class="vs-delta">${fmtDelta(comparison.delta)}</div>
        <div class="vs-lbl">${tr ? "FARK" : "DELTA"}</div>
      </div>
      <div class="card">
        <div class="card-lbl">${tr ? "RAKİP SİTE" : "COMPETITOR SITE"}</div>
        <div class="card-url">${escapeHtml(comparison.competitor.url)}</div>
        <div class="card-score">${comparison.competitor.score}<span style="font-size:20px;color:#78716C">/100</span></div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>${tr ? "Kategori" : "Category"}</th>
          <th class="num">${tr ? "Birincil" : "Primary"}</th>
          <th class="num">${tr ? "Rakip" : "Competitor"}</th>
          <th class="num">${tr ? "Fark" : "Delta"}</th>
        </tr>
      </thead>
      <tbody>${tableRows}</tbody>
    </table>

    <div class="cols">
      <div class="card">
        <h2>${tr ? "Rakibin Önde Olduğu Açıklar" : "Where Competitor Leads"}</h2>
        <ul>${gapItems}</ul>
      </div>
      <div class="card">
        <h2>${tr ? "Senin Avantajların" : "Your Advantages"}</h2>
        <ul>${advItems}</ul>
      </div>
    </div>

    <footer>
      <span>github.com/DevBruceWayne/geo-check</span>
      <span>@DevBruceWayne</span>
    </footer>
  </main>
</body>
</html>`;
}
