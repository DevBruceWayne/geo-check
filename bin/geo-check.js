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
  findBrokenOutboundLinks,
  formatBacklinkPlanMarkdown,
  generateBacklinkArchitecture,
  verifyBacklinkMentions,
  writeBacklinkPack,
} from "../src/backlinks.js";
import {
  formatBatchMarkdown,
  renderHtmlBatchReport,
  runBatchAudit,
} from "../src/batch.js";
import {
  detectBlogCannibalization,
  formatBlogPlanMarkdown,
  generateBlogArchitecture,
  lintBlogContent,
  suggestInternalLinks,
  writeBlogScaffolds,
} from "../src/blog.js";
import { crawlSite, formatCrawlMarkdown, renderHtmlCrawlReport } from "../src/crawl.js";
import { runCitationCheck } from "../src/cite.js";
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
import {
  auditLocalSiteSignals,
  formatMapsPlanMarkdown,
  generateLocalMapsPlan,
  renderHtmlMapsReport,
  writeMapsPack,
} from "../src/maps.js";
import {
  checkOmniPresence,
  formatPresenceMarkdown,
  renderHtmlPresenceReport,
} from "../src/presence.js";
import {
  formatPseoMarkdown,
  generatePseoPages,
  writePseoPack,
} from "../src/pseo.js";
import { formatSchemaMarkdown, validateSchemaEntities } from "../src/schema.js";
import { auditPageVitals, formatVitalsMarkdown } from "../src/vitals.js";
import { auditPageKeywords, formatKeywordsMarkdown } from "../src/keywords.js";
import {
  analyzeTieredLinks,
  formatTieredLinksMarkdown,
  renderHtmlTieredLinksReport,
} from "../src/links.js";
import { installAgentSkills, listBundledSkills, validateSkillSuite } from "../src/skills.js";
import { formatSarifReport } from "../src/sarif.js";
import { startDashboardServer } from "../src/server.js";
import { EVIDENCE_RULES, OFFICIAL_SPECS, exportAgentRules } from "../src/specs.js";
import { MCP_TOOLS } from "../src/mcp.js";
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
  "blog",
  "backlinks",
  "cite",
  "serve",
  "rules",
  "crawl",
  "schema",
  "maps",
  "presence",
  "pseo",
  "vitals",
  "keywords",
  "links",
  "doctor",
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
const asSarif = args.includes("--sarif");
const withLint = args.includes("--lint");
const withCannibalize = args.includes("--cannibalize");
const withAutolink = args.includes("--autolink");
const withFix = args.includes("--fix");
const withLocal = args.includes("--local");
const withApply = args.includes("--apply");
const withInitScript = args.includes("--init-script");
const withPlaybook = args.includes("--playbook");
const withIndexNowKey = args.includes("--with-indexnow-key");
const withDiff = args.includes("--diff");
const withSaveHistory = args.includes("--save-history");
const dryRun = args.includes("--dry-run");
const offline = args.includes("--offline");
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
  "--policy",
  "--write-drafts",
  "--max-pages",
  "--broken",
  "--verify",
  "--stale-days",
  "--city",
  "--phone",
  "--address",
  "--competitors",
  "--hours",
  "--audit",
  "--name",
  "--provider",
  "--port",
  "--audience",
  "--target",
  "--template",
  "--format",
  "--base-path",
  "--brand",
  "--max-similarity",
  "--type",
  "--money",
  "--gsc",
  "--min-similarity",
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
const policy = getFlagValue("--policy") === "search-only" ? "search-only" : "open";
const audience = getFlagValue("--audience") || "";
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
      Install the 9-skill Turkish heritage visibility suite + geo-visibility router into .claude/skills and .agents/skills.

  geo-check crawl <url> [--max-pages <n>] [--concurrency <n>] [--html <file>] [--md] [--json] [--min-score <n>] [--lang en|tr]
      Crawl same-origin pages for broken links, redirect chains, duplicate titles/descriptions, canonical & noindex traps.

  geo-check schema <url-or-file> [--json] [--md] [--lang en|tr]
      Validate JSON-LD Schema.org entities (including @graph) against Google Rich Results required/recommended fields.

  geo-check vitals <url-or-file> [--json] [--md] [--min-score <n>] [--lang en|tr]
      Audit TTFB, HTML payload budget, compression, render-blocking head scripts, CLS image dimensions, DOM size & security headers.

  geo-check keywords <url-or-file> [--json] [--md] [--min-score <n>] [--lang en|tr]
      Extract weighted keywords, 2-3 word phrases, Title-H1-Body alignment, and 6 AI-citable question headings.

  geo-check links <url-or-dir> [--money /pricing,/demo] [--gsc ./gsc.csv] [--max-pages <n>] [--html <file>] [--md] [--json] [--min-score <n>] [--lang en|tr]
      Build a 3-tier internal link architecture (TF-IDF cosine similarity, downward leakage alerts, Tier-2 backlink targets).

  geo-check maps <businessName> [--city <c>] [--category <cat>] [--site-url <url>] [--phone <p>] [--address <a>] [--competitors <a,b,c>] [--audit <url|file>] [--out-dir <dir>] [--html <file>] [--md] [--json] [--min-score <n>] [--lang en|tr]
      Build a 7-platform, 90-day Local & Maps SEO playbook (Google, Apple, Bing, Yandex, OSM, Foursquare, Waze) and audit local site signals.

  geo-check presence [url] [--name <brand>] [--city <c>] [--category <cat>] [--offline] [--html <file>] [--md] [--json] [--min-score <n>] [--lang en|tr]
      Cross-platform Omni-Presence Visibility Matrix across Search (Google, Bing, Brave, Yandex, DDG), Maps (6), Knowledge Graph (Wikidata), and AI Engines (ChatGPT, Perplexity, Claude, Gemini).

  geo-check pseo --file <data.csv|json> [--site-url <url>] [--brand <name>] [--template city-service|comparison|directory] [--format html|mdx] [--base-path </guides>] [--max-similarity <0-1>] [--out-dir <dir>] [--md] [--json] [--lang en|tr]
      Generate duplicate-safe Programmatic SEO pages with @graph JSON-LD (WebPage + FAQPage + BreadcrumbList), Jaccard similarity guard, thin-content warnings, sitemap-pseo.xml, and hub index.

  geo-check doctor [--json] [--lang en|tr]
      Verify Node.js runtime, bundled skill suite integrity, MCP tools, official specs, and optional BYOK API keys.

  geo-check blog [dir] [--site-url <url>] [--audience <text>] [--write-drafts <outDir>] [--lint] [--cannibalize] [--stale-days <n>] [--autolink] [--apply] [--md] [--json] [--lang en|tr]
      Read the codebase to build a 12-article 4-cluster blog blueprint, scaffold MDX drafts, lint, detect cannibalization, or inject internal links.

  geo-check backlinks [dir] [--site-url <url>] [--out-dir <dir>] [--broken <url>] [--verify <domain> --url <src...>|--file <urls.txt>] [--md] [--json] [--lang en|tr]
      Analyze internal link graph, build a 26-channel directory plan, find broken outbound links, or verify live dofollow/nofollow backlinks.

  geo-check cite <brand> [--site-url <url>] [--category <cat>] [--provider auto|perplexity|openai] [--dry-run] [--json] [--lang en|tr]
      Check real brand mentions and source citations across AI engines (BYOK API key, graceful dry-run fallback).

  geo-check rules [list|export] [dir] [--target all|claude|cursor|codex] [--force] [--json] [--lang en|tr]
      List the 7 official primary SEO/AI specs & 18 traceable rules, or export rule files to Claude Code, Cursor & Codex.

  geo-check serve [--port <n>] [dir]
      Launch the zero-dependency local web studio dashboard at http://127.0.0.1:4321.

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

  geo-check fix <url> [--framework static|next|astro|nuxt|sveltekit|wordpress] [--policy open|search-only] [--local] [--out-dir <dir>]
      Generate robots.txt, sitemap.xml, llms.txt, llms-full.txt, agent-card.json, JSON-LD & Maps checklist.

  geo-check prompts <brand> [--site-url <url>] [--category <cat>] [--json] [--lang en|tr]
      Generate an 8-prompt buyer-intent AI citation test pack (ChatGPT, Perplexity, Claude, AI Overviews).

  geo-check indexnow --host <host> --key <key> --url <url...> [--key-location <url>] [--dry-run]
      Ping IndexNow (Bing, Yandex, Copilot) for instant URL indexing.

  geo-check skills [list|install|validate] [dir] [--skill <names>] [--force] [--json] [--lang en|tr]
      List, install, or mechanically validate bundled SEO & AI Visibility agent skills.

  geo-check mcp
      Start the zero-dependency native stdio MCP server (16 tools for Claude Desktop, Cursor, Codex, Claude Code).

Options:
  --version, -v   Print version (${VERSION})
  --help, -h      Show this help message

Config:
  Automatically reads ./geo-check.config.json (siteUrl, urls, minScore, crawl, lang) when present.`);
}

function writeHtml(filePath, reportObj) {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, renderHtmlAuditReport(reportObj, lang), "utf8");
  if (!asJson) {
    console.log(lang === "tr" ? `HTML Denetim Raporu yazildi: ${filePath}` : `HTML Audit Report written to: ${filePath}`);
  }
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
            ? "\nKurulum: npx -y github:DevBruceWayne/geo-check skills install . [--skill fatih,piri]"
            : "\nInstall: npx -y github:DevBruceWayne/geo-check skills install . [--skill fatih,piri]"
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

  // --- Subcommand: serve ---
  if (subcommand === "serve") {
    const port = Number(getFlagValue("--port") || 4321);
    const defaultDir = resolve(positionals[0] || ".");
    await startDashboardServer({ port, defaultDir });
    // Keep event loop alive; do not fall through to audit mode.
  } else {
  if (subcommand === "rules") {
    const action = positionals[0] || "list";
    if (action === "list") {
      if (asJson) {
        console.log(
          JSON.stringify(
            {
              specs: OFFICIAL_SPECS,
              ruleCount: EVIDENCE_RULES.length,
              rules: EVIDENCE_RULES.map(({ matchPattern, ...rest }) => rest),
            },
            null,
            2
          )
        );
      } else {
        const tr = lang === "tr";
        console.log(
          tr
            ? "\n=== 7 Resmi Birincil Kaynak & 18 Kanıtlı Kural (geo-check Kanun) ===\n"
            : "\n=== 7 Official Primary Sources & 18 Traceable Rules (geo-check Kanun) ===\n"
        );
        for (const s of OFFICIAL_SPECS) {
          console.log(`- ${s.name}: ${s.url}`);
          console.log(`    ${s.scope}`);
        }
        console.log(tr ? "\nÖrnek Kurallar:" : "\nTraceable Rules:");
        for (const r of EVIDENCE_RULES) {
          console.log(`  [${r.id}] ${tr ? r.trRule : r.rule}`);
          console.log(`      ${tr ? "Kaynak" : "Source"}: ${r.sourceName} (${r.sourceUrl})`);
        }
      }
      process.exit(0);
    }
    if (action === "export") {
      const targetDir = resolve(positionals[1] || ".");
      const target = getFlagValue("--target") || "all";
      const res = exportAgentRules(targetDir, {
        target,
        siteUrl: siteUrl || "https://example.com",
        lang,
        force,
      });
      console.log(
        `Rules exported: ${res.created.length} created, ${res.skipped.length} existing preserved.`
      );
      for (const p of res.created) console.log(`  [rule] ${p}`);
      process.exit(0);
    }
    console.error(`Unknown rules action: ${action}. Use "list" or "export".`);
    process.exit(1);
  }

  if (subcommand === "crawl") {
    const startUrl = positionals[0] || siteUrl || "";
    if (!startUrl) {
      console.error("Usage: geo-check crawl <url> [--max-pages <n>] [--concurrency <n>] [--html <file>] [--md] [--json] [--min-score <n>] [--lang en|tr]");
      process.exit(1);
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
    } else if (asMd) {
      console.log(formatCrawlMarkdown(report, lang));
    } else {
      console.log(formatCrawlMarkdown(report, lang));
    }
    if (minScore !== null && report.healthScore < minScore) process.exit(1);
    process.exit(0);
  }

  if (subcommand === "schema") {
    const target = positionals[0] || siteUrl || "";
    if (!target) {
      console.error("Usage: geo-check schema <url-or-file> [--json] [--md] [--lang en|tr]");
      process.exit(1);
    }
    const report = await validateSchemaEntities(target, { lang });
    if (asJson) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(formatSchemaMarkdown(report, lang));
    }
    if (minScore !== null && report.score < minScore) process.exit(1);
    process.exit(0);
  }

  if (subcommand === "maps") {
    const rawPos = positionals[0] || "";
    const isPosUrl = /^https?:\/\//i.test(rawPos);
    const effectiveSiteUrl = siteUrl || (isPosUrl ? rawPos : "https://example.com");
    let businessName = getFlagValue("--name") || "";
    if (!businessName) {
      if (isPosUrl) {
        try {
          businessName = new URL(rawPos).hostname.replace(/^www\./, "");
        } catch {
          businessName = rawPos;
        }
      } else {
        businessName = rawPos;
      }
    }
    if (!businessName) {
      console.error('Usage: geo-check maps "<businessName|url>" [--name <name>] [--city <c>] [--category <cat>] [--site-url <url>] [--phone <p>] [--address <a>] [--competitors <a,b,c>] [--audit <url|file>] [--out-dir <dir>] [--html <file>] [--json] [--min-score <n>] [--lang en|tr]');
      process.exit(1);
    }
    const plan = generateLocalMapsPlan({
      name: businessName,
      city: getFlagValue("--city") || "Istanbul",
      category: category || "Local Business",
      siteUrl: effectiveSiteUrl,
      phone: getFlagValue("--phone") || "+90 212 000 00 00",
      address: getFlagValue("--address") || "Street Address, District",
      competitors: getFlagValue("--competitors") || "",
      hours: getFlagValue("--hours") || "Mo-Sa 09:00-19:00",
      lang,
    });
    const auditTarget = getFlagValue("--audit") || "";
    const localAudit = auditTarget
      ? await auditLocalSiteSignals(auditTarget, {
          name: plan.name,
          city: plan.city,
          phone: plan.nap.phone,
          lang,
        })
      : null;
    if (outDir) {
      const written = writeMapsPack(plan, outDir);
      if (!asJson) {
        console.log(`Maps 90-day pack written (${written.created.length} files) to: ${written.outDir}`);
        for (const p of written.created) console.log(`  [+] ${p}`);
      }
    }
    if (htmlOut) {
      mkdirSync(dirname(htmlOut), { recursive: true });
      writeFileSync(htmlOut, renderHtmlMapsReport(plan, lang), "utf8");
      if (!asJson) console.log(`HTML Maps Report written to: ${htmlOut}`);
    }
    if (asJson) {
      console.log(JSON.stringify({ plan, localAudit }, null, 2));
    } else {
      console.log(formatMapsPlanMarkdown(plan, lang));
      if (localAudit) {
        console.log(`\n=== Local & Maps Site Signal Audit: ${localAudit.target} (${localAudit.score}/100) ===`);
        for (const f of localAudit.findings) console.log(`  [GAP] ${f}`);
      }
    }
    if (localAudit && minScore !== null && localAudit.score < minScore) process.exit(1);
    process.exit(0);
  }

  if (subcommand === "presence") {
    const rawTarget = positionals[0] || siteUrl || "";
    const targetName = getFlagValue("--name") || "";
    const entityType = getFlagValue("--type") || "auto";
    if (!rawTarget && !targetName) {
      console.error("Usage: geo-check presence [url] [--name <brand>] [--city <c>] [--category <cat>] [--type auto|saas|local|oss] [--offline] [--html <file>] [--md] [--json] [--min-score <n>] [--lang en|tr]");
      process.exit(1);
    }
    const report = await checkOmniPresence({
      url: rawTarget,
      name: targetName,
      city: getFlagValue("--city") || "",
      category: category || "",
      type: entityType,
      liveExternal: !offline,
      lang,
    });
    if (htmlOut) {
      mkdirSync(dirname(htmlOut), { recursive: true });
      writeFileSync(htmlOut, renderHtmlPresenceReport(report, lang), "utf8");
      if (!asJson) console.log(`HTML Presence Report written to: ${htmlOut}`);
    }
    if (asJson) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(formatPresenceMarkdown(report, lang));
    }
    if (minScore !== null && report.presenceScore < minScore) process.exit(1);
    process.exit(0);
  }

  if (subcommand === "pseo") {
    const filePath = getFlagValue("--file") || positionals[0] || "";
    if (!filePath) {
      console.error("Usage: geo-check pseo --file <data.csv|json> [--site-url <url>] [--brand <name>] [--template city-service|comparison|directory] [--format html|mdx] [--base-path </guides>] [--max-similarity <0-1>] [--out-dir <dir>] [--md] [--json] [--lang en|tr]");
      process.exit(1);
    }
    const maxSimRaw = getFlagValue("--max-similarity");
    const plan = generatePseoPages(filePath, {
      siteUrl: siteUrl || "https://example.com",
      brand: getFlagValue("--brand") || "",
      template: getFlagValue("--template") || "city-service",
      format: getFlagValue("--format") || "html",
      basePath: getFlagValue("--base-path") || "/guides",
      maxSimilarity: maxSimRaw ? Number(maxSimRaw) : 0.70,
      lang,
    });
    if (outDir) {
      const written = writePseoPack(plan, outDir);
      if (!asJson) {
        console.log(`pSEO pack written (${written.created.length} files) to: ${written.outDir}`);
        for (const p of written.created) console.log(`  [+] ${p}`);
      }
    }
    if (asJson) {
      console.log(
        JSON.stringify(
          {
            ...plan,
            pages: plan.pages.map(({ content, jsonLd, ...meta }) => meta),
          },
          null,
          2
        )
      );
    } else {
      console.log(formatPseoMarkdown(plan, lang));
    }
    process.exit(0);
  }

  if (subcommand === "vitals") {
    const target = positionals[0] || siteUrl || "";
    if (!target) {
      console.error("Usage: geo-check vitals <url-or-file> [--json] [--md] [--min-score <n>] [--lang en|tr]");
      process.exit(1);
    }
    const report = await auditPageVitals(target, { lang });
    if (asJson) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(formatVitalsMarkdown(report, lang));
    }
    if (minScore !== null && report.score < minScore) process.exit(1);
    process.exit(0);
  }

  if (subcommand === "keywords") {
    const target = positionals[0] || siteUrl || "";
    if (!target) {
      console.error("Usage: geo-check keywords <url-or-file> [--json] [--md] [--min-score <n>] [--lang en|tr]");
      process.exit(1);
    }
    const report = await auditPageKeywords(target, { lang });
    if (asJson) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(formatKeywordsMarkdown(report, lang));
    }
    if (minScore !== null && report.score < minScore) process.exit(1);
    process.exit(0);
  }

  if (subcommand === "links") {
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
    if (minScore !== null && report.score < minScore) process.exit(1);
    process.exit(0);
  }

  if (subcommand === "doctor") {
    const nodeMajor = Number(process.versions.node.split(".")[0]);
    const skillCheck = validateSkillSuite();
    const pkgPath = new URL("../package.json", import.meta.url);
    const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
    const runtimeDeps = Object.keys(pkg.dependencies || {}).length;
    const byokKeys = [
      "PERPLEXITY_API_KEY",
      "OPENAI_API_KEY",
      "GEMINI_API_KEY",
      "GOOGLE_CSE_API_KEY",
      "BRAVE_SEARCH_API_KEY",
    ].reduce((acc, k) => {
      acc[k] = Boolean(process.env[k]);
      return acc;
    }, {});

    const checks = [
      { id: "node-version", ok: nodeMajor >= 18, detail: `Node ${process.versions.node} (requires >=18)` },
      { id: "zero-runtime-deps", ok: runtimeDeps === 0, detail: `${runtimeDeps} runtime dependencies` },
      { id: "skills-suite", ok: skillCheck.ok, detail: `${skillCheck.checked} skills checked (${skillCheck.errors.length} errors)` },
      { id: "mcp-tools", ok: MCP_TOOLS.length >= 19, detail: `${MCP_TOOLS.length} native MCP tools registered` },
      { id: "official-specs", ok: OFFICIAL_SPECS.length === 7 && EVIDENCE_RULES.length >= 18, detail: `${OFFICIAL_SPECS.length} specs / ${EVIDENCE_RULES.length} traceable rules` },
    ];
    const ok = checks.every((c) => c.ok);
    const report = {
      ok,
      version: VERSION,
      cwd: process.cwd(),
      hasConfig: existsSync(join(process.cwd(), "geo-check.config.json")),
      checks,
      byokKeys,
      errors: skillCheck.errors,
    };

    if (asJson) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      const tr = lang === "tr";
      console.log(`\n=== geo-check v${VERSION} ${tr ? "Sistem Kontrolü (doctor)" : "Self-Check (doctor)"} ===`);
      for (const c of checks) {
        console.log(`  [${c.ok ? "OK" : "FAIL"}] ${c.id}: ${c.detail}`);
      }
      const setKeys = Object.entries(byokKeys).filter(([, v]) => v).map(([k]) => k);
      console.log(`  [INFO] byok-keys: ${setKeys.length ? setKeys.join(", ") : tr ? "yok (anahtarsız mod aktif)" : "none configured (keyless mode active)"}`);
      console.log(`  [INFO] config: ${report.hasConfig ? "geo-check.config.json found" : "not present (defaults used)"}`);
      if (!ok) {
        for (const err of skillCheck.errors) console.error(`  [ERR] ${err}`);
      }
    }
    process.exit(ok ? 0 : 1);
  }

  if (subcommand === "blog") {
    const targetDir = resolve(positionals[0] || ".");
    if (withCannibalize) {
      const staleDays = Number(getFlagValue("--stale-days") || 180);
      const res = detectBlogCannibalization(targetDir, { staleDays, lang });
      if (asJson) {
        console.log(JSON.stringify(res, null, 2));
      } else {
        console.log(`\n=== Blog Cannibalization & Freshness (${res.filesScanned} file(s), ${res.conflictCount} conflict(s), ${res.staleCount} stale) ===`);
        for (const c of res.conflicts) {
          console.log(`  [CONFLICT ${Math.round(c.similarity * 100)}%] "${c.titleA}" <-> "${c.titleB}" (${c.sharedTerms.join(", ")})`);
        }
        for (const s of res.staleArticles) {
          console.log(`  [STALE ${s.ageDays}d] ${s.title} (last: ${s.lastDate})`);
        }
      }
      process.exit(0);
    }
    if (withAutolink) {
      const res = suggestInternalLinks(targetDir, { apply: withApply, lang });
      if (asJson) {
        console.log(JSON.stringify(res, null, 2));
      } else {
        console.log(`\n=== Blog Internal Links (${res.filesScanned} file(s), ${res.orphanFiles.length} orphan(s), ${res.suggestionCount} suggestion(s), ${res.appliedFiles.length} applied) ===`);
        for (const s of res.suggestions.slice(0, 20)) {
          console.log(`  [+] ${s.sourceFile} -> [${s.targetTitle}](${s.targetRoute}) (${s.reason})`);
        }
      }
      process.exit(0);
    }
    if (withLint) {
      const lintRes = lintBlogContent(targetDir, lang);
      if (asJson) {
        console.log(JSON.stringify(lintRes, null, 2));
      } else {
        console.log(`\n=== Blog Content Lint (${lintRes.filesChecked} file(s), avg ${lintRes.averageScore}/100) ===`);
        for (const f of lintRes.files) {
          console.log(`  ${f.score}/100  ${f.file} (${f.wordCount} words)`);
          for (const i of f.issues) console.log(`    [ISSUE] ${i}`);
          for (const w of f.warnings) console.log(`    [WARN]  ${w}`);
        }
      }
      process.exit(0);
    }
    const plan = generateBlogArchitecture(targetDir, { siteUrl: siteUrl || "https://example.com", lang, audience });
    const draftsDir = getFlagValue("--write-drafts");
    if (draftsDir) {
      const written = writeBlogScaffolds(plan, draftsDir, { siteUrl: plan.siteUrl, lang });
      if (!asJson) {
        console.log(`MDX drafts: ${written.created.length} created, ${written.skipped.length} preserved in ${written.outDir}`);
        for (const p of written.created) console.log(`  [+] ${p}`);
      }
    }
    if (asJson) {
      console.log(JSON.stringify(plan, null, 2));
    } else if (asMd) {
      console.log(formatBlogPlanMarkdown(plan, lang));
    } else {
      console.log(formatBlogPlanMarkdown(plan, lang));
    }
    process.exit(0);
  } else if (subcommand === "backlinks") {
    const brokenTarget = getFlagValue("--broken");
    if (brokenTarget) {
      const concurrency = Number(getFlagValue("--concurrency") || 5);
      const res = await findBrokenOutboundLinks(brokenTarget, { concurrency, lang });
      if (asJson) {
        console.log(JSON.stringify(res, null, 2));
      } else {
        console.log(`\n=== Broken Outbound Links: ${res.pageUrl} (${res.brokenCount}/${res.checkedCount} broken) ===`);
        for (const b of res.brokenLinks) console.log(`  [${b.status || "ERR"}] ${b.url}`);
        if (res.outreachDraft) console.log(`\n--- Outreach Draft ---\n${res.outreachDraft}`);
      }
      process.exit(0);
    }
    const verifyDomain = getFlagValue("--verify");
    if (verifyDomain) {
      const filePath = getFlagValue("--file");
      const flagUrls = [];
      for (let i = 0; i < args.length; i += 1) {
        if (args[i] === "--url" && args[i + 1]) flagUrls.push(args[i + 1]);
      }
      let sources = [...flagUrls];
      if (filePath && existsSync(filePath)) {
        sources = [
          ...sources,
          ...readFileSync(filePath, "utf8")
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter((l) => l && !l.startsWith("#")),
        ];
      }
      const res = await verifyBacklinkMentions(verifyDomain, sources);
      if (asJson) {
        console.log(JSON.stringify(res, null, 2));
      } else {
        console.log(`\n=== Backlink Verification for ${res.targetDomain} (${res.liveCount}/${res.checkedCount} live, ${res.dofollowCount} dofollow) ===`);
        for (const r of res.results) {
          console.log(`  [${r.live ? r.rel.toUpperCase() : "MISSING"}] ${r.sourceUrl} (HTTP ${r.status || "ERR"})`);
        }
      }
      process.exit(0);
    }
    const targetDir = resolve(positionals[0] || ".");
    const plan = generateBacklinkArchitecture(targetDir, { siteUrl: siteUrl || "https://example.com", lang });
    if (outDir) {
      const written = writeBacklinkPack(plan, outDir);
      if (!asJson) {
        console.log(`Backlink pack written (${written.created.length} files) to: ${written.outDir}`);
        for (const p of written.created) console.log(`  [+] ${p}`);
      }
    }
    if (asJson) {
      console.log(JSON.stringify(plan, null, 2));
    } else {
      console.log(formatBacklinkPlanMarkdown(plan, lang));
    }
    process.exit(0);
  } else if (subcommand === "cite") {
    const brand = positionals[0] || "";
    if (!brand) {
      console.error("Usage: geo-check cite <brand> [--site-url <url>] [--category <cat>] [--provider auto|perplexity|openai] [--dry-run] [--json] [--lang en|tr]");
      process.exit(1);
    }
    const provider = getFlagValue("--provider") || "auto";
    const res = await runCitationCheck({ brand, siteUrl, category, lang, provider, dryRun });
    if (asJson) {
      console.log(JSON.stringify(res, null, 2));
    } else if (res.mode === "dry-run") {
      console.log(`\n=== AI Citation Check (${brand}) — DRY RUN ===`);
      console.log(res.instructions);
      for (const p of res.prompts) console.log(`  - [${p.stage}] ${p.prompt}`);
    } else {
      console.log(`\n=== AI Citation Check (${brand} via ${res.provider}) ===`);
      console.log(`Mention Rate: ${res.mentionRate}% (${res.mentionedCount}/${res.promptsChecked}) | Citation Rate: ${res.citationRate}% (${res.citedCount}/${res.promptsChecked})`);
      for (const r of res.results) {
        console.log(`  [${r.cited ? "CITED" : r.mentioned ? "MENTIONED" : "ABSENT"}] ${r.prompt}`);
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
    if (
      minScore !== null &&
      projList.filter((item) => item.seoApplicable !== false && typeof item.score === "number").some((item) => item.score < minScore)
    ) {
      process.exit(1);
    }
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

    if (asSarif) {
      console.log(JSON.stringify(formatSarifReport(primary), null, 2));
      if (
        minScore !== null &&
        projList.filter((item) => item.seoApplicable !== false && typeof item.score === "number").some((item) => item.score < minScore)
      ) {
        process.exit(1);
      }
      process.exit(0);
    }

    printProjectResult(projList);
    if (
      minScore !== null &&
      projList.filter((item) => item.seoApplicable !== false && typeof item.score === "number").some((item) => item.score < minScore)
    ) {
      process.exit(1);
    }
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
        ...(doFix
          ? framework
            ? generateFrameworkFixes(primary, framework, { policy })
            : generateFixes(primary, { policy })
          : {}),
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

  if (asSarif) {
    console.log(JSON.stringify(formatSarifReport(results[0]), null, 2));
    if (minScore !== null && results.some((r) => r.score < minScore)) process.exit(1);
    process.exit(0);
  }

  printLiveResults(results);

  if (minScore !== null && results.some((r) => r.score < minScore)) {
    process.exit(1);
  }
  }
}
