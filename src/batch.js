/**
 * Multi-site batch audit & leaderboard engine — zero external dependencies.
 */

import { auditSite } from "./audit.js";
import { VERSION } from "./version.js";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Audit multiple URLs with bounded concurrency and return a ranked leaderboard.
 * @param {string[]} urls
 * @param {{ lang?: "en" | "tr", concurrency?: number, auditImpl?: typeof auditSite }} [opts]
 */
export async function runBatchAudit(urls, opts = {}) {
  const lang = opts.lang === "tr" ? "tr" : "en";
  const auditImpl = opts.auditImpl || auditSite;
  const maxConc = Math.max(1, Math.min(8, Number(opts.concurrency) || 4));

  const cleaned = [
    ...new Set(
      (Array.isArray(urls) ? urls : [])
        .map((u) => String(u || "").trim())
        .filter((u) => u && !u.startsWith("#"))
        .map((u) => (/^https?:\/\//i.test(u) ? u : `https://${u}`))
    ),
  ];

  const results = new Array(cleaned.length);
  let cursor = 0;

  async function worker() {
    while (cursor < cleaned.length) {
      const idx = cursor;
      cursor += 1;
      const url = cleaned[idx];
      try {
        results[idx] = await auditImpl(url, lang);
      } catch (err) {
        results[idx] = {
          url,
          score: 0,
          platforms: ["Error"],
          categories: {
            crawlers: { score: 0, max: 20 },
            readability: { score: 0, max: 20 },
            schema: { score: 0, max: 15 },
            technical: { score: 0, max: 20 },
            aiNative: { score: 0, max: 15 },
            citability: { score: 0, max: 10 },
          },
          fixes: [String(err?.message || err)],
        };
      }
    }
  }

  const workers = Array.from({ length: Math.min(maxConc, cleaned.length || 1) }, () => worker());
  await Promise.all(workers);

  const ranked = results
    .slice()
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || String(a.url).localeCompare(String(b.url)))
    .map((item, idx) => ({
      ...item,
      rank: idx + 1,
      topGap:
        Array.isArray(item.fixes) && item.fixes.length > 0
          ? item.fixes[0]
          : lang === "tr"
            ? "Tüm kontroller geçti"
            : "All core checks passed",
    }));

  const count = ranked.length;
  const totalScore = ranked.reduce((sum, r) => sum + (r.score ?? 0), 0);
  const averageScore = count > 0 ? Math.round(totalScore / count) : 0;

  return {
    count,
    averageScore,
    highest: count > 0 ? { url: ranked[0].url, score: ranked[0].score } : null,
    lowest: count > 0 ? { url: ranked[count - 1].url, score: ranked[count - 1].score } : null,
    results: ranked,
  };
}

/**
 * Format a multi-site batch leaderboard as Markdown.
 * @param {object} batchResult
 * @param {"en" | "tr"} [lang]
 */
export function formatBatchMarkdown(batchResult, lang = "en") {
  const tr = lang === "tr";
  const rows = (batchResult.results || []).map((r) => {
    const c = r.categories || {};
    const crawlers = `${c.crawlers?.score ?? 0}/${c.crawlers?.max ?? 20}`;
    const schema = `${c.schema?.score ?? 0}/${c.schema?.max ?? 15}`;
    const aiNative = `${c.aiNative?.score ?? 0}/${c.aiNative?.max ?? 15}`;
    return `| ${r.rank} | ${r.url} | **${r.score}/100** | ${crawlers} | ${schema} | ${aiNative} | ${String(r.topGap || "").replace(/\|/g, "/")} |`;
  });

  return [
    tr ? "# SEO & GEO Çoklu Site Liderlik Tablosu" : "# SEO & GEO Multi-Site Leaderboard",
    "",
    `- **${tr ? "Site Sayısı" : "Sites"}:** ${batchResult.count} | **${tr ? "Ortalama" : "Average"}:** **${batchResult.averageScore}/100**${
      batchResult.highest ? ` | **${tr ? "En Yüksek" : "Highest"}:** ${batchResult.highest.url} (${batchResult.highest.score})` : ""
    }${batchResult.lowest ? ` | **${tr ? "En Düşük" : "Lowest"}:** ${batchResult.lowest.url} (${batchResult.lowest.score})` : ""}`,
    "",
    tr
      ? "| # | URL | Skor | Botlar | Schema | AI-Native | İlk Eksik |"
      : "| # | URL | Score | Crawlers | Schema | AI-Native | Top Gap |",
    "| ---: | --- | ---: | ---: | ---: | ---: | --- |",
    ...rows,
  ].join("\n");
}

function scoreTone(score) {
  if (score >= 85) return { bg: "#ECFDF5", fg: "#065F46", bd: "#A7F3D0" };
  if (score >= 65) return { bg: "#FFFBEB", fg: "#92400E", bd: "#FDE68A" };
  return { bg: "#FEF2F2", fg: "#991B1B", bd: "#FECACA" };
}

/**
 * Render a cream-paper editorial HTML leaderboard for batch audits.
 * @param {object} batchResult
 * @param {"en" | "tr"} [lang]
 */
export function renderHtmlBatchReport(batchResult, lang = "en") {
  const tr = lang === "tr";
  const rows = (batchResult.results || [])
    .map((r) => {
      const c = r.categories || {};
      const t = scoreTone(r.score ?? 0);
      return `<tr>
        <td class="num rank">${r.rank}</td>
        <td class="url">${escapeHtml(r.url)}</td>
        <td class="num"><span class="pill" style="background:${t.bg};color:${t.fg};border-color:${t.bd};">${r.score}/100</span></td>
        <td class="num">${c.crawlers?.score ?? 0}/${c.crawlers?.max ?? 20}</td>
        <td class="num">${c.schema?.score ?? 0}/${c.schema?.max ?? 15}</td>
        <td class="num">${c.aiNative?.score ?? 0}/${c.aiNative?.max ?? 15}</td>
        <td class="gap">${escapeHtml(r.topGap || "")}</td>
      </tr>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>geo-check Leaderboard</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #F4F0E8; color: #161514; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif; padding: 52px 24px; line-height: 1.5; }
  main { max-width: 1020px; margin: 0 auto; }
  .eyebrow { display: flex; justify-content: space-between; font-family: "SF Mono", Menlo, monospace; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #6B665E; padding-bottom: 12px; border-bottom: 2px solid #161514; margin-bottom: 24px; }
  h1 { font-family: Georgia, "Times New Roman", serif; font-size: 40px; font-weight: 400; letter-spacing: -0.02em; margin-bottom: 22px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 24px; }
  .kpi { background: #FAF8F3; border: 1px solid #D8D1C5; border-radius: 10px; padding: 14px 16px; }
  .kpi-lbl { font-family: "SF Mono", Menlo, monospace; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #6B665E; margin-bottom: 6px; }
  .kpi-val { font-family: Georgia, serif; font-size: 28px; font-weight: 700; color: #161514; line-height: 1.1; }
  .kpi-sub { font-family: "SF Mono", Menlo, monospace; font-size: 11px; color: #78716C; margin-top: 4px; word-break: break-all; }
  table { width: 100%; border-collapse: collapse; background: #FAF8F3; border: 1px solid #D8D1C5; border-radius: 10px; overflow: hidden; }
  th, td { padding: 12px 14px; border-bottom: 1px solid #E5DFD3; text-align: left; font-size: 13.5px; vertical-align: top; }
  th { font-family: "SF Mono", Menlo, monospace; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #6B665E; background: #EFECE4; }
  tr:last-child td { border-bottom: none; }
  .num { text-align: right; font-variant-numeric: tabular-nums; font-family: "SF Mono", Menlo, monospace; white-space: nowrap; }
  .rank { font-weight: 700; color: #57534E; }
  .url { font-weight: 600; word-break: break-all; }
  .gap { color: #44403C; font-size: 13px; }
  .pill { display: inline-block; padding: 2px 8px; border-radius: 4px; border: 1px solid; font-weight: 700; font-size: 12px; }
  footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #D8D1C5; font-family: "SF Mono", Menlo, monospace; font-size: 12px; color: #6B665E; display: flex; justify-content: space-between; }
  @media (max-width: 780px) { .kpis { grid-template-columns: repeat(2, 1fr); } }
  @media print { body { background: #FFFFFF; padding: 16px; } }
</style>
</head>
<body>
  <main>
    <div class="eyebrow">
      <span>GEO-CHECK V${escapeHtml(VERSION)} · ${tr ? "ÇOKLU SİTE LİDERLİK TABLOSU" : "MULTI-SITE LEADERBOARD"}</span>
      <span>${batchResult.count} ${tr ? "SİTE" : "SITES"}</span>
    </div>
    <h1>${tr ? "SEO &amp; AI Görünürlük Karşılaştırması" : "SEO &amp; AI Visibility Leaderboard"}</h1>
    <div class="kpis">
      <div class="kpi">
        <div class="kpi-lbl">${tr ? "SİTE SAYISI" : "SITES AUDITED"}</div>
        <div class="kpi-val">${batchResult.count}</div>
      </div>
      <div class="kpi">
        <div class="kpi-lbl">${tr ? "ORTALAMA SKOR" : "AVERAGE SCORE"}</div>
        <div class="kpi-val">${batchResult.averageScore}/100</div>
      </div>
      <div class="kpi">
        <div class="kpi-lbl">${tr ? "EN YÜKSEK" : "HIGHEST"}</div>
        <div class="kpi-val">${batchResult.highest ? `${batchResult.highest.score}` : "-"}</div>
        <div class="kpi-sub">${escapeHtml(batchResult.highest?.url || "")}</div>
      </div>
      <div class="kpi">
        <div class="kpi-lbl">${tr ? "EN DÜŞÜK" : "LOWEST"}</div>
        <div class="kpi-val">${batchResult.lowest ? `${batchResult.lowest.score}` : "-"}</div>
        <div class="kpi-sub">${escapeHtml(batchResult.lowest?.url || "")}</div>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th class="num">#</th>
          <th>URL</th>
          <th class="num">${tr ? "Skor" : "Score"}</th>
          <th class="num">${tr ? "Botlar" : "Crawlers"}</th>
          <th class="num">Schema</th>
          <th class="num">AI-Native</th>
          <th>${tr ? "İlk Eksik" : "Top Gap"}</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <footer>
      <span>github.com/DevBruceWayne/geo-check</span>
      <span>@DevBruceWayne</span>
    </footer>
  </main>
</body>
</html>`;
}
