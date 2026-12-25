#!/usr/bin/env node
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve as resolvePathFallback } from "node:path";
import { auditSite, formatMarkdownReport, generateFixes, generateLocalPack } from "../src/audit.js";
import {
  addAuditScriptToPackageJson,
  applyProjectFixes,
  auditLocalProject,
  discoverMonorepoWebApps,
  generateVisibilityPlaybook,
  renderHtmlAuditReport,
} from "../src/project.js";

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const asMd = args.includes("--md");
const withFix = args.includes("--fix");
const withLocal = args.includes("--local");
const withApply = args.includes("--apply");
const withInitScript = args.includes("--init-script");
const withPlaybook = args.includes("--playbook");

function getFlagValue(flag) {
  const idx = args.indexOf(flag);
  return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : "";
}

const outDir = getFlagValue("--out-dir");
const projectDir = getFlagValue("--project");
const htmlOut = getFlagValue("--html");
const siteUrl = getFlagValue("--site-url");
const crawlRaw = getFlagValue("--crawl");
const crawlLimit = crawlRaw ? Math.max(0, Number(crawlRaw)) : 0;
const lang = getFlagValue("--lang") === "tr" ? "tr" : "en";
const minScoreRaw = getFlagValue("--min-score");
const minScore = minScoreRaw ? Number(minScoreRaw) : null;

const skipIndices = new Set();
for (const flag of ["--out-dir", "--lang", "--min-score", "--project", "--html", "--site-url", "--crawl"]) {
  const idx = args.indexOf(flag);
  if (idx !== -1) skipIndices.add(idx + 1);
}
const targets = args.filter((a, idx) => !a.startsWith("-") && !skipIndices.has(idx));

if ((targets.length === 0 && !projectDir) || args.includes("--help") || args.includes("-h")) {
  console.log(`geo-check — Free SEO & GEO (AI Search) Audit CLI

Usage:
  npx github:DevBruceWayne/geo-check <url...> [options]
  npx github:DevBruceWayne/geo-check --project <dir> [options]

Options:
  --project <dir>      Audit a local codebase (Next.js, Vite SPA, Astro, Static) before deploy
  --apply              Safely write missing robots.txt, sitemap.xml & llms.txt into project
  --site-url <url>     Canonical site URL used when generating files with --apply
  --init-script        Add "geo:audit" npm script to package.json
  --playbook           Generate step-by-step GEO-PLAYBOOK.md (GSC, Bing, Yandex, IndexNow, AI Agents)
  --crawl <n>          Discover & audit up to N internal pages from the start URL
  --html <file.html>   Write a standalone editorial HTML Developer Audit Report
  --fix                Generate ready-to-paste robots.txt, sitemap.xml, llms.txt & JSON-LD
  --local              Generate LocalBusiness JSON-LD & Google/Bing/Yandex Maps checklist
  --out-dir <dir>      Write generated --fix / --local files to a directory
  --md                 Output Markdown report
  --json               Output JSON report
  --lang <en|tr>       Report language (default: en)
  --min-score <0-100>  Exit with code 1 if score is below threshold (CI gate)`);
  process.exit(targets.length > 0 || projectDir ? 0 : 1);
}

if (projectDir) {
  if (withApply) {
    const applied = applyProjectFixes(projectDir, { siteUrl: siteUrl || "https://example.com" });
    console.log(
      lang === "tr"
        ? `Eksik dosyalar yazildi (${applied.created.length} olusturuldu, ${applied.skipped.length} mevcut dosya korundu):`
        : `Applied fixes (${applied.created.length} created, ${applied.skipped.length} existing preserved):`
    );
    for (const f of applied.created) console.log(`  [+] ${f}`);
  }
  if (withInitScript) {
    const ok = addAuditScriptToPackageJson(projectDir);
    console.log(
      ok
        ? 'Added "geo:audit" script to package.json'
        : "No package.json found; skipped --init-script"
    );
  }

  let projList = [auditLocalProject(projectDir, lang)];
  if (!projList[0].entryFile) {
    const subApps = discoverMonorepoWebApps(projectDir);
    if (subApps.length > 0) {
      projList = subApps.map((dir) => auditLocalProject(dir, lang));
    }
  }
  const proj = projList[0];
  if (withPlaybook) {
    const playbookPath = join(resolvePathFallback(projectDir), "GEO-PLAYBOOK.md");
    writeFileSync(playbookPath, generateVisibilityPlaybook({ name: proj.name, siteUrl: siteUrl || "https://your-domain.com" }), "utf8");
    console.log(`Playbook written to: ${playbookPath}`);
  }
  if (htmlOut) {
    mkdirSync(dirname(htmlOut), { recursive: true });
    writeFileSync(htmlOut, renderHtmlAuditReport(proj, lang), "utf8");
    console.log(lang === "tr" ? `HTML Denetim Raporu yazildi: ${htmlOut}` : `HTML Audit Report written to: ${htmlOut}`);
  }
  if (asJson) {
    console.log(JSON.stringify(projList.length === 1 ? proj : projList, null, 2));
  } else {
    for (const item of projList) {
      const wm = item.webmaster || {};
      const wmList = ["bing", "yandex", "google", "indexNow"].filter((k) => wm[k]);
      console.log(`\n=== Project SEO & GEO Audit: ${item.name} (${item.stack}) ===`);
      console.log(
        `Score: ${item.score}/100 | robots: ${item.robotsFile ? "OK" : "MISSING"} | sitemap: ${
          item.sitemapFile ? "OK" : "MISSING"
        } | llms.txt: ${item.llmsFile ? "OK" : "MISSING"} | webmaster: ${wmList.length ? wmList.join(",") : "none"}`
      );
      if (item.findings.length > 0) {
        for (const f of item.findings) {
          console.log(`  [${f.severity.toUpperCase()}] ${f.issue} (${f.file})\n     -> ${f.fix}`);
        }
      } else {
        console.log(lang === "tr" ? "Harika! Proje tum SEO & GEO kontrollerini gecti." : "All project SEO & GEO checks passed!");
      }
    }
  }
  if (minScore !== null && projList.some((item) => item.score < minScore)) process.exit(1);
  process.exit(0);
}

let results = await Promise.all(targets.map((url) => auditSite(url, lang)));

if (crawlLimit > 0 && results.length > 0) {
  const extraUrls = (results[0].internalUrls || [])
    .filter((u) => !targets.includes(u))
    .slice(0, crawlLimit);
  if (extraUrls.length > 0) {
    const extraResults = await Promise.all(extraUrls.map((url) => auditSite(url, lang)));
    results = [...results, ...extraResults];
  }
}

if (htmlOut) {
  mkdirSync(dirname(htmlOut), { recursive: true });
  writeFileSync(htmlOut, renderHtmlAuditReport(results[0], lang), "utf8");
  console.log(lang === "tr" ? `HTML Denetim Raporu yazildi: ${htmlOut}` : `HTML Audit Report written to: ${htmlOut}`);
}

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
