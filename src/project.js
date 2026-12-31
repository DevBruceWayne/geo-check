/**
 * Deep local project codebase & monorepo scanner with Next.js App Router route-handler support.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { analyzeHtml, parseRobotsTxt } from "./audit.js";
import { generateFixes, generateIndexNowKey } from "./generators.js";

export { generateVisibilityPlaybook } from "./generators.js";
export { renderHtmlAuditReport } from "./report.js";

function readIfExists(filePath) {
  return existsSync(filePath) ? readFileSync(filePath, "utf8") : "";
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

function findFirstExisting(candidates) {
  return candidates.find((p) => existsSync(p)) || "";
}

function routeHandlerCandidates(root, relDir) {
  const exts = ["ts", "js", "tsx", "jsx"];
  const bases = [join(root, "app", relDir), join(root, "src", "app", relDir)];
  const list = [];
  for (const base of bases) {
    for (const ext of exts) {
      list.push(join(base, `route.${ext}`));
    }
  }
  return list;
}

function staticCandidates(root, relPath) {
  return [
    join(root, "public", relPath),
    join(root, "static", relPath),
    join(root, relPath),
  ];
}

function detectProjectFiles(root) {
  const robotsFile = findFirstExisting([
    ...staticCandidates(root, "robots.txt"),
    join(root, "app", "robots.ts"),
    join(root, "app", "robots.js"),
    join(root, "src", "app", "robots.ts"),
    join(root, "src", "app", "robots.js"),
    ...routeHandlerCandidates(root, "robots.txt"),
  ]);

  const sitemapFile = findFirstExisting([
    ...staticCandidates(root, "sitemap.xml"),
    join(root, "app", "sitemap.ts"),
    join(root, "app", "sitemap.js"),
    join(root, "src", "app", "sitemap.ts"),
    join(root, "src", "app", "sitemap.js"),
    ...routeHandlerCandidates(root, "sitemap.xml"),
  ]);

  const llmsFile = findFirstExisting([
    ...staticCandidates(root, "llms.txt"),
    ...routeHandlerCandidates(root, "llms.txt"),
  ]);

  const llmsFullFile = findFirstExisting([
    ...staticCandidates(root, "llms-full.txt"),
    ...routeHandlerCandidates(root, "llms-full.txt"),
  ]);

  const agentCardFile = findFirstExisting([
    ...staticCandidates(root, join(".well-known", "agent-card.json")),
    ...routeHandlerCandidates(root, join(".well-known", "agent-card.json")),
  ]);

  const opengraphFile = findFirstExisting([
    join(root, "app", "opengraph-image.tsx"),
    join(root, "app", "opengraph-image.jsx"),
    join(root, "app", "opengraph-image.png"),
    join(root, "app", "opengraph-image.jpg"),
    join(root, "src", "app", "opengraph-image.tsx"),
    join(root, "src", "app", "opengraph-image.png"),
    join(root, "src", "app", "opengraph-image.jpg"),
  ]);

  const hasMcp =
    existsSync(join(root, "app", "mcp")) ||
    existsSync(join(root, "src", "app", "mcp")) ||
    existsSync(join(root, "app", ".well-known", "mcp")) ||
    existsSync(join(root, "src", "app", ".well-known", "mcp"));

  return {
    robotsFile: robotsFile || null,
    sitemapFile: sitemapFile || null,
    llmsFile: llmsFile || null,
    llmsFullFile: llmsFullFile || null,
    agentCardFile: agentCardFile || null,
    opengraphFile: opengraphFile || null,
    hasMcp,
  };
}

/**
 * Discover web apps inside a monorepo if root has no direct web entry.
 * @param {string} rootDir
 * @returns {string[]}
 */
export function classifyProjectRole(rootDir, pkg = {}, stack = "") {
  if (stack === "Expo / React Native" || stack === "React Native") {
    return "mobile-native";
  }
  const normalized = String(rootDir || "").replace(/\\/g, "/");
  const pkgName = String(pkg.name || "");
  const dirName = basename(rootDir || "");
  if (
    /(?:^|\/)(?:tools|e2e|scripts)\//i.test(normalized) ||
    /(?:^|[-_/])(?:aso|e2e|storybook|tools?|scripts?)(?:$|[-_/])/i.test(pkgName) ||
    /(?:^|[-_/])(?:aso|e2e|storybook|tools?|scripts?)(?:$|[-_/])/i.test(dirName)
  ) {
    return "internal-tool";
  }
  const isPublicHint = /(?:^|[-_/])(?:landing|marketing|www|public|docs|blog|site)(?:$|[-_/])/i;
  const isPrivateHint = /(?:^|[-_/])(?:admin|backoffice|dashboard|portal|console|staff|internal|coach|student|parent|partner-portal)(?:$|[-_/])/i;
  if (!isPublicHint.test(dirName) && !isPublicHint.test(pkgName) && (isPrivateHint.test(dirName) || isPrivateHint.test(pkgName))) {
    return "private-portal";
  }
  return "public-web";
}

export function discoverMonorepoWebApps(rootDir) {
  const root = resolve(rootDir);
  const apps = [];
  const ignoredDirs = new Set([
    "node_modules",
    "dist",
    "build",
    ".next",
    "e2e",
    "scripts",
    "docs",
    "tools",
    "ios",
    "android",
    "supabase",
    "deploy",
    "graft",
  ]);
  const walk = (dir, depth) => {
    if (!existsSync(dir) || depth > 3) return;
    const pkgPath = join(dir, "package.json");
    let pkg = null;
    if (existsSync(pkgPath)) {
      try {
        pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
      } catch {
        pkg = null;
      }
    }
    const deps = { ...(pkg?.dependencies || {}), ...(pkg?.devDependencies || {}) };
    if (depth > 0 && (deps.expo || deps["react-native"])) {
      return;
    }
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
      if (!entry.isDirectory() || entry.name.startsWith(".") || ignoredDirs.has(entry.name)) {
        continue;
      }
      walk(join(dir, entry.name), depth + 1);
    }
  };
  walk(root, 0);
  return apps;
}

/**
 * Scan a local project directory for SEO & GEO readiness across 6 categories (100 pts).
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
  if (deps.expo) stack = "Expo / React Native";
  else if (deps["react-native"]) stack = "React Native";
  else if (deps.next) stack = "Next.js";
  else if (deps.astro) stack = "Astro";
  else if (deps.nuxt) stack = "Nuxt";
  else if (deps.vite && (deps.react || deps.vue)) stack = "Vite Client-Side SPA";
  else if (deps.react) stack = "React SPA";

  const appRole = classifyProjectRole(root, pkg, stack);
  const seoApplicable = appRole === "public-web";

  const files = detectProjectFiles(root);

  const htmlPath = findFirstExisting([
    join(root, "index.html"),
    join(root, "public", "index.html"),
    join(root, "dist", "index.html"),
  ]);
  const htmlContent = htmlPath ? readIfExists(htmlPath) : "";
  const htmlReport = htmlContent ? analyzeHtml(htmlContent) : null;

  const layoutPath = findFirstExisting([
    join(root, "app", "layout.tsx"),
    join(root, "app", "layout.jsx"),
    join(root, "src", "app", "layout.tsx"),
    join(root, "src", "app", "layout.jsx"),
  ]);
  const layoutContent = layoutPath ? readIfExists(layoutPath) : "";

  const routeCount =
    countRouteFiles(join(root, "app")) +
    countRouteFiles(join(root, "src", "app")) +
    countRouteFiles(join(root, "src", "pages")) +
    countRouteFiles(join(root, "pages"));

  const codeDirs = [join(root, "app"), join(root, "src"), join(root, "components")];

  const robotsContent =
    files.robotsFile && files.robotsFile.endsWith(".txt") ? readIfExists(files.robotsFile) : "";
  const bots = robotsContent ? parseRobotsTxt(robotsContent) : null;

  const publicFiles = existsSync(join(root, "public")) ? readdirSync(join(root, "public")) : [];
  const rootFiles = readdirSync(root);
  const allStaticFiles = [...publicFiles, ...rootFiles];
  const combinedMetaSource = `${layoutContent}\n${htmlContent}`;
  const webmaster = {
    bing:
      allStaticFiles.includes("BingSiteAuth.xml") ||
      /msvalidate\.01|BING_SITE_VERIFICATION/i.test(combinedMetaSource),
    yandex:
      allStaticFiles.some((f) => /^yandex_[a-f0-9]+\.html$/i.test(f)) ||
      /yandex-verification|YANDEX_SITE_VERIFICATION|verification\s*:\s*\{[\s\S]{0,240}\byandex\s*:/i.test(combinedMetaSource),
    google:
      allStaticFiles.some((f) => /^google[a-f0-9]+\.html$/i.test(f)) ||
      /google-site-verification|GOOGLE_SITE_VERIFICATION|verification\s*:\s*\{[\s\S]{0,240}\bgoogle\s*:/i.test(combinedMetaSource),
    indexNow: allStaticFiles.some((f) => /^[a-f0-9]{32}\.txt$/i.test(f)),
  };

  const clarityPattern = /clarity\.ms\/tag\/|@microsoft\/clarity|NEXT_PUBLIC_CLARITY/i;
  const ga4Pattern = /googletagmanager\.com\/gtag|@next\/third-parties\/google|NEXT_PUBLIC_GA|\bG-[A-Z0-9]{6,}\b/i;
  const analytics = {
    clarity:
      clarityPattern.test(combinedMetaSource) ||
      Boolean(deps["@microsoft/clarity"]) ||
      hasPatternInCode(codeDirs, clarityPattern),
    ga4:
      ga4Pattern.test(combinedMetaSource) ||
      Boolean(deps["@next/third-parties"]) ||
      hasPatternInCode(codeDirs, ga4Pattern),
  };

  if (appRole === "mobile-native" || appRole === "internal-tool") {
    return {
      mode: "project",
      projectDir: root,
      name: pkg.name || root.split("/").pop(),
      stack,
      appRole,
      seoApplicable: false,
      routeCount,
      score: null,
      categories: null,
      filesChecked: rootFiles.length,
      ...files,
      entryFile: htmlPath || layoutPath || null,
      webmaster,
      findings: [
        {
          severity: "info",
          file: root,
          issue: tr
            ? `${appRole === "mobile-native" ? "Mobil uygulama" : "Ic arac"} (${stack}) web SEO puanlamasina dahil edilmedi.`
            : `${appRole === "mobile-native" ? "Native mobile app" : "Internal tool"} (${stack}) skipped from web SEO scoring.`,
          fix: tr
            ? "Web SEO ve AI gorunurluk denetimi icin yalniz halka acik pazarlama/web uygulamalarini hedefle."
            : "Target public marketing/web apps for web SEO and AI search visibility scoring.",
        },
      ],
    };
  }

  if (appRole === "private-portal") {
    const hasRobotsNoindex =
      /robots\s*:\s*\{[\s\S]{0,160}\bindex\s*:\s*false/i.test(combinedMetaSource) ||
      /<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(combinedMetaSource) ||
      /disallow\s*:\s*\/(?:\s|$)/i.test(robotsContent);
    const portalFindings = hasRobotsNoindex
      ? []
      : [
          {
            severity: "medium",
            file: layoutPath || htmlPath || root,
            issue: tr
              ? "Ozel/girisli panel tespit edildi ancak noindex veya robots.txt Disallow: / gorulmedi."
              : "Private portal detected without explicit noindex metadata or robots.txt Disallow: /.",
            fix: tr
              ? "Arama motorlarina ve AI botlarina sizmamasi icin layout metadata icine robots: { index: false, follow: false } ekle."
              : "Add robots: { index: false, follow: false } in root layout metadata or Disallow: / in robots.txt.",
          },
        ];
    return {
      mode: "project",
      projectDir: root,
      name: pkg.name || root.split("/").pop(),
      stack,
      appRole,
      seoApplicable: false,
      privacyProtected: hasRobotsNoindex,
      routeCount,
      score: null,
      categories: null,
      filesChecked: rootFiles.length,
      ...files,
      entryFile: htmlPath || layoutPath || null,
      webmaster,
      findings: portalFindings,
    };
  }

  let crawlerPts = 0;
  let readabilityPts = 0;
  let schemaPts = 0;
  let technicalPts = 0;
  let aiNativePts = 0;
  let citabilityPts = 0;
  const findings = [];

  // 1. AI Crawler Access (20 pts)
  if (files.robotsFile) {
    if (bots && Object.values(bots).some((v) => v === "blocked")) {
      const blocked = Object.entries(bots)
        .filter(([, v]) => v === "blocked")
        .map(([b]) => b);
      findings.push({
        severity: "high",
        file: files.robotsFile,
        issue: tr
          ? `robots.txt icinde engelli AI botlari var: ${blocked.join(", ")}`
          : `Blocked AI crawlers in robots.txt: ${blocked.join(", ")}`,
        fix: tr
          ? "OAI-SearchBot, PerplexityBot ve Claude-SearchBot icin Allow: / ekle."
          : "Add Allow: / for OAI-SearchBot, PerplexityBot, and Claude-SearchBot.",
        snippetKey: "robots.txt",
      });
    } else {
      crawlerPts = 20;
    }
  } else {
    findings.push({
      severity: "high",
      file: join(root, "public", "robots.txt"),
      issue: tr ? "robots.txt bulunamadi." : "Missing robots.txt (or app/robots.ts).",
      fix: tr
        ? "AI arama botlari icin public/robots.txt (veya app/robots.txt/route.ts) olustur."
        : "Create public/robots.txt (or app/robots.txt/route.ts) allowing AI search bots.",
      snippetKey: "robots.txt",
    });
  }

  // 2. Readability / SSR (20 pts)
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
    if (htmlReport?.title) technicalPts += 5;
    if (htmlReport?.description) technicalPts += 5;
  } else if (htmlReport) {
    if (htmlReport.ssrReadable) readabilityPts = 20;
    else {
      findings.push({
        severity: "high",
        file: htmlPath,
        issue: tr ? `Ham HTML icinde sadece ${htmlReport.wordCount} kelime var.` : `Raw HTML only has ${htmlReport.wordCount} words.`,
        fix: tr ? "Ana baslik ve aciklama metnini dogrudan HTML icine koy." : "Include primary headings and copy directly in HTML.",
      });
    }
    if (htmlReport.title) technicalPts += 5;
    else findings.push({ severity: "high", file: htmlPath, issue: tr ? "<title> etiketi eksik." : "Missing <title> tag.", fix: tr ? "<title> ekle." : "Add a <title> tag." });
    if (htmlReport.description) technicalPts += 5;
    else findings.push({ severity: "medium", file: htmlPath, issue: tr ? "meta description eksik." : "Missing meta description.", fix: tr ? '<meta name="description"> ekle.' : 'Add <meta name="description">.' });
    if (htmlReport.ogTitle || htmlReport.ogImage || files.opengraphFile) technicalPts += 5;
    else findings.push({ severity: "low", file: htmlPath, issue: tr ? "Open Graph (og:title/og:image) eksik." : "Missing Open Graph image/title tags.", fix: tr ? "og:title ve og:image ekle." : "Add og:title and og:image tags." });
  } else if (layoutPath) {
    readabilityPts = 20;
    const hasMeta = /export\s+const\s+metadata|generateMetadata/.test(layoutContent);
    if (hasMeta) technicalPts += 10;
    else {
      findings.push({
        severity: "high",
        file: layoutPath,
        issue: tr ? "layout dosyasinda Next.js metadata exportu yok." : "No metadata export found in root layout.",
        fix: tr ? "export const metadata: Metadata = { title, description } ekle." : "Export metadata ({ title, description }) in root layout.",
      });
    }
    if (files.opengraphFile || /openGraph/i.test(layoutContent)) technicalPts += 5;
    else {
      findings.push({
        severity: "low",
        file: layoutPath,
        issue: tr ? "Open Graph gorseli (opengraph-image.tsx veya openGraph.images) eksik." : "Missing opengraph-image.tsx or openGraph metadata.",
        fix: tr ? "app/opengraph-image.tsx ekle." : "Add app/opengraph-image.tsx or openGraph metadata.",
      });
    }
  }

  // 3. Schema / JSON-LD (15 pts)
  const hasJsonLd = htmlReport
    ? htmlReport.jsonLdTypes.length > 0 && !htmlReport.jsonLdTypes.includes("INVALID_JSON")
    : /application\/ld\+json/.test(layoutContent) || hasPatternInCode(codeDirs, /application\/ld\+json/);
  const hasSameAs = htmlReport
    ? Boolean(htmlReport.hasSameAs)
    : /sameAs/.test(layoutContent) || hasPatternInCode(codeDirs, /sameAs/);

  if (hasJsonLd) {
    schemaPts += 10;
    if (hasSameAs) schemaPts += 5;
    else {
      findings.push({
        severity: "low",
        file: htmlPath || layoutPath || root,
        issue: tr ? "JSON-LD icinde sameAs baglantilari tespit edilmedi." : "No sameAs links detected in JSON-LD.",
        fix: tr ? "X, GitHub ve resmi sosyal hesaplari sameAs dizisine ekle." : "Add verified X, GitHub, and LinkedIn URLs to sameAs.",
      });
    }
  } else {
    findings.push({
      severity: "medium",
      file: htmlPath || layoutPath || root,
      issue: tr ? "JSON-LD schema bulunamadi." : "Missing JSON-LD structured data.",
      fix: tr ? "Organization veya SoftwareApplication JSON-LD ekle." : "Add Organization or SoftwareApplication JSON-LD.",
      snippetKey: "json-ld.html",
    });
  }

  // 4. Sitemap completes Technical Basics (+5 -> 20 pts)
  if (files.sitemapFile) {
    technicalPts += 5;
  } else {
    findings.push({
      severity: "medium",
      file: join(root, "public", "sitemap.xml"),
      issue: tr ? "sitemap.xml (veya app/sitemap.ts) bulunamadi." : "Missing sitemap.xml (or app/sitemap.ts).",
      fix: tr ? "Arama motorlari icin sitemap.xml ekle." : "Add sitemap.xml at site root or app/sitemap.ts.",
      snippetKey: "sitemap.xml",
    });
  }

  // 5. AI-Native Discovery (15 pts)
  if (files.llmsFile) aiNativePts += 7;
  else {
    findings.push({
      severity: "low",
      file: join(root, "public", "llms.txt"),
      issue: tr ? "/llms.txt dosyasi eksik." : "Missing /llms.txt for AI agent discovery.",
      fix: tr ? "Urun ve sayfa ozetini iceren public/llms.txt ekle." : "Add public/llms.txt summarizing your site for LLMs.",
      snippetKey: "llms.txt",
    });
  }
  if (files.llmsFullFile) aiNativePts += 4;
  else {
    findings.push({
      severity: "low",
      file: join(root, "public", "llms-full.txt"),
      issue: tr ? "/llms-full.txt dosyasi eksik." : "Missing /llms-full.txt expanded AI context.",
      fix: tr ? "Detayli urun ve dokumantasyon icerigi icin public/llms-full.txt ekle." : "Add public/llms-full.txt with expanded Markdown context.",
      snippetKey: "llms-full.txt",
    });
  }
  if (files.agentCardFile) aiNativePts += 4;
  else {
    findings.push({
      severity: "low",
      file: join(root, "public", ".well-known", "agent-card.json"),
      issue: tr ? "/.well-known/agent-card.json eksik." : "Missing /.well-known/agent-card.json agent discovery card.",
      fix: tr ? "Ajan kesfi icin public/.well-known/agent-card.json ekle." : "Add public/.well-known/agent-card.json for AI agent discovery.",
      snippetKey: "agent-card.json",
    });
  }

  // 6. Citability & Webmaster Readiness (10 pts)
  const hasFaqOrList = htmlReport
    ? htmlReport.questionHeadings > 0 || htmlReport.listOrTableCount > 0
    : hasPatternInCode(codeDirs, /FAQPage|application\/ld\+json|<table\b/i);
  if (hasFaqOrList) citabilityPts += 5;
  if (webmaster.bing || webmaster.yandex || webmaster.google || webmaster.indexNow) citabilityPts += 5;

  const score = Math.min(
    100,
    crawlerPts + readabilityPts + schemaPts + technicalPts + aiNativePts + citabilityPts
  );

  const zeroCostStack = {
    searchConsole: {
      ready: webmaster.google,
      role: "Clicks, rankings, AI Overviews & AI Mode impressions",
      url: "https://search.google.com/search-console",
    },
    bingWebmaster: {
      ready: webmaster.bing,
      role: "IndexNow & AI Performance (pages Copilot cites)",
      url: "https://www.bing.com/webmasters",
    },
    clarity: {
      ready: analytics.clarity,
      role: "Session replays, heatmaps & AI bot visit tracking",
      url: "https://clarity.microsoft.com",
    },
    ga4: {
      ready: analytics.ga4,
      role: "Lead-generating pages & AI Assistant referral channel",
      url: "https://analytics.google.com",
    },
    pageSpeed: {
      ready: null,
      role: "Core Web Vitals & load bottlenecks (or `geo-check vitals`)",
      url: "https://pagespeed.web.dev",
    },
    richResults: {
      ready: schemaPts === 15,
      role: "JSON-LD markup validation (or `geo-check schema`)",
      url: "https://search.google.com/test/rich-results",
    },
    googleBusinessProfile: {
      ready: null,
      role: "Google Maps & local results (or `geo-check maps`)",
      url: "https://business.google.com",
    },
    googleTrends: {
      ready: null,
      role: "Rising topics & seasonal demand peaks",
      url: "https://trends.google.com",
    },
    keywordPlanner: {
      ready: null,
      role: "First-party search volumes (or `geo-check keywords`)",
      url: "https://ads.google.com/home/tools/keyword-planner/",
    },
    geoCheck: {
      ready: score >= 85,
      role: "Zero-dep CLI & 19-tool MCP for AI bots, llms.txt, competitor compare & tiered links",
      url: "https://github.com/DevBruceWayne/geo-check",
    },
  };

  return {
    mode: "project",
    projectDir: root,
    name: pkg.name || root.split("/").pop(),
    stack,
    appRole,
    seoApplicable,
    routeCount,
    score,
    categories: {
      crawlers: { score: crawlerPts, max: 20 },
      readability: { score: readabilityPts, max: 20 },
      schema: { score: schemaPts, max: 15 },
      technical: { score: technicalPts, max: 20 },
      aiNative: { score: aiNativePts, max: 15 },
      citability: { score: citabilityPts, max: 10 },
    },
    filesChecked: rootFiles.length,
    ...files,
    entryFile: htmlPath || layoutPath || null,
    webmaster,
    analytics,
    zeroCostStack,
    findings,
  };
}

/**
 * Safely apply missing SEO & AI-native discovery files into a local project.
 * Never overwrites existing files or App Router route.ts equivalents unless force=true.
 * @param {string} projectDir
 * @param {{ siteUrl?: string, force?: boolean, withAgentCard?: boolean, withIndexNowKey?: boolean }} opts
 */
export function applyProjectFixes(projectDir, opts = {}) {
  const root = resolve(projectDir);
  const existing = detectProjectFiles(root);
  const proj = auditLocalProject(root);
  const targetDir = existsSync(join(root, "public")) ? join(root, "public") : root;
  mkdirSync(targetDir, { recursive: true });

  const siteUrl = opts.siteUrl || "https://example.com";
  const generated = generateFixes({
    url: siteUrl,
    html: { title: proj.name || "Site", description: `${proj.name || "Site"} official website.` },
  });

  const plan = [
    { key: "robots.txt", dest: join(targetDir, "robots.txt"), exists: Boolean(existing.robotsFile) },
    { key: "sitemap.xml", dest: join(targetDir, "sitemap.xml"), exists: Boolean(existing.sitemapFile) },
    { key: "llms.txt", dest: join(targetDir, "llms.txt"), exists: Boolean(existing.llmsFile) },
    { key: "llms-full.txt", dest: join(targetDir, "llms-full.txt"), exists: Boolean(existing.llmsFullFile) },
  ];

  if (opts.withAgentCard !== false) {
    plan.push({
      key: "agent-card.json",
      dest: join(targetDir, ".well-known", "agent-card.json"),
      exists: Boolean(existing.agentCardFile),
    });
  }

  const created = [];
  const skipped = [];
  for (const item of plan) {
    if ((item.exists || existsSync(item.dest)) && !opts.force) {
      skipped.push(item.dest);
    } else {
      mkdirSync(dirname(item.dest), { recursive: true });
      writeFileSync(item.dest, generated[item.key], "utf8");
      created.push(item.dest);
    }
  }

  let indexNowKey = null;
  if (opts.withIndexNowKey) {
    indexNowKey = generateIndexNowKey();
    const keyPath = join(targetDir, `${indexNowKey}.txt`);
    writeFileSync(keyPath, `${indexNowKey}\n`, "utf8");
    created.push(keyPath);
  }

  return { targetDir, created, skipped, indexNowKey };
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
  pkg.scripts["geo:audit"] = "geo-check project . --html ./geo-audit-report.html";
  writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");
  return true;
}
