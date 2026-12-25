#!/usr/bin/env node
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { auditSite, formatMarkdownReport, generateFixes, generateLocalPack } from "../src/audit.js";

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const asMd = args.includes("--md");
const withFix = args.includes("--fix");
const withLocal = args.includes("--local");
const outDirIdx = args.indexOf("--out-dir");
const outDir = outDirIdx !== -1 ? args[outDirIdx + 1] : "";

const target = args.find((a, idx) => !a.startsWith("-") && (outDirIdx === -1 || idx !== outDirIdx + 1));

if (!target || args.includes("--help") || args.includes("-h")) {
  console.log(`geo-check — Free SEO & GEO (AI Search) Audit CLI

Usage:
  npx github:DevBruceWayne/geo-check <url> [--json] [--md] [--fix] [--local] [--out-dir <dir>]

Examples:
  npx github:DevBruceWayne/geo-check https://devbrucewayne.github.io
  npx github:DevBruceWayne/geo-check https://siten.com --fix --out-dir ./geo-fixes
  npx github:DevBruceWayne/geo-check https://siten.com --local --out-dir ./geo-local
  npx github:DevBruceWayne/geo-check https://siten.com --md`);
  process.exit(target ? 0 : 1);
}

const result = await auditSite(target);

if (withFix || withLocal) {
  const generated = {
    ...(withFix ? generateFixes(result) : {}),
    ...(withLocal ? generateLocalPack(result) : {}),
  };
  if (outDir) {
    mkdirSync(outDir, { recursive: true });
    for (const [name, content] of Object.entries(generated)) {
      writeFileSync(join(outDir, name), content, "utf8");
    }
    console.log(`Hazir dosyalar yazildi: ${outDir}`);
  } else {
    console.log("\n=== Hazir SEO, GEO & Harita Dosyalari ===");
    for (const [name, content] of Object.entries(generated)) {
      console.log(`\n--- ${name} ---\n${content}`);
    }
  }
  if (!asJson && !asMd) process.exit(0);
}

if (asJson) {
  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}

if (asMd) {
  console.log(formatMarkdownReport(result));
  process.exit(0);
}

console.log(`\n=== SEO & GEO Denetim Raporu: ${result.url} ===`);
console.log(`Skor: ${result.score}/100`);
console.log(
  `Sayfa HTTP: ${result.pageStatus} | OAI-SearchBot: ${result.aiFetchStatus} | PerplexityBot: ${result.perplexityFetchStatus} | Sitemap: ${result.sitemapStatus} | llms.txt: ${result.llmsTxtStatus}`
);
console.log(`Ham HTML Kelime: ${result.html.wordCount} | SSR Okunabilir: ${result.html.ssrReadable ? "EVET" : "HAYIR"}`);
console.log(`Title: ${result.html.title || "(yok)"}`);
console.log(`JSON-LD Schema: ${result.html.jsonLdTypes.length ? result.html.jsonLdTypes.join(", ") : "(yok)"}`);
console.log("\nBot Izinleri (robots.txt):");
for (const [bot, status] of Object.entries(result.robots.bots)) {
  console.log(`  - ${bot}: ${status}`);
}
if (result.fixes.length > 0) {
  console.log("\nOncelikli Duzeltmeler:");
  for (const fix of result.fixes) {
    console.log(`  [!] ${fix}`);
  }
} else {
  console.log("\nHarika! Temel SEO & GEO kontrollerinin tamami gecti.");
}
