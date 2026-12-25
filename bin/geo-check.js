#!/usr/bin/env node
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { auditSite, formatMarkdownReport, generateFixes, generateLocalPack } from "../src/audit.js";

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const asMd = args.includes("--md");
const withFix = args.includes("--fix");
const withLocal = args.includes("--local");

function getFlagValue(flag) {
  const idx = args.indexOf(flag);
  return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : "";
}

const outDir = getFlagValue("--out-dir");
const lang = getFlagValue("--lang") === "tr" ? "tr" : "en";
const minScoreRaw = getFlagValue("--min-score");
const minScore = minScoreRaw ? Number(minScoreRaw) : null;

const skipIndices = new Set();
for (const flag of ["--out-dir", "--lang", "--min-score"]) {
  const idx = args.indexOf(flag);
  if (idx !== -1) skipIndices.add(idx + 1);
}
const targets = args.filter((a, idx) => !a.startsWith("-") && !skipIndices.has(idx));

if (targets.length === 0 || args.includes("--help") || args.includes("-h")) {
  console.log(`geo-check — Free SEO & GEO (AI Search) Audit CLI

Usage:
  npx github:DevBruceWayne/geo-check <url...> [options]

Options:
  --fix                Generate ready-to-paste robots.txt, sitemap.xml, llms.txt & JSON-LD
  --local              Generate LocalBusiness JSON-LD & Google/Bing/Yandex Maps checklist
  --out-dir <dir>      Write generated --fix / --local files to a directory
  --md                 Output Markdown report
  --json               Output JSON report
  --lang <en|tr>       Report language (default: en)
  --min-score <0-100>  Exit with code 1 if any URL scores below threshold (CI gate)

Examples:
  npx github:DevBruceWayne/geo-check https://devbrucewayne.github.io
  npx github:DevBruceWayne/geo-check https://siten.com https://siten.com/pricing --min-score 80
  npx github:DevBruceWayne/geo-check https://siten.com --fix --local --out-dir ./geo-fixes`);
  process.exit(targets.length > 0 ? 0 : 1);
}

const results = await Promise.all(targets.map((url) => auditSite(url, lang)));

if (withFix || withLocal) {
  const primary = results[0];
  const generated = {
    ...(withFix ? generateFixes(primary) : {}),
    ...(withLocal ? generateLocalPack(primary) : {}),
  };
  if (outDir) {
    mkdirSync(outDir, { recursive: true });
    for (const [name, content] of Object.entries(generated)) {
      writeFileSync(join(outDir, name), content, "utf8");
    }
    console.log(lang === "tr" ? `Hazir dosyalar yazildi: ${outDir}` : `Generated files written to: ${outDir}`);
  } else {
    console.log(lang === "tr" ? "\n=== Hazir SEO, GEO & Harita Dosyalari ===" : "\n=== Generated SEO, GEO & Maps Files ===");
    for (const [name, content] of Object.entries(generated)) {
      console.log(`\n--- ${name} ---\n${content}`);
    }
  }
  if (!asJson && !asMd && minScore === null) process.exit(0);
}

if (asJson) {
  console.log(JSON.stringify(results.length === 1 ? results[0] : results, null, 2));
} else if (asMd) {
  console.log(results.map((r) => formatMarkdownReport(r, lang)).join("\n\n---\n\n"));
} else {
  for (const r of results) {
    const tr = lang === "tr";
    console.log(`\n=== ${tr ? "SEO & GEO Denetim Raporu" : "SEO & GEO Audit Report"}: ${r.url} ===`);
    console.log(`${tr ? "Skor" : "Score"}: ${r.score}/100 | ${tr ? "Platform" : "Stack"}: ${r.platforms.join(", ")}`);
    console.log(
      `HTTP: ${r.pageStatus} | OAI-SearchBot: ${r.aiFetchStatus} | PerplexityBot: ${r.perplexityFetchStatus} | Sitemap: ${r.sitemapStatus} | llms.txt: ${r.llmsTxtStatus}`
    );
    console.log(
      `${tr ? "Ham HTML Kelime" : "Raw HTML Words"}: ${r.html.wordCount} | SSR: ${r.html.ssrReadable ? "YES" : "NO"} | JSON-LD: ${
        r.html.jsonLdTypes.length ? r.html.jsonLdTypes.join(", ") : "(none)"
      }`
    );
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
      console.log(tr ? "\nHarika! Temel SEO & GEO kontrollerinin tamami gecti." : "\nAll core SEO & GEO checks passed!");
    }
  }
}

if (minScore !== null && results.some((r) => r.score < minScore)) {
  process.exit(1);
}
