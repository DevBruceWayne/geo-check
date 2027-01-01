import { crawlSite, formatCrawlMarkdown, renderHtmlCrawlReport } from "../../crawl.js";
import { formatSchemaMarkdown, validateSchemaEntities } from "../../schema.js";
import { auditPageVitals, formatVitalsMarkdown } from "../../vitals.js";
import { auditPageKeywords, formatKeywordsMarkdown } from "../../keywords.js";
import {
  analyzeTieredLinks,
  formatTieredLinksMarkdown,
  renderHtmlTieredLinksReport,
} from "../../links.js";
import { auditPageEeat, formatEeatMarkdown } from "../../eeat.js";
import { printScoredReport, writeHtmlReport } from "../output.js";
import { usageError } from "../help.js";

export async function crawl(options) {
  const { positionals, getFlagValue, lang, siteUrl, htmlOut } = options;
  const startUrl = positionals[0] || siteUrl || "";
  if (!startUrl) return usageError(options.subcommand);
  const maxPages = Number(getFlagValue("--max-pages") || 25);
  const concurrency = Number(getFlagValue("--concurrency") || 4);
  const report = await crawlSite(startUrl, { maxPages, concurrency, lang });
  if (htmlOut) writeHtmlReport(options, renderHtmlCrawlReport(report, lang), "Crawl");
  return printScoredReport(options, report, formatCrawlMarkdown, report.healthScore);
}

export async function schema(options) {
  const { positionals, lang, siteUrl } = options;
  const target = positionals[0] || siteUrl || "";
  if (!target) return usageError(options.subcommand);
  const report = await validateSchemaEntities(target, { lang });
  return printScoredReport(options, report, formatSchemaMarkdown);
}

export async function vitals(options) {
  const { positionals, lang, siteUrl } = options;
  const target = positionals[0] || siteUrl || "";
  if (!target) return usageError(options.subcommand);
  const report = await auditPageVitals(target, { lang });
  return printScoredReport(options, report, formatVitalsMarkdown);
}

export async function keywords(options) {
  const { positionals, lang, siteUrl } = options;
  const target = positionals[0] || siteUrl || "";
  if (!target) return usageError(options.subcommand);
  const report = await auditPageKeywords(target, { lang });
  return printScoredReport(options, report, formatKeywordsMarkdown);
}

export async function links(options) {
  const { positionals, getFlagValue, lang, siteUrl, htmlOut } = options;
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
  if (htmlOut) writeHtmlReport(options, renderHtmlTieredLinksReport(report, lang), "Tiered Links");
  return printScoredReport(options, report, formatTieredLinksMarkdown);
}

export async function eeat(options) {
  const { positionals, lang, siteUrl } = options;
  const target = positionals[0] || siteUrl || "";
  if (!target) return usageError(options.subcommand);
  const report = await auditPageEeat(target, { lang });
  return printScoredReport(options, report, formatEeatMarkdown);
}
