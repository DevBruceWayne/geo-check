#!/usr/bin/env node
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import {
  auditSite,
  formatMarkdownReport,
  generateFixes,
  generateLocalPack,
} from "../src/audit.js";
import { generateVisibilityPlaybook } from "../src/generators.js";
import { submitIndexNow } from "../src/indexnow.js";
import {
  addAuditScriptToPackageJson,
  applyProjectFixes,
  auditLocalProject,
  discoverMonorepoWebApps,
  renderHtmlAuditReport,
} from "../src/project.js";
import { installAgentSkills, listBundledSkills, validateSkillSuite } from "../src/skills.js";

const rawArgs = process.argv.slice(2);
const SUBCOMMANDS = new Set(["init", "audit", "project", "fix", "indexnow", "skills"]);
const hasSubcommand = rawArgs.length > 0 && SUBCOMMANDS.has(rawArgs[0]);
const subcommand = hasSubcommand ? rawArgs[0] : "";
const args = hasSubcommand ? rawArgs.slice(1) : rawArgs;

const asJson = args.includes("--json");
const asMd = args.includes("--md");
const withFix = args.includes("--fix");
const withLocal = args.includes("--local");
const withApply = args.includes("--apply");
const withInitScript = args.includes("--init-script");
const withPlaybook = args.includes("--playbook");
const withIndexNowKey = args.includes("--with-indexnow-key");
const dryRun = args.includes("--dry-run");
const force = args.includes("--force");

const VALUE_FLAGS = [
  "--out-dir",
  "--lang",
  "--min-score",
  "--project",
  "--html",
  "--site-url",
  "--crawl",
  "--host",
  "--key",
  "--key-location",
  "--skill",
];

function getFlagValue(flag) {
  const idx = args.indexOf(flag);
  return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : "";
}

function getAllFlagValues(flag) {
  const values = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === flag && i + 1 < args.length) {
      values.push(args[i + 1]);
    }
  }
  return values;
}

const outDir = getFlagValue("--out-dir");
const projectFlagDir = getFlagValue("--project");
const htmlOut = getFlagValue("--html");
const siteUrl = getFlagValue("--site-url");
const crawlRaw = getFlagValue("--crawl");
const crawlLimit = crawlRaw ? Math.max(0, Number(crawlRaw)) : 0;
const lang = getFlagValue("--lang") === "tr" ? "tr" : "en";
const minScoreRaw = getFlagValue("--min-score");
const minScore = minScoreRaw ? Number(minScoreRaw) : null;

const skipIndices = new Set();
for (const flag of [...VALUE_FLAGS, "--url"]) {
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === flag) skipIndices.add(i + 1);
  }
}
const positionals = args.filter((a, idx) => !a.startsWith("-") && !skipIndices.has(idx));

function printHelp() {
  console.log(`geo-check v1.2.0 — Zero-dependency SEO & AI Search Visibility (GEO) Toolkit

Subcommands:
  geo-check init [dir] [--site-url <url>] [--apply] [--skill <names>] [--html <file>] [--lang en|tr]
      Install the 6-skill Turkish heritage visibility suite (fatih, alparslan, bilge, piri, ulak, gozcu)
      + geo-visibility router into .claude/skills and .agents/skills, write GEO-PLAYBOOK.md,
      add "geo:audit" script, optionally apply missing discovery files, and generate HTML report.

  geo-check skills [list|install|validate] [dir] [--skill <names>] [--force] [--json] [--lang en|tr]
      List, install, or mechanically validate bundled SEO & AI Visibility agent skills.

  geo-check audit <url...> [--crawl <n>] [--html <file>] [--md] [--json] [--min-score <n>] [--lang en|tr]
      Audit one or more live URLs across 6 categories (100 pts).

  geo-check project [dir] [--apply] [--with-indexnow-key] [--site-url <url>] [--html <file>] [--playbook] [--init-script] [--min-score <n>] [--lang en|tr]
      Scan a local codebase or monorepo (Next.js App Router, Astro, Vite SPA, Static HTML).

  geo-check fix <url> [--local] [--out-dir <dir>]
      Generate robots.txt, sitemap.xml, llms.txt, llms-full.txt, agent-card.json, JSON-LD & Maps checklist.

  geo-check indexnow --host <host> --key <key> --url <url...> [--key-location <url>] [--dry-run]
      Ping IndexNow (Bing, Yandex, Copilot) for instant URL indexing.

Legacy flags (still supported):
  npx github:DevBruceWayne/geo-check <url...> [--fix] [--local] [--crawl <n>] [--min-score <n>]
  npx github:DevBruceWayne/geo-check --project <dir> [--apply] [--playbook] [--html <file>]`);
}

function writeHtml(filePath, reportObj) {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, renderHtmlAuditReport(reportObj, lang), "utf8");
  console.log(lang === "tr" ? `HTML Denetim Raporu yazildi: ${filePath}` : `HTML Audit Report written to: ${filePath}`);
}

function printProjectResult(projList) {
  if (asJson) {
    console.log(JSON.stringify(projList.length === 1 ? projList[0] : projList, null, 2));
    return;
  }
  for (const item of projList) {
    const wm = item.webmaster || {};
    const wmList = ["bing", "yandex", "google", "indexNow"].filter((k) => wm[k]);
    console.log(`\n=== Project SEO & GEO Audit: ${item.name} (${item.stack}) ===`);
    console.log(
      `Score: ${item.score}/100 | robots: ${item.robotsFile ? "OK" : "MISSING"} | sitemap: ${
        item.sitemapFile ? "OK" : "MISSING"
      } | llms.txt: ${item.llmsFile ? "OK" : "MISSING"} | llms-full: ${
        item.llmsFullFile ? "OK" : "MISSING"
      } | agent-card: ${item.agentCardFile ? "OK" : "MISSING"} | webmaster: ${
        wmList.length ? wmList.join(",") : "none"
      }`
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
  }
}

function scanProject(targetDir) {
  const initial = auditLocalProject(targetDir, lang);
  if (!initial.entryFile) {
    const subApps = discoverMonorepoWebApps(targetDir);
    if (subApps.length > 0) {
      return subApps.map((d) => auditLocalProject(d, lang));
    }
  }
  return [initial];
}

function printLiveResults(results) {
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
      `HTTP: ${r.pageStatus} | OAI-SearchBot: ${r.aiFetchStatus} | PerplexityBot: ${r.perplexityFetchStatus} | Claude-SearchBot: ${r.claudeFetchStatus} | Sitemap: ${r.sitemapStatus} | llms.txt: ${r.llmsTxtStatus} | llms-full: ${r.llmsFullTxtStatus} | agent-card: ${r.agentCardStatus}`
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
  }
}

if (args.includes("--help") || args.includes("-h") || (!hasSubcommand && !projectFlagDir && positionals.length === 0)) {
  printHelp();
  process.exit(args.includes("--help") || args.includes("-h") ? 0 : 1);
}

const skillFilterRaw = getFlagValue("--skill");
const skillFilter = skillFilterRaw
  ? skillFilterRaw.split(",").map((s) => s.trim()).filter(Boolean)
  : null;

// --- Subcommand: skills ---
if (subcommand === "skills") {
  const action = positionals[0] || "list";
  if (action === "list") {
    const skills = listBundledSkills();
    if (asJson) {
      console.log(JSON.stringify(skills, null, 2));
    } else {
      const tr = lang === "tr";
      console.log(
        tr
          ? "\n=== geo-check Turk Toresi SEO & AI Gorunurluk Skill Paketi ===\n"
          : "\n=== geo-check Turkish Heritage SEO & AI Visibility Skill Suite ===\n"
      );
      for (const s of skills) {
        const badge = s.flagship ? (tr ? " [ANA SKILL]" : " [FLAGSHIP]") : "";
        console.log(`- ${s.name}${badge}: ${tr ? s.trTitle : s.title}`);
        console.log(`    ${tr ? s.trDescription : s.description}`);
      }
      console.log(
        tr
          ? "\nKurulum: npx geo-check skills install . [--skill fatih,piri]"
          : "\nInstall: npx geo-check skills install . [--skill fatih,piri]"
      );
    }
    process.exit(0);
  }
  if (action === "install") {
    const targetDir = resolve(positionals[1] || ".");
    try {
      const res = installAgentSkills(targetDir, { force, only: skillFilter });
      console.log(
        `Skills installed: ${res.installedPaths.length} created, ${res.skippedPaths.length} existing preserved.`
      );
      for (const p of res.installedPaths) console.log(`  [skill] ${p}`);
      process.exit(0);
    } catch (err) {
      console.error(`Skills error: ${err.message}`);
      process.exit(1);
    }
  }
  if (action === "validate") {
    const result = validateSkillSuite();
    if (asJson) {
      console.log(JSON.stringify(result, null, 2));
    } else if (result.ok) {
      console.log(`OK: All ${result.checked} bundled skills passed structural validation.`);
    } else {
      console.error(`Skill validation failed (${result.errors.length} error(s) across ${result.checked} skills):`);
      for (const err of result.errors) console.error(`  [ERR] ${err}`);
    }
    process.exit(result.ok ? 0 : 1);
  }
  console.error(`Unknown skills action: ${action}. Use "list", "install", or "validate".`);
  process.exit(1);
}

// --- Subcommand: init ---
if (subcommand === "init") {
  const targetDir = resolve(positionals[0] || ".");
  mkdirSync(targetDir, { recursive: true });

  const skillRes = installAgentSkills(targetDir, { force, only: skillFilter });
  console.log(
    `AI Agent skills installed: ${skillRes.installedPaths.length} created, ${skillRes.skippedPaths.length} existing preserved (${skillRes.skillsInstalled.join(", ") || "already installed"}).`
  );
  for (const p of skillRes.installedPaths) console.log(`  [skill] ${p}`);

  const scriptAdded = addAuditScriptToPackageJson(targetDir);
  if (scriptAdded) {
    console.log('Added "geo:audit" script to package.json');
  }

  if (withApply) {
    const applied = applyProjectFixes(targetDir, {
      siteUrl: siteUrl || "https://your-domain.com",
      force,
      withIndexNowKey,
    });
    console.log(`Applied fixes: ${applied.created.length} created, ${applied.skipped.length} existing preserved.`);
    for (const f of applied.created) console.log(`  [+] ${f}`);
  }

  const projList = scanProject(targetDir);
  const primary = projList[0];

  const playbookPath = join(targetDir, "GEO-PLAYBOOK.md");
  writeFileSync(
    playbookPath,
    generateVisibilityPlaybook({
      name: primary.name,
      siteUrl: siteUrl || "https://your-domain.com",
      stack: primary.stack,
    }),
    "utf8"
  );
  console.log(`Playbook written to: ${playbookPath}`);

  const reportPath = htmlOut || join(targetDir, "geo-audit-report.html");
  writeHtml(reportPath, primary);

  printProjectResult(projList);
  if (minScore !== null && projList.some((item) => item.score < minScore)) process.exit(1);
  process.exit(0);
}

// --- Subcommand: indexnow ---
if (subcommand === "indexnow") {
  const host = getFlagValue("--host");
  const key = getFlagValue("--key");
  const keyLocation = getFlagValue("--key-location") || undefined;
  const urls = [...getAllFlagValues("--url"), ...positionals];

  try {
    const res = await submitIndexNow({ host, key, keyLocation, urls, dryRun });
    console.log(JSON.stringify(res, null, 2));
    process.exit(res.ok ? 0 : 1);
  } catch (err) {
    console.error(`IndexNow error: ${err.message}`);
    process.exit(1);
  }
}

// --- Subcommand: project (or legacy --project) ---
if (subcommand === "project" || projectFlagDir) {
  const targetDir = resolve(projectFlagDir || positionals[0] || ".");

  if (withApply) {
    const applied = applyProjectFixes(targetDir, {
      siteUrl: siteUrl || "https://example.com",
      force,
      withIndexNowKey,
    });
    console.log(
      lang === "tr"
        ? `Eksik dosyalar yazildi (${applied.created.length} olusturuldu, ${applied.skipped.length} mevcut dosya korundu):`
        : `Applied fixes (${applied.created.length} created, ${applied.skipped.length} existing preserved):`
    );
    for (const f of applied.created) console.log(`  [+] ${f}`);
  }
  if (withInitScript) {
    const ok = addAuditScriptToPackageJson(targetDir);
    console.log(ok ? 'Added "geo:audit" script to package.json' : "No package.json found; skipped --init-script");
  }

  const projList = scanProject(targetDir);
  const primary = projList[0];

  if (withPlaybook) {
    const playbookPath = join(targetDir, "GEO-PLAYBOOK.md");
    writeFileSync(
      playbookPath,
      generateVisibilityPlaybook({
        name: primary.name,
        siteUrl: siteUrl || "https://your-domain.com",
        stack: primary.stack,
      }),
      "utf8"
    );
    console.log(`Playbook written to: ${playbookPath}`);
  }
  if (htmlOut) writeHtml(htmlOut, primary);

  printProjectResult(projList);
  if (minScore !== null && projList.some((item) => item.score < minScore)) process.exit(1);
  process.exit(0);
}

// --- Subcommands: audit / fix (and legacy URL mode) ---
if (positionals.length === 0) {
  printHelp();
  process.exit(1);
}

let results = await Promise.all(positionals.map((url) => auditSite(url, lang)));

if (crawlLimit > 0 && results.length > 0) {
  const extraUrls = (results[0].internalUrls || [])
    .filter((u) => !positionals.includes(u))
    .slice(0, crawlLimit);
  if (extraUrls.length > 0) {
    const extraResults = await Promise.all(extraUrls.map((url) => auditSite(url, lang)));
    results = [...results, ...extraResults];
  }
}

if (htmlOut) writeHtml(htmlOut, results[0]);

if (subcommand === "fix" || withFix || withLocal) {
  const primary = results[0];
  const doFix = subcommand === "fix" ? !withLocal || withFix : withFix;
  const generated = {
    ...(doFix ? generateFixes(primary) : {}),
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

printLiveResults(results);

if (minScore !== null && results.some((r) => r.score < minScore)) {
  process.exit(1);
}
