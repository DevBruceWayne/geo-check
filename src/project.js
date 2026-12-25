/**
 * Local project codebase scanner & standalone HTML Developer Audit Report generator.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { analyzeHtml, generateFixes, parseRobotsTxt } from "./audit.js";

function readIfExists(filePath) {
  return existsSync(filePath) ? readFileSync(filePath, "utf8") : "";
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function countRouteFiles(dir, maxDepth = 4, depth = 0) {
  if (!existsSync(dir) || depth > maxDepth) return 0;
  let count = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      count += countRouteFiles(full, maxDepth, depth + 1);
    } else if (/^(page|index)\.(tsx|jsx|ts|js|astro|html)$/.test(entry.name)) {
      count += 1;
    }
  }
  return count;
}

function hasPatternInCode(dirs, pattern, maxDepth = 4) {
  const walk = (dir, depth) => {
    if (!existsSync(dir) || depth > maxDepth) return false;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || entry.name === "node_modules" || entry.name === ".next") continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (walk(full, depth + 1)) return true;
      } else if (/\.(tsx|jsx|ts|js|astro|html)$/.test(entry.name)) {
        const text = readIfExists(full);
        if (pattern.test(text)) return true;
      }
    }
    return false;
  };
  return dirs.some((d) => walk(d, 0));
}

/**
 * Discover web apps inside a monorepo if root has no direct web entry.
 * @param {string} rootDir
 * @returns {string[]}
 */
export function discoverMonorepoWebApps(rootDir) {
  const root = resolve(rootDir);
  const apps = [];
  const walk = (dir, depth) => {
    if (!existsSync(dir) || depth > 3) return;
    const pkgPath = join(dir, "package.json");
    const hasEntry =
      existsSync(join(dir, "index.html")) ||
      existsSync(join(dir, "app")) ||
      existsSync(join(dir, "src", "app")) ||
      existsSync(join(dir, "pages"));
    if (depth > 0 && (existsSync(pkgPath) || hasEntry)) {
      if (hasEntry) {
        apps.push(dir);
        return;
      }
    }
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (
        !entry.isDirectory() ||
        entry.name.startsWith(".") ||
        ["node_modules", "dist", "build", ".next", "e2e", "scripts", "docs"].includes(entry.name)
      ) {
        continue;
      }
      walk(join(dir, entry.name), depth + 1);
    }
  };
  walk(root, 0);
  return apps;
}

/**
 * Scan a local project directory for SEO & GEO readiness before deployment.
 * @param {string} projectDir
 * @param {"en" | "tr"} lang
 */
export function auditLocalProject(projectDir, lang = "en") {
  const root = resolve(projectDir);
  const tr = lang === "tr";
  const pkgRaw = readIfExists(join(root, "package.json"));
  let pkg = {};
  if (pkgRaw) {
    try {
      pkg = JSON.parse(pkgRaw);
    } catch {
      pkg = {};
    }
  }

  const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  let stack = "Static HTML";
  if (deps.next) stack = "Next.js";
  else if (deps.astro) stack = "Astro";
  else if (deps.nuxt) stack = "Nuxt";
  else if (deps.vite && (deps.react || deps.vue)) stack = "Vite Client-Side SPA";
  else if (deps.react) stack = "React SPA";

  const publicDirs = [root, join(root, "public"), join(root, "static")];
  const findFirstFile = (relPaths) => {
    for (const dir of publicDirs) {
      for (const rel of relPaths) {
        const full = join(dir, rel);
        if (existsSync(full)) return full;
      }
    }
    return "";
  };

  const robotsPath = findFirstFile(["robots.txt", "robots.ts", "robots.js"]);
  const sitemapPath = findFirstFile(["sitemap.xml", "sitemap.ts", "sitemap.js"]);
  const llmsPath = findFirstFile(["llms.txt"]);
  const appRobotsPath = existsSync(join(root, "app", "robots.ts"))
    ? join(root, "app", "robots.ts")
    : existsSync(join(root, "src", "app", "robots.ts"))
      ? join(root, "src", "app", "robots.ts")
      : "";
  const appSitemapPath = existsSync(join(root, "app", "sitemap.ts"))
    ? join(root, "app", "sitemap.ts")
    : existsSync(join(root, "src", "app", "sitemap.ts"))
      ? join(root, "src", "app", "sitemap.ts")
      : "";

  const effectiveRobots = robotsPath || appRobotsPath;
  const effectiveSitemap = sitemapPath || appSitemapPath;

  const htmlCandidates = [
    join(root, "index.html"),
    join(root, "public", "index.html"),
    join(root, "dist", "index.html"),
  ];
  const htmlPath = htmlCandidates.find((p) => existsSync(p)) || "";
  const htmlContent = htmlPath ? readIfExists(htmlPath) : "";
  const htmlReport = htmlContent ? analyzeHtml(htmlContent) : null;

  const layoutCandidates = [
    join(root, "app", "layout.tsx"),
    join(root, "app", "layout.jsx"),
    join(root, "src", "app", "layout.tsx"),
    join(root, "src", "app", "layout.jsx"),
  ];
  const layoutPath = layoutCandidates.find((p) => existsSync(p)) || "";
  const layoutContent = layoutPath ? readIfExists(layoutPath) : "";

  const routeCount =
    countRouteFiles(join(root, "app")) +
    countRouteFiles(join(root, "src", "app")) +
    countRouteFiles(join(root, "src", "pages")) +
    countRouteFiles(join(root, "pages"));

  const robotsContent = effectiveRobots.endsWith(".txt") ? readIfExists(effectiveRobots) : "";
  const bots = robotsContent ? parseRobotsTxt(robotsContent) : null;

  const publicFiles = existsSync(join(root, "public")) ? readdirSync(join(root, "public")) : [];
  const webmaster = {
    bing: publicFiles.includes("BingSiteAuth.xml"),
    yandex: publicFiles.some((f) => /^yandex_[a-f0-9]+\.html$/i.test(f)),
    google: publicFiles.some((f) => /^google[a-f0-9]+\.html$/i.test(f)),
    indexNow: publicFiles.some((f) => /^[a-f0-9]{32}\.txt$/i.test(f)),
  };

  let crawlerPts = 0;
  let ssrPts = 0;
  let schemaPts = 0;
  let techPts = 0;
  const findings = [];

  // 1. Crawler & Sitemap (25 pts)
  if (effectiveRobots) {
    if (bots && Object.values(bots).some((v) => v === "blocked")) {
      const blocked = Object.entries(bots)
        .filter(([, v]) => v === "blocked")
        .map(([b]) => b);
      findings.push({
        severity: "high",
        file: effectiveRobots,
        issue: tr
          ? `robots.txt icinde engelli AI botlari var: ${blocked.join(", ")}`
          : `Blocked AI crawlers in robots.txt: ${blocked.join(", ")}`,
        fix: tr
          ? "OAI-SearchBot, PerplexityBot ve Claude-SearchBot icin Allow: / ekle."
          : "Add Allow: / for OAI-SearchBot, PerplexityBot, and Claude-SearchBot.",
        snippetKey: "robots.txt",
      });
    } else {
      crawlerPts += 25;
    }
  } else {
    findings.push({
      severity: "high",
      file: join(root, "public", "robots.txt"),
      issue: tr ? "robots.txt bulunamadi." : "Missing robots.txt (or app/robots.ts).",
      fix: tr
        ? "AI arama botlari icin public/robots.txt olustur."
        : "Create public/robots.txt allowing AI search bots.",
      snippetKey: "robots.txt",
    });
  }

  // 2. Technical: Sitemap & llms.txt (25 pts)
  if (effectiveSitemap) {
    techPts += 15;
  } else {
    findings.push({
      severity: "medium",
      file: join(root, "public", "sitemap.xml"),
      issue: tr ? "sitemap.xml (veya app/sitemap.ts) bulunamadi." : "Missing sitemap.xml (or app/sitemap.ts).",
      fix: tr ? "Arama motorlari icin kok dizine sitemap.xml ekle." : "Add sitemap.xml at site root or app/sitemap.ts.",
      snippetKey: "sitemap.xml",
    });
  }

  if (llmsPath) {
    techPts += 10;
  } else {
    findings.push({
      severity: "low",
      file: join(root, "public", "llms.txt"),
      issue: tr ? "/llms.txt dosyasi eksik." : "Missing /llms.txt for AI agent discovery.",
      fix: tr ? "Urun ve sayfa ozetini iceren public/llms.txt ekle." : "Add public/llms.txt summarizing your site for LLMs.",
      snippetKey: "llms.txt",
    });
  }

  // 3. SSR + Schema (25 + 25 pts)
  if (stack === "Vite Client-Side SPA" || stack === "React SPA") {
    findings.push({
      severity: "high",
      file: htmlPath || root,
      issue: tr
        ? `${stack} tespit edildi: AI botlari JavaScript calistirmadigi icin sayfan bos gorunebilir.`
        : `${stack} detected: AI crawlers skip JS and may see an empty <div id="root"></div>.`,
      fix: tr
        ? "Onemli pazarlama sayfalarini Astro/Next.js SSR veya pre-render ile HTML olarak sun."
        : "Add SSR/SSG pre-rendering for landing, pricing, and docs pages.",
    });
    if (htmlReport?.title) ssrPts += 10;
    if (htmlReport?.description) ssrPts += 10;
  } else if (htmlReport) {
    if (htmlReport.ssrReadable) ssrPts += 15;
    else {
      findings.push({
        severity: "high",
        file: htmlPath,
        issue: tr ? `Ham HTML icinde sadece ${htmlReport.wordCount} kelime var.` : `Raw HTML only has ${htmlReport.wordCount} words.`,
        fix: tr ? "Ana baslik ve aciklama metnini dogrudan HTML icine koy." : "Include primary headings and copy directly in HTML.",
      });
    }
    if (htmlReport.title) ssrPts += 5;
    else findings.push({ severity: "high", file: htmlPath, issue: "<title> missing", fix: "Add <title> tag." });
    if (htmlReport.description) ssrPts += 5;
    else findings.push({ severity: "medium", file: htmlPath, issue: "meta description missing", fix: "Add <meta name=\"description\">." });
    if (htmlReport.jsonLdTypes.length > 0) schemaPts += 25;
    else {
      findings.push({
        severity: "medium",
        file: htmlPath,
        issue: tr ? "JSON-LD schema bulunamadi." : "Missing JSON-LD structured data.",
        fix: tr ? "Organization veya SoftwareApplication JSON-LD ekle." : "Add Organization or SoftwareApplication JSON-LD.",
        snippetKey: "json-ld.html",
      });
    }
  } else if (layoutPath) {
    const hasMeta = /export\s+const\s+metadata|generateMetadata/.test(layoutContent);
    const hasJsonLd =
      /application\/ld\+json/.test(layoutContent) ||
      hasPatternInCode(
        [join(root, "app"), join(root, "src"), join(root, "components")],
        /application\/ld\+json/
      );
    ssrPts += 15;
    if (hasMeta) ssrPts += 10;
    else {
      findings.push({
        severity: "high",
        file: layoutPath,
        issue: tr ? "layout dosyasinda Next.js metadata exportu yok." : "No metadata export found in root layout.",
        fix: tr ? "export const metadata: Metadata = { title, description } ekle." : "Export metadata ({ title, description }) in root layout.",
      });
    }
    if (hasJsonLd) schemaPts += 25;
    else {
      findings.push({
        severity: "medium",
        file: layoutPath,
        issue: tr ? "Root layout icinde JSON-LD scripti bulunamadi." : "No JSON-LD schema found in root layout.",
        fix: tr ? "Root layout icine <script type=\"application/ld+json\"> ekle." : "Inject Organization/WebSite JSON-LD in root layout.",
        snippetKey: "json-ld.html",
      });
    }
  }

  const score = Math.min(100, crawlerPts + ssrPts + schemaPts + techPts);
  return {
    mode: "project",
    projectDir: root,
    name: pkg.name || root.split("/").pop(),
    stack,
    routeCount,
    score,
    categories: {
      crawlers: { score: crawlerPts, max: 25 },
      readability: { score: ssrPts, max: 25 },
      schema: { score: schemaPts, max: 25 },
      technical: { score: techPts, max: 25 },
    },
    filesChecked: readdirSync(root).length,
    robotsFile: effectiveRobots || null,
    sitemapFile: effectiveSitemap || null,
    llmsFile: llmsPath || null,
    entryFile: htmlPath || layoutPath || null,
    webmaster,
    findings,
  };
}

/**
 * Safely apply missing robots.txt, sitemap.xml, and llms.txt into a local project.
 * Never overwrites existing files unless force=true.
 * @param {string} projectDir
 * @param {{ siteUrl?: string, force?: boolean }} opts
 * @returns {{ targetDir: string, created: string[], skipped: string[] }}
 */
export function applyProjectFixes(projectDir, opts = {}) {
  const root = resolve(projectDir);
  const proj = auditLocalProject(root);
  const targetDir = existsSync(join(root, "public")) ? join(root, "public") : root;
  mkdirSync(targetDir, { recursive: true });

  const siteUrl = opts.siteUrl || "https://example.com";
  const generated = generateFixes({
    url: siteUrl,
    html: { title: proj.name || "Site", description: `${proj.name || "Site"} official website.` },
  });

  const created = [];
  const skipped = [];
  for (const fileName of ["robots.txt", "sitemap.xml", "llms.txt"]) {
    const dest = join(targetDir, fileName);
    if (existsSync(dest) && !opts.force) {
      skipped.push(dest);
    } else {
      writeFileSync(dest, generated[fileName], "utf8");
      created.push(dest);
    }
  }
  return { targetDir, created, skipped };
}

/**
 * Add "geo:audit" script to package.json if present.
 * @param {string} projectDir
 */
export function addAuditScriptToPackageJson(projectDir) {
  const pkgPath = join(resolve(projectDir), "package.json");
  if (!existsSync(pkgPath)) return false;
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  pkg.scripts = pkg.scripts || {};
  pkg.scripts["geo:audit"] = "geo-check --project . --html ./geo-audit-report.html";
  writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");
  return true;
}

/**
 * Generate a step-by-step visibility playbook (Codebase -> GSC -> Bing -> Yandex -> Maps -> AI Agents)
 * ready for both humans and AI coding/browser agents (Claude Code, Codex, Cursor).
 * @param {{ name?: string, siteUrl?: string }} opts
 */
export function generateVisibilityPlaybook(opts = {}) {
  const name = opts.name || "Your Project";
  const siteUrl = opts.siteUrl || "https://your-domain.com";
  return `# ${name} — Step-by-Step SEO & AI Search Visibility Playbook

> Generated by \`github.com/DevBruceWayne/geo-check\`. Follow Steps 1–4 in order (or hand this file directly to Claude Code, Codex, or your browser agent).

## Step 1 · Codebase Readiness (Before Deploy)
- [ ] Run \`npx geo-check --project . --apply --site-url ${siteUrl} --init-script\`
- [ ] Verify \`robots.txt\` allows \`OAI-SearchBot\`, \`PerplexityBot\`, \`Claude-SearchBot\`, and \`Googlebot\`.
- [ ] Verify \`sitemap.xml\` and \`llms.txt\` exist in \`public/\` (or site root).
- [ ] Ensure key landing/pricing pages render primary headings and copy in raw HTML (SSR/SSG, not empty \`<div id="root"></div>\`).
- [ ] Add \`Organization\`, \`SoftwareApplication\`, or \`LocalBusiness\` JSON-LD with \`sameAs\` links.

## Step 2 · Search Engine & AI Index Verification (Free)
- [ ] **Google Search Console** (\`https://search.google.com/search-console\`): Verify domain DNS/HTML, submit \`${siteUrl}/sitemap.xml\`, inspect top URLs.
- [ ] **Bing Webmaster Tools** (\`https://www.bing.com/webmasters\`): Import from GSC or upload \`BingSiteAuth.xml\` (feeds Bing, Edge Copilot, and ChatGPT Search).
- [ ] **Yandex Webmaster** (\`https://webmaster.yandex.com\`): Verify via \`yandex_*.html\` and submit \`sitemap.xml\`.
- [ ] **IndexNow**: Generate a 32-char key \`<key>.txt\` in \`public/\` so content updates ping Bing/Yandex instantly.

## Step 3 · Local & Maps Visibility (If Applicable)
- [ ] Run \`npx geo-check ${siteUrl} --local --out-dir ./geo-local\`
- [ ] Register identical **Name, Address, Phone (NAP)** across:
  - Google Business Profile (\`https://business.google.com\`)
  - Bing Places (\`https://www.bingplaces.com\`)
  - Yandex Business (\`https://yandex.com/business\`)

## Step 4 · Post-Deploy Verification & CI Gate
- [ ] Run \`npx geo-check ${siteUrl} --crawl 5 --min-score 85 --html ./geo-audit-report.html\`
- [ ] Prompt for AI Agent (Claude Code / Codex / Browser Agent):
  \`\`\`text
  Read GEO-PLAYBOOK.md and run \`npx geo-check --project . --html ./geo-audit-report.html\`.
  Fix every HIGH/MEDIUM finding in the codebase, then guide me through any remaining Search Console, Bing, or Yandex verification steps.
  \`\`\`
`;
}

function buildCategories(report) {
  if (report.categories) return report.categories;
  const bots = report.robots?.bots || {};
  const blocked = ["OAI-SearchBot", "PerplexityBot", "Claude-SearchBot", "Googlebot"].filter((b) => bots[b] === "blocked");
  const crawlers = (blocked.length === 0 ? 15 : 0) + (report.aiFetchStatus === 200 ? 10 : 0);
  const readability = report.html?.ssrReadable && !report.html?.noindex ? 25 : 0;
  const schema = (report.html?.jsonLdTypes || []).length > 0 ? 25 : 0;
  const technical =
    (report.html?.title ? 5 : 0) +
    (report.html?.description ? 5 : 0) +
    (report.html?.canonical ? 5 : 0) +
    (report.sitemapStatus === 200 ? 5 : 0) +
    (report.llmsTxtStatus === 200 ? 5 : 0);
  return {
    crawlers: { score: crawlers, max: 25 },
    readability: { score: readability, max: 25 },
    schema: { score: schema, max: 25 },
    technical: { score: technical, max: 25 },
  };
}

/**
 * Render a standalone, Swiss/editorial-grade HTML Developer Audit Report (zero AI-slop dark neon).
 * @param {object} report
 * @param {"en" | "tr"} lang
 */
export function renderHtmlAuditReport(report, lang = "en") {
  const tr = lang === "tr";
  const isProject = report.mode === "project";
  const targetLabel = isProject ? report.projectDir : report.url;
  const score = report.score ?? 0;
  const grade = score >= 90 ? "A+" : score >= 80 ? "A" : score >= 65 ? "B" : score >= 50 ? "C" : "D";
  const scoreColor = score >= 80 ? "#0F766E" : score >= 60 ? "#B45309" : "#B91C1C";
  const cats = buildCategories(report);

  const syntheticUrl = isProject ? "https://example.com/" : report.url;
  const snippets = generateFixes({ url: syntheticUrl, html: report.html || { title: report.name || "Site" } });

  const catRows = [
    [tr ? "AI Bot Erişimi" : "AI Crawler Access", cats.crawlers],
    [tr ? "No-JS Okunabilirlik" : "No-JS Readability", cats.readability],
    [tr ? "Yapısal Veri (Schema)" : "Structured Data", cats.schema],
    [tr ? "Teknik & llms.txt" : "Technical & llms.txt", cats.technical],
  ]
    .map(
      ([label, c]) => `
      <div class="cat-cell">
        <div class="cat-lbl">${escapeHtml(label)}</div>
        <div class="cat-val">${c.score}<span class="cat-max">/${c.max}</span></div>
      </div>`
    )
    .join("\n");

  const rows = isProject
    ? (report.findings || []).map((f, idx) => {
        const snippet = f.snippetKey && snippets[f.snippetKey] ? snippets[f.snippetKey] : "";
        const snippetHtml = snippet
          ? `<div class="snip-wrap"><div class="snip-bar"><span>${escapeHtml(f.snippetKey)}</span><button onclick="copySnip(${idx})">${tr ? "Kopyala" : "Copy"}</button></div><pre id="snip-${idx}">${escapeHtml(snippet)}</pre></div>`
          : "";
        return `
      <div class="finding">
        <div class="f-meta">
          <span class="sev sev-${escapeHtml(f.severity)}">${escapeHtml(f.severity.toUpperCase())}</span>
          <code class="path">${escapeHtml(f.file)}</code>
        </div>
        <div class="f-issue">${escapeHtml(f.issue)}</div>
        <div class="f-fix">${escapeHtml(f.fix)}</div>
        ${snippetHtml}
      </div>`;
      })
    : (report.fixes || []).map(
        (fix) => `
      <div class="finding">
        <div class="f-meta"><span class="sev sev-medium">ACTION</span></div>
        <div class="f-issue">${escapeHtml(fix)}</div>
      </div>`
      );

  const emptyState = `<div class="ok-box">${
    tr ? "Tüm temel SEO & GEO kontrolleri geçti." : "All core SEO & GEO checks passed."
  }</div>`;

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>geo-check Audit Report — ${escapeHtml(targetLabel)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #F4F0E8;
    color: #161514;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif;
    padding: 52px 24px;
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
  }
  main { max-width: 880px; margin: 0 auto; }
  .eyebrow {
    display: flex;
    justify-content: space-between;
    font-family: "SF Mono", Menlo, monospace;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #6B665E;
    padding-bottom: 12px;
    border-bottom: 2px solid #161514;
    margin-bottom: 22px;
  }
  .top {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 24px;
    padding-bottom: 24px;
    border-bottom: 1px solid #D8D1C5;
    margin-bottom: 24px;
    flex-wrap: wrap;
  }
  h1 {
    font-family: Georgia, "Times New Roman", serif;
    font-size: 36px;
    font-weight: 400;
    letter-spacing: -0.02em;
    line-height: 1.15;
    word-break: break-all;
  }
  .sub-meta {
    margin-top: 8px;
    font-family: "SF Mono", Menlo, monospace;
    font-size: 13px;
    color: #57534E;
  }
  .score-box { text-align: right; flex-shrink: 0; }
  .score-val {
    font-family: Georgia, "Times New Roman", serif;
    font-size: 46px;
    font-weight: 700;
    line-height: 1;
    color: ${scoreColor};
  }
  .score-lbl {
    font-family: "SF Mono", Menlo, monospace;
    font-size: 12px;
    color: #6B665E;
    margin-top: 4px;
  }
  .cat-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    border: 1px solid #D8D1C5;
    background: #FAF8F3;
    border-radius: 10px;
    margin-bottom: 28px;
    overflow: hidden;
  }
  .cat-cell {
    padding: 16px 18px;
    border-right: 1px solid #E5DFD3;
  }
  .cat-cell:last-child { border-right: none; }
  .cat-lbl { font-size: 12px; color: #6B665E; margin-bottom: 6px; }
  .cat-val { font-size: 22px; font-weight: 700; color: #161514; font-variant-numeric: tabular-nums; }
  .cat-max { font-size: 14px; font-weight: 400; color: #78716C; }
  h2 {
    font-family: "SF Mono", Menlo, monospace;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #6B665E;
    margin-bottom: 14px;
  }
  .finding {
    background: #FAF8F3;
    border: 1px solid #DDD6C9;
    border-radius: 10px;
    padding: 18px 20px;
    margin-bottom: 14px;
  }
  .f-meta { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; flex-wrap: wrap; }
  .sev {
    font-family: "SF Mono", Menlo, monospace;
    font-size: 11px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 4px;
    border: 1px solid #D6D3D1;
    background: #F4F0E8;
    color: #292524;
  }
  .sev-high { border-color: #FECACA; background: #FEF2F2; color: #991B1B; }
  .sev-medium { border-color: #FDE68A; background: #FFFBEB; color: #92400E; }
  .sev-low { border-color: #BFDBFE; background: #EFF6FF; color: #1E40AF; }
  .path { font-family: "SF Mono", Menlo, monospace; font-size: 12px; color: #57534E; }
  .f-issue { font-size: 16px; font-weight: 700; color: #161514; }
  .f-fix { font-size: 14px; color: #44403C; margin-top: 4px; }
  .snip-wrap {
    margin-top: 12px;
    background: #18181B;
    border-radius: 8px;
    overflow: hidden;
  }
  .snip-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 12px;
    background: #27272A;
    font-family: "SF Mono", Menlo, monospace;
    font-size: 12px;
    color: #D4D4D8;
  }
  .snip-bar button {
    background: #3F3F46;
    color: #FAFAFA;
    border: none;
    border-radius: 4px;
    padding: 3px 10px;
    font-size: 11px;
    cursor: pointer;
  }
  .snip-wrap pre {
    padding: 12px 14px;
    font-family: "SF Mono", Menlo, monospace;
    font-size: 12.5px;
    color: #E4E4E7;
    overflow-x: auto;
    line-height: 1.5;
  }
  .ok-box {
    background: #ECFDF5;
    border: 1px solid #A7F3D0;
    color: #065F46;
    padding: 16px 20px;
    border-radius: 10px;
    font-weight: 600;
  }
  footer {
    margin-top: 32px;
    padding-top: 16px;
    border-top: 1px solid #D8D1C5;
    font-family: "SF Mono", Menlo, monospace;
    font-size: 12px;
    color: #6B665E;
    display: flex;
    justify-content: space-between;
  }
  @media (max-width: 680px) {
    .cat-grid { grid-template-columns: repeat(2, 1fr); }
  }
  @media print {
    body { background: #FFFFFF; padding: 16px; }
    .snip-bar button { display: none; }
  }
</style>
</head>
<body>
  <main>
    <div class="eyebrow">
      <span>GEO-CHECK · ${isProject ? "PROJE DENETİM RAPORU" : "CANLI URL DENETİMİ"}</span>
      <span>${escapeHtml(isProject ? report.stack : (report.platforms || []).join(", "))}</span>
    </div>

    <div class="top">
      <div>
        <h1>${escapeHtml(isProject ? report.name : targetLabel)}</h1>
        <div class="sub-meta">${escapeHtml(targetLabel)}</div>
      </div>
      <div class="score-box">
        <div class="score-val">${score}/100</div>
        <div class="score-lbl">NOT ${grade}</div>
      </div>
    </div>

    <div class="cat-grid">${catRows}</div>

    <h2>${tr ? "Tespitler & Hazır Çözümler" : "Findings & Ready Fixes"}</h2>
    ${rows.length > 0 ? rows.join("\n") : emptyState}

    <footer>
      <span>github.com/DevBruceWayne/geo-check</span>
      <span>@DevBruceWayne</span>
    </footer>
  </main>
  <script>
    function copySnip(id) {
      const el = document.getElementById('snip-' + id);
      if (el && navigator.clipboard) navigator.clipboard.writeText(el.textContent);
    }
  </script>
</body>
</html>`;
}
