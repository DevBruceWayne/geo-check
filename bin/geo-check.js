#!/usr/bin/env node
import { auditSite } from "../src/audit.js";

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const target = args.find((a) => !a.startsWith("-"));

if (!target || args.includes("--help") || args.includes("-h")) {
  console.log(`geo-check — Free SEO & GEO (AI Search) Audit CLI

Usage:
  npx github:DevBruceWayne/geo-check <url> [--json]

Examples:
  npx github:DevBruceWayne/geo-check https://devbrucewayne.github.io
  npx github:DevBruceWayne/geo-check https://siten.com --json`);
  process.exit(target ? 0 : 1);
}

const result = await auditSite(target);

if (asJson) {
  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}

console.log(`\n=== SEO & GEO Denetim Raporu: ${result.url} ===`);
console.log(`Skor: ${result.score}/100`);
console.log(`Sayfa HTTP: ${result.pageStatus} | OAI-SearchBot HTTP: ${result.aiFetchStatus} | Sitemap: ${result.sitemapStatus}`);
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
