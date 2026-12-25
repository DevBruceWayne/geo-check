/**
 * Local project codebase scanner & standalone HTML Developer Audit Report generator.
 */

import { existsSync, readFileSync, readdirSync } from "node:fs";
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
    const hasJsonLd = /application\/ld\+json/.test(layoutContent);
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
    findings,
  };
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
 * Render a standalone, executive-grade HTML Developer Audit Report with copy-paste fixes & print PDF support.
 * @param {object} report
 * @param {"en" | "tr"} lang
 */
export function renderHtmlAuditReport(report, lang = "en") {
  const tr = lang === "tr";
  const isProject = report.mode === "project";
  const targetLabel = isProject ? report.projectDir : report.url;
  const score = report.score ?? 0;
  const grade = score >= 90 ? "A+" : score >= 80 ? "A" : score >= 65 ? "B" : score >= 50 ? "C" : "D";
  const scoreColor = score >= 80 ? "#10B981" : score >= 60 ? "#F59E0B" : "#EF4444";
  const cats = buildCategories(report);

  const syntheticUrl = isProject ? "https://example.com/" : report.url;
  const snippets = generateFixes({ url: syntheticUrl, html: report.html || { title: report.name || "Site" } });

  const catCards = [
    [tr ? "AI Bot Erişimi" : "AI Crawler Access", cats.crawlers],
    [tr ? "No-JS Okunabilirlik" : "No-JS Readability", cats.readability],
    [tr ? "Yapısal Veri (Schema)" : "Structured Data", cats.schema],
    [tr ? "Teknik & llms.txt" : "Technical & llms.txt", cats.technical],
  ]
    .map(([label, c]) => {
      const pct = Math.round((c.score / c.max) * 100);
      return `
      <div class="cat-card">
        <div class="cat-top"><span>${escapeHtml(label)}</span><strong>${c.score}/${c.max}</strong></div>
        <div class="bar"><div class="fill" style="width:${pct}%"></div></div>
      </div>`;
    })
    .join("\n");

  const rows = isProject
    ? (report.findings || []).map((f, idx) => {
        const snippet = f.snippetKey && snippets[f.snippetKey] ? snippets[f.snippetKey] : "";
        const snippetHtml = snippet
          ? `<div class="snip-wrap"><div class="snip-bar"><span>${escapeHtml(f.snippetKey)}</span><button onclick="copySnip(${idx})">${tr ? "Kopyala" : "Copy"}</button></div><pre id="snip-${idx}">${escapeHtml(snippet)}</pre></div>`
          : "";
        return `
      <div class="finding ${escapeHtml(f.severity)}">
        <div class="f-head">
          <span class="sev">${escapeHtml(f.severity.toUpperCase())}</span>
          <code class="path">${escapeHtml(f.file)}</code>
        </div>
        <div class="f-issue">${escapeHtml(f.issue)}</div>
        <div class="f-fix">${escapeHtml(f.fix)}</div>
        ${snippetHtml}
      </div>`;
      })
    : (report.fixes || []).map(
        (fix) => `
      <div class="finding medium">
        <div class="f-head"><span class="sev">ACTION</span></div>
        <div class="f-issue">${escapeHtml(fix)}</div>
      </div>`
      );

  const emptyState = `<div class="ok-box">${
    tr ? "Harika! Temel SEO & GEO kontrollerinin tamamı geçti." : "All core SEO & GEO checks passed."
  }</div>`;

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>geo-check Audit Report — ${escapeHtml(targetLabel)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #0B0B0E; color: #F4F4F5; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif; padding: 48px 20px; line-height: 1.5; }
  main { max-width: 900px; margin: 0 auto; }
  .top { display: flex; justify-content: space-between; align-items: center; padding-bottom: 24px; border-bottom: 1px solid #24242C; margin-bottom: 28px; gap: 20px; flex-wrap: wrap; }
  .eyebrow { font-family: "SF Mono", Menlo, monospace; font-size: 12px; color: #A1A1AA; letter-spacing: 0.12em; text-transform: uppercase; }
  h1 { font-size: 26px; margin-top: 6px; word-break: break-all; }
  .score-box { background: #141419; border: 1px solid #272730; border-radius: 16px; padding: 16px 24px; text-align: center; min-width: 140px; }
  .score-val { font-size: 36px; font-weight: 800; color: ${scoreColor}; }
  .score-lbl { font-family: "SF Mono", Menlo, monospace; font-size: 12px; color: #A1A1AA; }
  .cat-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 12px; margin-bottom: 28px; }
  .cat-card { background: #141419; border: 1px solid #24242C; border-radius: 12px; padding: 14px 16px; }
  .cat-top { display: flex; justify-content: space-between; font-size: 13px; color: #D4D4D8; margin-bottom: 10px; }
  .bar { height: 6px; background: #27272F; border-radius: 999px; overflow: hidden; }
  .fill { height: 100%; background: #10B981; border-radius: 999px; }
  .meta-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 28px; }
  .meta-card { background: #141419; border: 1px solid #24242C; border-radius: 12px; padding: 14px 16px; }
  .m-k { font-family: "SF Mono", Menlo, monospace; font-size: 11px; color: #71717A; text-transform: uppercase; }
  .m-v { font-size: 15px; font-weight: 600; margin-top: 4px; color: #E4E4E7; }
  h2 { font-size: 15px; font-family: "SF Mono", Menlo, monospace; color: #A1A1AA; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 14px; }
  .finding { background: #141419; border: 1px solid #272730; border-left: 4px solid #F59E0B; border-radius: 12px; padding: 16px 18px; margin-bottom: 14px; }
  .finding.high { border-left-color: #EF4444; }
  .finding.low { border-left-color: #3B82F6; }
  .f-head { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; flex-wrap: wrap; }
  .sev { font-family: "SF Mono", Menlo, monospace; font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: #27272A; }
  .path { font-family: "SF Mono", Menlo, monospace; font-size: 12px; color: #A1A1AA; }
  .f-issue { font-size: 15px; font-weight: 600; color: #FAFAFA; }
  .f-fix { font-size: 14px; color: #A1A1AA; margin-top: 4px; }
  .snip-wrap { margin-top: 12px; background: #0C0C10; border: 1px solid #25252E; border-radius: 10px; overflow: hidden; }
  .snip-bar { display: flex; justify-content: space-between; align-items: center; padding: 6px 12px; background: #17171D; border-bottom: 1px solid #25252E; font-family: "SF Mono", Menlo, monospace; font-size: 12px; color: #A1A1AA; }
  .snip-bar button { background: #27272F; color: #F4F4F5; border: 1px solid #3F3F46; border-radius: 6px; padding: 3px 10px; font-size: 11px; cursor: pointer; }
  .snip-wrap pre { padding: 12px; font-family: "SF Mono", Menlo, monospace; font-size: 12px; color: #D4D4D8; overflow-x: auto; }
  .ok-box { background: rgba(16, 185, 129, 0.1); border: 1px solid #10B981; color: #34D399; padding: 18px; border-radius: 12px; font-weight: 600; }
  footer { margin-top: 36px; padding-top: 16px; border-top: 1px solid #24242C; font-family: "SF Mono", Menlo, monospace; font-size: 12px; color: #71717A; display: flex; justify-content: space-between; }
  @media print {
    body { background: #FFFFFF; color: #111827; padding: 20px; }
    .score-box, .cat-card, .meta-card, .finding, .snip-wrap { background: #F9FAFB; border-color: #E5E7EB; color: #111827; }
    .f-issue, .m-v { color: #111827; }
    .snip-bar button { display: none; }
  }
</style>
</head>
<body>
  <main>
    <div class="top">
      <div>
        <div class="eyebrow">geo-check · ${isProject ? "Developer Project Audit" : "Live URL Audit"}</div>
        <h1>${escapeHtml(targetLabel)}</h1>
      </div>
      <div class="score-box">
        <div class="score-val">${score}/100</div>
        <div class="score-lbl">GRADE ${grade}</div>
      </div>
    </div>

    <div class="cat-grid">${catCards}</div>

    <div class="meta-grid">
      <div class="meta-card"><div class="m-k">Stack</div><div class="m-v">${escapeHtml(
        isProject ? report.stack : (report.platforms || []).join(", ")
      )}</div></div>
      <div class="meta-card"><div class="m-k">robots.txt</div><div class="m-v">${
        isProject ? (report.robotsFile ? "Present" : "Missing") : report.robots?.found ? "200 OK" : "Missing"
      }</div></div>
      <div class="meta-card"><div class="m-k">sitemap.xml</div><div class="m-v">${
        isProject ? (report.sitemapFile ? "Present" : "Missing") : report.sitemapStatus === 200 ? "200 OK" : "Missing"
      }</div></div>
      <div class="meta-card"><div class="m-k">llms.txt</div><div class="m-v">${
        isProject ? (report.llmsFile ? "Present" : "Missing") : report.llmsTxtStatus === 200 ? "200 OK" : "Missing"
      }</div></div>
    </div>

    <h2>${tr ? "Tespitler & Çözümler" : "Findings & Fixes"}</h2>
    ${rows.length > 0 ? rows.join("\n") : emptyState}

    <footer>
      <span>Generated by github.com/DevBruceWayne/geo-check</span>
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
