import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { crawlSite, formatCrawlMarkdown, renderHtmlCrawlReport } from "../../crawl.js";
import { formatSchemaMarkdown, validateSchemaEntities } from "../../schema.js";
import { auditPageVitals, formatVitalsMarkdown } from "../../vitals.js";
import { auditPageKeywords, formatKeywordsMarkdown } from "../../keywords.js";
import {
  analyzeTieredLinks,
  formatTieredLinksMarkdown,
  renderHtmlTieredLinksReport,
} from "../../links.js";

export async function crawl(options) {
  const { positionals, getFlagValue, lang, siteUrl, minScore, htmlOut, asJson } = options;
  const startUrl = positionals[0] || siteUrl || "";
  if (!startUrl) {
    console.error("Usage: geo-check crawl <url> [--max-pages <n>] [--concurrency <n>] [--html <file>] [--md] [--json] [--min-score <n>] [--lang en|tr]");
    return 1;
  }
  const maxPages = Number(getFlagValue("--max-pages") || 25);
  const concurrency = Number(getFlagValue("--concurrency") || 4);
  const report = await crawlSite(startUrl, { maxPages, concurrency, lang });
  if (htmlOut) {
    mkdirSync(dirname(htmlOut), { recursive: true });
    writeFileSync(htmlOut, renderHtmlCrawlReport(report, lang), "utf8");
    if (!asJson) console.log(`HTML Crawl Report written to: ${htmlOut}`);
  }
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatCrawlMarkdown(report, lang));
  }
  if (minScore !== null && report.healthScore < minScore) return 1;
  return 0;
}

export async function schema(options) {
  const { positionals, lang, siteUrl, minScore, asJson } = options;
  const target = positionals[0] || siteUrl || "";
  if (!target) {
    console.error("Usage: geo-check schema <url-or-file> [--json] [--md] [--lang en|tr]");
    return 1;
  }
  const report = await validateSchemaEntities(target, { lang });
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatSchemaMarkdown(report, lang));
  }
  if (minScore !== null && report.score < minScore) return 1;
  return 0;
}

export async function vitals(options) {
  const { positionals, lang, siteUrl, minScore, asJson } = options;
  const target = positionals[0] || siteUrl || "";
  if (!target) {
    console.error("Usage: geo-check vitals <url-or-file> [--json] [--md] [--min-score <n>] [--lang en|tr]");
    return 1;
  }
  const report = await auditPageVitals(target, { lang });
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatVitalsMarkdown(report, lang));
  }
  if (minScore !== null && report.score < minScore) return 1;
  return 0;
}

export async function keywords(options) {
  const { positionals, lang, siteUrl, minScore, asJson } = options;
  const target = positionals[0] || siteUrl || "";
  if (!target) {
    console.error("Usage: geo-check keywords <url-or-file> [--json] [--md] [--min-score <n>] [--lang en|tr]");
    return 1;
  }
  const report = await auditPageKeywords(target, { lang });
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatKeywordsMarkdown(report, lang));
  }
  if (minScore !== null && report.score < minScore) return 1;
  return 0;
}

export async function links(options) {
  const { positionals, getFlagValue, lang, siteUrl, minScore, htmlOut, asJson } = options;
  const target = positionals[0] || siteUrl || ".";
  const moneyPaths = getFlagValue("--money") || "";
  const gscCsv = getFlagValue("--gsc") || "";
  const maxPages = Number(getFlagValue("--max-pages") || 25);
  const minSimRaw = getFlagValue("--min-similarity");
  const report = await analyzeTieredLinks(target, {
    moneyPaths,
    gscCsv,
    maxPages,
    minSimilarity: minSimRaw ? Number(minSimRaw) : undefined,
    lang,
  });
  if (htmlOut) {
    mkdirSync(dirname(htmlOut), { recursive: true });
    writeFileSync(htmlOut, renderHtmlTieredLinksReport(report, lang), "utf8");
    if (!asJson) {
      console.log(`HTML Tiered Links Report written to: ${htmlOut}`);
    }
  }
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatTieredLinksMarkdown(report, lang));
  }
  if (minScore !== null && report.score < minScore) return 1;
  return 0;
}
