/**
 * Swiss/editorial cream-paper HTML Developer Audit Report & Markdown report formatter.
 */

import { generateFixes } from "./generators.js";
import { VERSION } from "./version.js";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildCategories(report) {
  if (report.categories) return report.categories;
  const bots = report.robots?.bots || {};
  const blocked = ["OAI-SearchBot", "PerplexityBot", "Claude-SearchBot", "Googlebot"].filter(
    (b) => bots[b] === "blocked"
  );
  const liveOk =
    report.aiFetchStatus === 200 &&
    (report.perplexityFetchStatus === undefined || report.perplexityFetchStatus === 200) &&
    (report.claudeFetchStatus === undefined || report.claudeFetchStatus === 200);
  const crawlers = (blocked.length === 0 ? 10 : 0) + (liveOk ? 10 : 0);
  const readability = report.html?.ssrReadable && !report.html?.noindex ? 20 : 0;
  const schema =
    ((report.html?.jsonLdTypes || []).length > 0 && !report.html.jsonLdTypes.includes("INVALID_JSON") ? 10 : 0) +
    (report.html?.hasSameAs ? 5 : 0);
  const technical =
    (report.html?.title ? 4 : 0) +
    (report.html?.description ? 4 : 0) +
    (report.html?.canonical ? 4 : 0) +
    (report.sitemapStatus === 200 ? 4 : 0) +
    (report.html?.ogTitle || report.html?.ogImage ? 4 : 0);
  const aiNative =
    (report.llmsTxtStatus === 200 ? 7 : 0) +
    (report.llmsFullTxtStatus === 200 ? 4 : 0) +
    (report.agentCardStatus === 200 ? 4 : 0);
  const imgOk =
    !report.html?.imgCount || (report.html.imgsWithAlt || 0) / report.html.imgCount >= 0.8;
  const citability =
    ((report.html?.questionHeadings || 0) > 0 || (report.html?.listOrTableCount || 0) > 0 ? 5 : 0) +
    (imgOk ? 5 : 0);

  return {
    crawlers: { score: crawlers, max: 20 },
    readability: { score: readability, max: 20 },
    schema: { score: schema, max: 15 },
    technical: { score: technical, max: 20 },
    aiNative: { score: aiNative, max: 15 },
    citability: { score: citability, max: 10 },
  };
}

function buildStatusItems(report, tr) {
  if (report.mode === "project") {
    const wm = report.webmaster || {};
    return [
      ["robots.txt", Boolean(report.robotsFile)],
      ["sitemap.xml", Boolean(report.sitemapFile)],
      ["llms.txt", Boolean(report.llmsFile)],
      ["llms-full.txt", Boolean(report.llmsFullFile)],
      ["agent-card.json", Boolean(report.agentCardFile)],
      ["Bing", Boolean(wm.bing)],
      ["Yandex", Boolean(wm.yandex)],
      ["IndexNow", Boolean(wm.indexNow)],
    ];
  }
  return [
    ["robots.txt", Boolean(report.robots?.found)],
    ["sitemap.xml", report.sitemapStatus === 200],
    ["llms.txt", report.llmsTxtStatus === 200],
    ["llms-full.txt", report.llmsFullTxtStatus === 200],
    ["agent-card.json", report.agentCardStatus === 200],
    ["OAI-SearchBot", report.aiFetchStatus === 200],
    ["PerplexityBot", report.perplexityFetchStatus === 200],
    [tr ? "Claude Bot" : "Claude-SearchBot", report.claudeFetchStatus === 200],
  ];
}

/**
 * Format an audit report as shareable Markdown with 6-category breakdown.
 * @param {object} result
 * @param {"en" | "tr"} lang
 */
export function formatMarkdownReport(result, lang = "en") {
  const tr = lang === "tr";
  const cats = buildCategories(result);
  const botLines = Object.entries(result.robots?.bots || {})
    .map(([bot, status]) => `- **${bot}:** \`${status}\``)
    .join("\n");
  const fixLines =
    (result.fixes || []).length > 0
      ? result.fixes.map((f) => `- [ ] ${f}`).join("\n")
      : tr
        ? "- [x] Tum temel SEO & GEO kontrolleri gecti."
        : "- [x] All core SEO & GEO checks passed.";
  const warningSection =
    (result.warnings || []).length > 0
      ? [
          "",
          tr ? "## Danışma Uyarıları (Skoru Etkilemez)" : "## Advisory Warnings (Non-Blocking)",
          result.warnings.map((w) => `- [!] ${w}`).join("\n"),
        ]
      : [];

  return [
    tr ? "# SEO & GEO Denetim Raporu" : "# SEO & GEO Audit Report",
    "",
    `- **URL:** ${result.url}`,
    `- **${tr ? "Skor" : "Score"}:** **${result.score}/100**`,
    `- **${tr ? "Platform" : "Stack"}:** ${(result.platforms || []).join(", ")}`,
    `- **HTTP:** Page \`${result.pageStatus}\` | OAI-SearchBot \`${result.aiFetchStatus}\` | PerplexityBot \`${result.perplexityFetchStatus ?? "-"}\` | Claude-SearchBot \`${result.claudeFetchStatus ?? "-"}\` | Sitemap \`${result.sitemapStatus}\` | llms.txt \`${result.llmsTxtStatus ?? "-"}\` | llms-full.txt \`${result.llmsFullTxtStatus ?? "-"}\` | agent-card \`${result.agentCardStatus ?? "-"}\``,
    `- **${tr ? "Ham HTML Kelime" : "Raw HTML Words"}:** ${result.html.wordCount} | **SSR:** ${result.html.ssrReadable ? "YES" : "NO"} | **JSON-LD:** ${result.html.jsonLdTypes.length ? result.html.jsonLdTypes.join(", ") : "(none)"}`,
    "",
    tr ? "## Kategori Puanları" : "## Category Scores",
    `| ${tr ? "Kategori" : "Category"} | ${tr ? "Puan" : "Score"} |`,
    "| --- | ---: |",
    `| ${tr ? "AI Bot Erişimi" : "AI Crawler Access"} | ${cats.crawlers.score}/${cats.crawlers.max} |`,
    `| ${tr ? "No-JS Okunabilirlik" : "No-JS Readability"} | ${cats.readability.score}/${cats.readability.max} |`,
    `| ${tr ? "Yapısal Veri (Schema)" : "Structured Data"} | ${cats.schema.score}/${cats.schema.max} |`,
    `| ${tr ? "Teknik Temel" : "Technical Basics"} | ${cats.technical.score}/${cats.technical.max} |`,
    `| ${tr ? "AI-Native Keşif" : "AI-Native Discovery"} | ${cats.aiNative.score}/${cats.aiNative.max} |`,
    `| ${tr ? "Alıntılanabilirlik" : "Citability"} | ${cats.citability.score}/${cats.citability.max} |`,
    "",
    tr ? "## AI Bot İzinleri (robots.txt)" : "## AI Bot Access (robots.txt)",
    botLines,
    "",
    tr ? "## Öncelikli Düzeltmeler" : "## Priority Fixes",
    fixLines,
    ...warningSection,
  ].join("\n");
}

/**
 * Render a standalone, clean cream-paper editorial HTML Developer Audit Report.
 * @param {object} report
 * @param {"en" | "tr"} lang
 */
export function renderHtmlAuditReport(report, lang = "en") {
  const tr = lang === "tr";
  const isProject = report.mode === "project";
  const targetLabel = isProject ? report.projectDir : report.url;
  const score = report.score ?? 0;
  const grade = score >= 90 ? "A+" : score >= 80 ? "A" : score >= 65 ? "B" : score >= 50 ? "C" : "D";
  const scoreColor = score >= 80 ? "#0F766E" : score >= 60 ? "#B45309" : "#B91C1C";
  const cats = buildCategories(report);
  const statusItems = buildStatusItems(report, tr);

  const syntheticUrl = isProject ? "https://example.com/" : report.url;
  const snippets = generateFixes({ url: syntheticUrl, html: report.html || { title: report.name || "Site" } });

  const catCells = [
    [tr ? "AI Bot Erişimi" : "AI Crawler Access", cats.crawlers],
    [tr ? "No-JS Okunabilirlik" : "No-JS Readability", cats.readability],
    [tr ? "Yapısal Veri (Schema)" : "Structured Data", cats.schema],
    [tr ? "Teknik Temel" : "Technical Basics", cats.technical],
    [tr ? "AI-Native Keşif" : "AI-Native Discovery", cats.aiNative],
    [tr ? "Alıntılanabilirlik" : "Citability", cats.citability],
  ]
    .map(
      ([label, c]) => `
      <div class="cat-cell">
        <div class="cat-lbl">${escapeHtml(label)}</div>
        <div class="cat-val">${c.score}<span class="cat-max">/${c.max}</span></div>
      </div>`
    )
    .join("\n");

  const statusChips = statusItems
    .map(
      ([label, ok]) =>
        `<span class="chip ${ok ? "chip-ok" : "chip-miss"}">${ok ? "✓" : "×"} ${escapeHtml(label)}</span>`
    )
    .join("\n");

  const rows = isProject
    ? (report.findings || []).map((f, idx) => {
        const snippet = f.snippetKey && snippets[f.snippetKey] ? snippets[f.snippetKey] : "";
        const snippetHtml = snippet
          ? `<div class="snip-wrap"><div class="snip-bar"><span>${escapeHtml(f.snippetKey)}</span><button onclick="copySnip(${idx})">${tr ? "Kopyala" : "Copy"}</button></div><pre id="snip-${idx}">${escapeHtml(snippet)}</pre></div>`
          : "";
        return `
      <div class="finding">
        <div class="f-meta">
          <span class="sev sev-${escapeHtml(f.severity)}">${escapeHtml(f.severity.toUpperCase())}</span>
          <code class="path">${escapeHtml(f.file)}</code>
        </div>
        <div class="f-issue">${escapeHtml(f.issue)}</div>
        <div class="f-fix">${escapeHtml(f.fix)}</div>
        ${snippetHtml}
      </div>`;
      })
    : (report.citedFixes || (report.fixes || []).map((fix) => ({ fix }))).map((item) => {
        const fixText = typeof item === "string" ? item : item.fix;
        const citeHtml =
          item && item.sourceUrl
            ? ` <a class="cite-link" href="${escapeHtml(item.sourceUrl)}" target="_blank" rel="noopener">${escapeHtml(item.sourceName)} &nearr;</a>`
            : "";
        return `
      <div class="finding">
        <div class="f-meta"><span class="sev sev-medium">ACTION</span>${citeHtml}</div>
        <div class="f-issue">${escapeHtml(fixText)}</div>
      </div>`;
      });

  const emptyState = `<div class="ok-box">${
    tr ? "Tüm temel SEO & GEO kontrolleri geçti." : "All core SEO & GEO checks passed."
  }</div>`;
  const warningHtml =
    !isProject && (report.warnings || []).length > 0
      ? `<h2>${tr ? "Danışma Uyarıları" : "Advisory Warnings"}</h2>` +
        report.warnings
          .map(
            (w) =>
              `<div class="finding"><div class="f-meta"><span class="sev sev-low">ADVISORY</span></div><div class="f-fix">${escapeHtml(w)}</div></div>`
          )
          .join("\n")
      : "";

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>geo-check Audit Report — ${escapeHtml(targetLabel)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #F4F0E8;
    color: #161514;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif;
    padding: 52px 24px;
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
  }
  main { max-width: 900px; margin: 0 auto; }
  .eyebrow {
    display: flex;
    justify-content: space-between;
    font-family: "SF Mono", Menlo, monospace;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #6B665E;
    padding-bottom: 12px;
    border-bottom: 2px solid #161514;
    margin-bottom: 22px;
  }
  .top {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 24px;
    padding-bottom: 22px;
    border-bottom: 1px solid #D8D1C5;
    margin-bottom: 22px;
    flex-wrap: wrap;
  }
  h1 {
    font-family: Georgia, "Times New Roman", serif;
    font-size: 36px;
    font-weight: 400;
    letter-spacing: -0.02em;
    line-height: 1.15;
    word-break: break-all;
  }
  .sub-meta {
    margin-top: 8px;
    font-family: "SF Mono", Menlo, monospace;
    font-size: 13px;
    color: #57534E;
  }
  .score-box { text-align: right; flex-shrink: 0; }
  .score-val {
    font-family: Georgia, "Times New Roman", serif;
    font-size: 48px;
    font-weight: 700;
    line-height: 1;
    color: ${scoreColor};
  }
  .score-lbl {
    font-family: "SF Mono", Menlo, monospace;
    font-size: 12px;
    color: #6B665E;
    margin-top: 4px;
  }
  .cat-grid {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    border: 1px solid #D8D1C5;
    background: #FAF8F3;
    border-radius: 10px;
    margin-bottom: 18px;
    overflow: hidden;
  }
  .cat-cell {
    padding: 14px 14px;
    border-right: 1px solid #E5DFD3;
  }
  .cat-cell:last-child { border-right: none; }
  .cat-lbl { font-size: 11.5px; color: #6B665E; margin-bottom: 6px; line-height: 1.3; }
  .cat-val { font-size: 21px; font-weight: 700; color: #161514; font-variant-numeric: tabular-nums; }
  .cat-max { font-size: 13px; font-weight: 400; color: #78716C; }
  .status-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 26px;
  }
  .chip {
    font-family: "SF Mono", Menlo, monospace;
    font-size: 11.5px;
    padding: 4px 10px;
    border-radius: 4px;
    border: 1px solid #D8D1C5;
    background: #FAF8F3;
  }
  .chip-ok { border-color: #A7F3D0; background: #ECFDF5; color: #065F46; }
  .chip-miss { border-color: #E5DFD3; background: #EFECE4; color: #78716C; }
  h2 {
    font-family: "SF Mono", Menlo, monospace;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #6B665E;
    margin-bottom: 14px;
  }
  .finding {
    background: #FAF8F3;
    border: 1px solid #DDD6C9;
    border-radius: 10px;
    padding: 18px 20px;
    margin-bottom: 14px;
  }
  .f-meta { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; flex-wrap: wrap; }
  .sev {
    font-family: "SF Mono", Menlo, monospace;
    font-size: 11px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 4px;
    border: 1px solid #D6D3D1;
    background: #F4F0E8;
    color: #292524;
  }
  .sev-high { border-color: #FECACA; background: #FEF2F2; color: #991B1B; }
  .sev-medium { border-color: #FDE68A; background: #FFFBEB; color: #92400E; }
  .sev-low { border-color: #BFDBFE; background: #EFF6FF; color: #1E40AF; }
  .path { font-family: "SF Mono", Menlo, monospace; font-size: 12px; color: #57534E; }
  .cite-link { font-family: "SF Mono", Menlo, monospace; font-size: 11px; color: #0F766E; text-decoration: none; border: 1px solid #A7F3D0; background: #ECFDF5; padding: 2px 8px; border-radius: 4px; }
  .cite-link:hover { text-decoration: underline; }
  .f-issue { font-size: 16px; font-weight: 700; color: #161514; }
  .f-fix { font-size: 14px; color: #44403C; margin-top: 4px; }
  .snip-wrap {
    margin-top: 12px;
    background: #18181B;
    border-radius: 8px;
    overflow: hidden;
  }
  .snip-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 12px;
    background: #27272A;
    font-family: "SF Mono", Menlo, monospace;
    font-size: 12px;
    color: #D4D4D8;
  }
  .snip-bar button {
    background: #3F3F46;
    color: #FAFAFA;
    border: none;
    border-radius: 4px;
    padding: 3px 10px;
    font-size: 11px;
    cursor: pointer;
  }
  .snip-wrap pre {
    padding: 12px 14px;
    font-family: "SF Mono", Menlo, monospace;
    font-size: 12.5px;
    color: #E4E4E7;
    overflow-x: auto;
    line-height: 1.5;
  }
  .ok-box {
    background: #ECFDF5;
    border: 1px solid #A7F3D0;
    color: #065F46;
    padding: 16px 20px;
    border-radius: 10px;
    font-weight: 600;
  }
  footer {
    margin-top: 32px;
    padding-top: 16px;
    border-top: 1px solid #D8D1C5;
    font-family: "SF Mono", Menlo, monospace;
    font-size: 12px;
    color: #6B665E;
    display: flex;
    justify-content: space-between;
  }
  @media (max-width: 780px) {
    .cat-grid { grid-template-columns: repeat(3, 1fr); }
    .cat-cell:nth-child(3) { border-right: none; }
    .cat-cell:nth-child(-n+3) { border-bottom: 1px solid #E5DFD3; }
  }
  @media print {
    body { background: #FFFFFF; padding: 16px; }
    .snip-bar button { display: none; }
  }
</style>
</head>
<body>
  <main>
    <div class="eyebrow">
      <span>GEO-CHECK V${escapeHtml(VERSION)} · ${isProject ? (tr ? "PROJE DENETİM RAPORU" : "PROJECT AUDIT REPORT") : (tr ? "CANLI URL DENETİMİ" : "LIVE URL AUDIT")}</span>
      <span>${escapeHtml(isProject ? report.stack : (report.platforms || []).join(", "))}</span>
    </div>

    <div class="top">
      <div>
        <h1>${escapeHtml(isProject ? report.name : targetLabel)}</h1>
        <div class="sub-meta">${escapeHtml(targetLabel)}</div>
      </div>
      <div class="score-box">
        <div class="score-val">${score}/100</div>
        <div class="score-lbl">${tr ? "NOT" : "GRADE"} ${grade}</div>
      </div>
    </div>

    <div class="cat-grid">${catCells}</div>
    <div class="status-strip">${statusChips}</div>

    <h2>${tr ? "Tespitler & Hazır Çözümler" : "Findings & Ready Fixes"}</h2>
    ${rows.length > 0 ? rows.join("\n") : emptyState}
    ${warningHtml}

    <footer>
      <span>github.com/DevBruceWayne/geo-check</span>
      <span>@DevBruceWayne</span>
    </footer>
  </main>
  <script>
    function copySnip(id) {
      const el = document.getElementById('snip-' + id);
      if (el && navigator.clipboard) navigator.clipboard.writeText(el.textContent);
    }
  </script>
</body>
</html>`;
}
