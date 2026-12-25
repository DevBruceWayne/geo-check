#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import {
  auditSite,
  formatMarkdownReport,
  generateFixes,
  generateLocalPack,
} from "../src/audit.js";
import { buildBadgeMarkdown, renderScoreBadgeSvg } from "../src/badge.js";
import {
  formatBatchMarkdown,
  renderHtmlBatchReport,
  runBatchAudit,
} from "../src/batch.js";
import {
  compareAudits,
  formatCompareMarkdown,
  renderHtmlCompareReport,
} from "../src/compare.js";
import {
  diffWithLastSnapshot,
  loadGeoConfig,
  saveAuditSnapshot,
} from "../src/config.js";
import {
  generateCitationPromptPack,
  generateFrameworkFixes,
  generateVisibilityPlaybook,
} from "../src/generators.js";
import { submitIndexNow } from "../src/indexnow.js";
import { startMcpServer } from "../src/mcp.js";
import {
  addAuditScriptToPackageJson,
  applyProjectFixes,
  auditLocalProject,
  discoverMonorepoWebApps,
  renderHtmlAuditReport,
} from "../src/project.js";
import { installAgentSkills, listBundledSkills, validateSkillSuite } from "../src/skills.js";
import { VERSION } from "../src/version.js";

const rawArgs = process.argv.slice(2);
const SUBCOMMANDS = new Set([
  "init",
  "audit",
  "project",
  "fix",
  "indexnow",
  "skills",
  "compare",
  "mcp",
  "prompts",
  "batch",
  "badge",
]);
const hasSubcommand = rawArgs.length > 0 && SUBCOMMANDS.has(rawArgs[0]);
const subcommand = hasSubcommand ? rawArgs[0] : "";
const args = hasSubcommand ? rawArgs.slice(1) : rawArgs;

if (rawArgs.includes("--version") || rawArgs.includes("-v")) {
  console.log(VERSION);
  process.exit(0);
}

const asJson = args.includes("--json");
const asMd = args.includes("--md");
const withFix = args.includes("--fix");
const withLocal = args.includes("--local");
const withApply = args.includes("--apply");
const withInitScript = args.includes("--init-script");
const withPlaybook = args.includes("--playbook");
const withIndexNowKey = args.includes("--with-indexnow-key");
const withDiff = args.includes("--diff");
const withSaveHistory = args.includes("--save-history");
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
  "--framework",
  "--category",
  "--file",
  "--concurrency",
  "--out",
  "--label",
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

const config = loadGeoConfig(process.cwd());
const outDir = getFlagValue("--out-dir");
const projectFlagDir = getFlagValue("--project");
const htmlOut = getFlagValue("--html");
const siteUrl = getFlagValue("--site-url") || config?.siteUrl || "";
const crawlRaw = getFlagValue("--crawl");
const crawlLimit = crawlRaw ? Math.max(0, Number(crawlRaw)) : Number(config?.crawl || 0);
const langRaw = getFlagValue("--lang") || config?.lang || "en";
const lang = langRaw === "tr" ? "tr" : "en";
const minScoreRaw = getFlagValue("--min-score");
const minScore = minScoreRaw
  ? Number(minScoreRaw)
  : typeof config?.minScore === "number"
    ? config.minScore
    : null;
const framework = getFlagValue("--framework") || "";
const category = getFlagValue("--category") || "";

const skipIndices = new Set();
for (const flag of [...VALUE_FLAGS, "--url"]) {
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === flag) skipIndices.add(i + 1);
  }
}
const positionals = args.filter((a, idx) => !a.startsWith("-") && !skipIndices.has(idx));

function printHelp() {
  console.log(`geo-check v${VERSION} — Zero-dependency SEO & AI Search Visibility (GEO) Toolkit

Subcommands:
  geo-check init [dir] [--site-url <url>] [--apply] [--skill <names>] [--html <file>] [--lang en|tr]
      Install the 6-skill Turkish heritage visibility suite (fatih, alparslan, bilge, piri, ulak, gozcu)
      + geo-visibility router into .claude/skills and .agents/skills, write GEO-PLAYBOOK.md,
      add "geo:audit" script, optionally apply missing discovery files, and generate HTML report.

  geo-check audit [url...] [--crawl <n>] [--html <file>] [--md] [--json] [--min-score <n>] [--diff] [--save-history] [--lang en|tr]
      Audit one or more live URLs across 6 categories (100 pts) with soft-404, X-Robots-Tag, and sitemap XML checks.

  geo-check compare <primaryUrl> <competitorUrl> [--html <file>] [--md] [--json] [--lang en|tr]
      Compare two live URLs side by side and highlight actionable SEO & GEO gaps.

  geo-check batch [url...] [--file <urls.txt>] [--concurrency <n>] [--html <file>] [--md] [--json] [--min-score <n>] [--lang en|tr]
      Audit multiple live URLs in parallel and output a ranked SEO & GEO leaderboard.

  geo-check badge <url-or-dir> [--project] [--out <file.svg>] [--label <text>] [--lang en|tr]
      Generate a zero-dependency SVG score badge and Markdown embed snippet.

  geo-check project [dir] [--apply] [--with-indexnow-key] [--site-url <url>] [--html <file>] [--playbook] [--init-script] [--min-score <n>] [--diff] [--save-history] [--lang en|tr]
      Scan a local codebase or monorepo (Next.js App Router, Astro, Vite SPA, Static HTML).

  geo-check fix <url> [--framework static|next|astro] [--local] [--out-dir <dir>]
      Generate robots.txt, sitemap.xml, llms.txt, llms-full.txt, agent-card.json, JSON-LD & Maps checklist.

  geo-check prompts <brand> [--site-url <url>] [--category <cat>] [--json] [--lang en|tr]
      Generate an 8-prompt buyer-intent AI citation test pack (ChatGPT, Perplexity, Claude, AI Overviews).

  geo-check indexnow --host <host> --key <key> --url <url...> [--key-location <url>] [--dry-run]
      Ping IndexNow (Bing, Yandex, Copilot) for instant URL indexing.

  geo-check skills [list|install|validate] [dir] [--skill <names>] [--force] [--json] [--lang en|tr]
      List, install, or mechanically validate bundled SEO & AI Visibility agent skills.

  geo-check mcp
      Start the zero-dependency native stdio MCP server (8 tools for Claude Desktop, Cursor, Codex, Claude Code).

Options:
  --version, -v   Print version (${VERSION})
  --help, -h      Show this help message

Config:
  Automatically reads ./geo-check.config.json (siteUrl, urls, minScore, crawl, lang) when present.`);
}

function writeHtml(filePath, reportObj) {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, renderHtmlAuditReport(reportObj, lang), "utf8");
  console.log(lang === "tr" ? `HTML Denetim Raporu yazildi: ${filePath}` : `HTML Audit Report written to: ${filePath}`);
}

function printDiffBanner(record) {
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
    printDiffBanner(item);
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
    printDiffBanner(r);
  }
}

// --- Subcommand: mcp ---
if (subcommand === "mcp") {
  startMcpServer();
} else if (args.includes("--help") || args.includes("-h") || (!hasSubcommand && !projectFlagDir && positionals.length === 0)) {
  printHelp();
  process.exit(args.includes("--help") || args.includes("-h") ? 0 : 1);
} else {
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

  // --- Subcommand: prompts ---
  if (subcommand === "prompts") {
    const brand = positionals[0] || "";
    if (!brand) {
      console.error("Usage: geo-check prompts <brand> [--site-url <url>] [--category <cat>] [--json] [--lang en|tr]");
      process.exit(1);
    }
    const pack = generateCitationPromptPack({ brand, siteUrl, category, lang });
    if (asJson) {
      console.log(JSON.stringify(pack, null, 2));
    } else {
      const tr = lang === "tr";
      console.log(
        tr
          ? `\n=== ${pack.brand} — AI Alıntı & Görünürlük Prompt Paketi ===`
          : `\n=== ${pack.brand} — AI Citation & Visibility Prompt Pack ===`
      );
      console.log(`${tr ? "Motorlar" : "Engines"}: ${pack.engines.join(", ")}`);
      console.log(`${tr ? "Puanlama" : "Rubric"}: ${pack.rubric}\n`);
      for (const p of pack.prompts) {
        console.log(`- [${p.stage}] ${p.prompt}`);
      }
    }
    process.exit(0);
  }

  // --- Subcommand: batch ---
  if (subcommand === "batch") {
    const filePath = getFlagValue("--file");
    let urls = [...positionals];
    if (filePath) {
      if (!existsSync(filePath)) {
        console.error(`URLs file not found: ${filePath}`);
        process.exit(1);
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
      process.exit(1);
    }
    const concurrency = Number(getFlagValue("--concurrency") || 4);
    const batch = await runBatchAudit(urls, { lang, concurrency });

    if (htmlOut) {
      mkdirSync(dirname(htmlOut), { recursive: true });
      writeFileSync(htmlOut, renderHtmlBatchReport(batch, lang), "utf8");
      console.log(
        lang === "tr"
          ? `HTML Liderlik Raporu yazildi: ${htmlOut}`
          : `HTML Leaderboard Report written to: ${htmlOut}`
      );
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
    if (minScore !== null && batch.results.some((r) => r.score < minScore)) process.exit(1);
    process.exit(0);
  }

  // --- Subcommand: badge ---
  if (subcommand === "badge") {
    const target = positionals[0] || siteUrl || ".";
    const isProjectMode = args.includes("--project");
    const outSvg = getFlagValue("--out");
    const label = getFlagValue("--label") || "GEO Score";

    let score = 0;
    if (isProjectMode) {
      const projList = scanProject(resolve(target));
      score = projList[0]?.score ?? 0;
    } else {
      const res = await auditSite(target, lang);
      score = res.score ?? 0;
    }

    const svg = renderScoreBadgeSvg(score, { label });
    if (outSvg) {
      mkdirSync(dirname(outSvg), { recursive: true });
      writeFileSync(outSvg, svg, "utf8");
      console.log(`SVG badge written to: ${outSvg}`);
      console.log(buildBadgeMarkdown({ score, svgPath: outSvg }));
    } else {
      process.stdout.write(svg);
    }
    process.exit(0);
  }

  // --- Subcommand: compare ---
  if (subcommand === "compare") {
    const primaryUrl = positionals[0] || siteUrl;
    const competitorUrl = positionals[1] || (Array.isArray(config?.competitors) ? config.competitors[0] : "");
    if (!primaryUrl || !competitorUrl) {
      console.error("Usage: geo-check compare <primaryUrl> <competitorUrl> [--html <file>] [--md] [--json] [--lang en|tr]");
      process.exit(1);
    }
    const [primary, competitor] = await Promise.all([
      auditSite(primaryUrl, lang),
      auditSite(competitorUrl, lang),
    ]);
    const comparison = compareAudits(primary, competitor, lang);

    if (htmlOut) {
      mkdirSync(dirname(htmlOut), { recursive: true });
      writeFileSync(htmlOut, renderHtmlCompareReport(comparison, lang), "utf8");
      console.log(
        lang === "tr"
          ? `HTML Karşılaştırma Raporu yazildi: ${htmlOut}`
          : `HTML Comparison Report written to: ${htmlOut}`
      );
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
    process.exit(0);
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
  const targetUrls =
    positionals.length > 0
      ? positionals
      : Array.isArray(config?.urls) && config.urls.length > 0
        ? config.urls
        : siteUrl
          ? [siteUrl]
          : [];

  if (targetUrls.length === 0) {
    printHelp();
    process.exit(1);
  }

  let results = await Promise.all(targetUrls.map((url) => auditSite(url, lang)));

  if (crawlLimit > 0 && results.length > 0) {
    const extraUrls = (results[0].internalUrls || [])
      .filter((u) => !targetUrls.includes(u))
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
    let generated = {};
    try {
      generated = {
        ...(doFix ? (framework ? generateFrameworkFixes(primary, framework) : generateFixes(primary)) : {}),
        ...(withLocal ? generateLocalPack(primary) : {}),
      };
    } catch (err) {
      console.error(`Fix generation error: ${err.message}`);
      process.exit(1);
    }
    if (outDir) {
      mkdirSync(outDir, { recursive: true });
      for (const [name, content] of Object.entries(generated)) {
        const dest = join(outDir, name);
        mkdirSync(dirname(dest), { recursive: true });
        writeFileSync(dest, content, "utf8");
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
}
