import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { diffWithLastSnapshot, saveAuditSnapshot } from "../config.js";
import { formatMarkdownReport, renderHtmlAuditReport } from "../report.js";

export function writeHtml(filePath, reportObj, { lang, asJson }) {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, renderHtmlAuditReport(reportObj, lang), "utf8");
  if (!asJson) {
    console.log(lang === "tr" ? `HTML Denetim Raporu yazildi: ${filePath}` : `HTML Audit Report written to: ${filePath}`);
  }
}

function printDiffBanner(record, { withDiff, withSaveHistory }) {
  if (!withDiff && !withSaveHistory) return;
  if (withDiff) {
    const diff = diffWithLastSnapshot(process.cwd(), record);
    if (diff.hasPrevious) {
      const sign = diff.delta > 0 ? "+" : "";
      console.log(`History diff: ${diff.previousScore} -> ${record.score} (${sign}${diff.delta})`);
    } else {
      console.log("History diff: no previous snapshot found for this target.");
    }
  }
  if (withSaveHistory) {
    saveAuditSnapshot(process.cwd(), record);
    console.log("Snapshot saved to .geo-check/history.json");
  }
}

export function printProjectResult(projList, options) {
  const { asJson, lang } = options;
  if (asJson) {
    console.log(JSON.stringify(projList.length === 1 ? projList[0] : projList, null, 2));
    return;
  }
  for (const item of projList) {
    const wm = item.webmaster || {};
    const wmList = ["bing", "yandex", "google", "indexNow"].filter((k) => wm[k]);
    const an = item.analytics || {};
    const anList = ["clarity", "ga4"].filter((k) => an[k]);
    const roleLabel = item.appRole && item.appRole !== "public-web" ? ` [${item.appRole}]` : "";
    const scoreText =
      typeof item.score === "number" ? `${item.score}/100` : `N/A (${item.appRole || "non-public"})`;
    console.log(`\n=== Project SEO & GEO Audit: ${item.name} (${item.stack})${roleLabel} ===`);
    console.log(
      `Score: ${scoreText} | robots: ${item.robotsFile ? "OK" : "MISSING"} | sitemap: ${
        item.sitemapFile ? "OK" : "MISSING"
      } | llms.txt: ${item.llmsFile ? "OK" : "MISSING"} | llms-full: ${
        item.llmsFullFile ? "OK" : "MISSING"
      } | agent-card: ${item.agentCardFile ? "OK" : "MISSING"} | webmaster: ${
        wmList.length ? wmList.join(",") : "none"
      } | analytics: ${anList.length ? anList.join(",") : "none"}`
    );
    if (item.categories) {
      const c = item.categories;
      console.log(
        `Categories: crawlers ${c.crawlers.score}/${c.crawlers.max} | readability ${c.readability.score}/${c.readability.max} | schema ${c.schema.score}/${c.schema.max} | technical ${c.technical.score}/${c.technical.max} | aiNative ${c.aiNative.score}/${c.aiNative.max} | citability ${c.citability.score}/${c.citability.max}`
      );
    }
    if (item.findings.length > 0) {
      for (const f of item.findings) {
        console.log(`  [${f.severity.toUpperCase()}] ${f.issue} (${f.file})\n     -> ${f.fix}`);
      }
    } else {
      console.log(lang === "tr" ? "Harika! Proje tum SEO & GEO kontrollerini gecti." : "All project SEO & GEO checks passed!");
    }
    printDiffBanner(item, options);
  }
}

export function printLiveResults(results, options) {
  const { asJson, asMd, lang } = options;
  if (asJson) {
    console.log(JSON.stringify(results.length === 1 ? results[0] : results, null, 2));
    return;
  }
  if (asMd) {
    console.log(results.map((r) => formatMarkdownReport(r, lang)).join("\n\n---\n\n"));
    return;
  }
  const tr = lang === "tr";
  for (const r of results) {
    console.log(`\n=== ${tr ? "SEO & GEO Denetim Raporu" : "SEO & GEO Audit Report"}: ${r.url} ===`);
    console.log(`${tr ? "Skor" : "Score"}: ${r.score}/100 | ${tr ? "Platform" : "Stack"}: ${r.platforms.join(", ")}`);
    console.log(
      `HTTP: ${r.pageStatus} | OAI-SearchBot: ${r.aiFetchStatus} | PerplexityBot: ${r.perplexityFetchStatus} | Claude-SearchBot: ${r.claudeFetchStatus} | Sitemap: ${r.sitemapStatus}${r.sitemap?.isSoft404Html ? "(SOFT404)" : ""} | llms.txt: ${r.llmsTxtStatus}${r.llmsValidation?.isSoft404Html ? "(SOFT404)" : ""} | llms-full: ${r.llmsFullTxtStatus} | agent-card: ${r.agentCardStatus}`
    );
    if (r.categories) {
      const c = r.categories;
      console.log(
        `Categories: crawlers ${c.crawlers.score}/${c.crawlers.max} | readability ${c.readability.score}/${c.readability.max} | schema ${c.schema.score}/${c.schema.max} | technical ${c.technical.score}/${c.technical.max} | aiNative ${c.aiNative.score}/${c.aiNative.max} | citability ${c.citability.score}/${c.citability.max}`
      );
    }
    console.log(
      `${tr ? "Ham HTML Kelime" : "Raw HTML Words"}: ${r.html.wordCount} | SSR: ${r.html.ssrReadable ? "YES" : "NO"} | JSON-LD: ${
        r.html.jsonLdTypes.length ? r.html.jsonLdTypes.join(", ") : "(none)"
      }`
    );
    if (r.xRobotsTag) {
      console.log(`X-Robots-Tag: ${r.xRobotsTag}`);
    }
    console.log(tr ? "\nBot Izinleri (robots.txt):" : "\nBot Access (robots.txt):");
    for (const [bot, status] of Object.entries(r.robots.bots)) {
      console.log(`  - ${bot}: ${status}`);
    }
    if (r.fixes.length > 0) {
      console.log(tr ? "\nOncelikli Duzeltmeler:" : "\nPriority Fixes:");
      for (const fix of r.fixes) {
        console.log(`  [!] ${fix}`);
      }
    } else {
      console.log(tr ? "\nHarika! Tum temel SEO & GEO kontrolleri gecti." : "\nAll core SEO & GEO checks passed!");
    }
    if ((r.warnings || []).length > 0) {
      console.log(tr ? "\nDanisma Uyarilari:" : "\nAdvisory Warnings:");
      for (const w of r.warnings) {
        console.log(`  [~] ${w}`);
      }
    }
    printDiffBanner(r, options);
  }
}
