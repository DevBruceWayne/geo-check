import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { auditSite } from "../../audit.js";
import { formatBatchMarkdown, renderHtmlBatchReport, runBatchAudit } from "../../batch.js";
import { compareAudits, formatCompareMarkdown, renderHtmlCompareReport } from "../../compare.js";

export async function compare(options) {
  const { positionals, config, lang, siteUrl, htmlOut, asJson, asMd } = options;
  const primaryUrl = positionals[0] || siteUrl;
  const competitorUrl = positionals[1] || (Array.isArray(config?.competitors) ? config.competitors[0] : "");
  if (!primaryUrl || !competitorUrl) {
    console.error("Usage: geo-check compare <primaryUrl> <competitorUrl> [--html <file>] [--md] [--json] [--lang en|tr]");
    return 1;
  }
  const [primary, competitor] = await Promise.all([
    auditSite(primaryUrl, lang),
    auditSite(competitorUrl, lang),
  ]);
  const comparison = compareAudits(primary, competitor, lang);

  if (htmlOut) {
    mkdirSync(dirname(htmlOut), { recursive: true });
    writeFileSync(htmlOut, renderHtmlCompareReport(comparison, lang), "utf8");
    if (!asJson) {
      console.log(
        lang === "tr"
          ? `HTML Karşılaştırma Raporu yazildi: ${htmlOut}`
          : `HTML Comparison Report written to: ${htmlOut}`
      );
    }
  }

  if (asJson) {
    console.log(JSON.stringify(comparison, null, 2));
  } else if (asMd) {
    console.log(formatCompareMarkdown(comparison, lang));
  } else {
    const tr = lang === "tr";
    const sign = comparison.delta > 0 ? "+" : "";
    console.log(`\n=== ${tr ? "SEO & GEO Rakip Karşılaştırması" : "SEO & GEO Competitor Comparison"} ===`);
    console.log(`Primary:    ${comparison.primary.url} -> ${comparison.primary.score}/100`);
    console.log(`Competitor: ${comparison.competitor.url} -> ${comparison.competitor.score}/100`);
    console.log(`Delta:      ${sign}${comparison.delta} (${comparison.winner})`);
    console.log("\nCategories:");
    for (const c of comparison.categories) {
      const cs = c.delta > 0 ? "+" : "";
      console.log(`  - ${c.label}: ${c.primary}/${c.max} vs ${c.competitor}/${c.max} (${cs}${c.delta})`);
    }
    if (comparison.gaps.length > 0) {
      console.log(tr ? "\nRakibin Önde Olduğu Açıklar:" : "\nWhere Competitor Leads:");
      for (const g of comparison.gaps) console.log(`  [GAP] ${g.signal}`);
    }
    if (comparison.advantages.length > 0) {
      console.log(tr ? "\nSenin Avantajların:" : "\nYour Advantages:");
      for (const a of comparison.advantages) console.log(`  [WIN] ${a.signal}`);
    }
  }
  return 0;
}

export async function batch(options) {
  const { positionals, config, getFlagValue, lang, minScore, htmlOut, asJson, asMd } = options;
  const filePath = getFlagValue("--file");
  let urls = [...positionals];
  if (filePath) {
    if (!existsSync(filePath)) {
      console.error(`URLs file not found: ${filePath}`);
      return 1;
    }
    const lines = readFileSync(filePath, "utf8")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("#"));
    urls = [...urls, ...lines];
  }
  if (urls.length === 0 && Array.isArray(config?.urls)) {
    urls = [...config.urls];
  }
  if (urls.length === 0) {
    console.error("Usage: geo-check batch <url...> [--file <urls.txt>] [--concurrency <n>] [--html <file>] [--md] [--json] [--min-score <n>] [--lang en|tr]");
    return 1;
  }
  const concurrency = Number(getFlagValue("--concurrency") || 4);
  const batch = await runBatchAudit(urls, { lang, concurrency });

  if (htmlOut) {
    mkdirSync(dirname(htmlOut), { recursive: true });
    writeFileSync(htmlOut, renderHtmlBatchReport(batch, lang), "utf8");
    if (!asJson) {
      console.log(
        lang === "tr"
          ? `HTML Liderlik Raporu yazildi: ${htmlOut}`
          : `HTML Leaderboard Report written to: ${htmlOut}`
      );
    }
  }

  if (asJson) {
    console.log(JSON.stringify(batch, null, 2));
  } else if (asMd) {
    console.log(formatBatchMarkdown(batch, lang));
  } else {
    const tr = lang === "tr";
    console.log(`\n=== ${tr ? "SEO & GEO Çoklu Site Liderlik Tablosu" : "SEO & GEO Multi-Site Leaderboard"} ===`);
    console.log(
      `${tr ? "Site Sayısı" : "Sites"}: ${batch.count} | ${tr ? "Ortalama" : "Average"}: ${batch.averageScore}/100`
    );
    for (const r of batch.results) {
      console.log(`  #${r.rank}  ${r.score}/100  ${r.url}  (${r.topGap})`);
    }
  }
  if (minScore !== null && batch.results.some((r) => r.score < minScore)) return 1;
  return 0;
}
