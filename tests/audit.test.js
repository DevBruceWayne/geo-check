import assert from "node:assert/strict";
import test from "node:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  analyzeHtml,
  detectPlatform,
  discoverInternalUrls,
  formatMarkdownReport,
  generateFixes,
  generateLocalPack,
  parseRobotsTxt,
  scoreAudit,
} from "../src/audit.js";
import {
  addAuditScriptToPackageJson,
  applyProjectFixes,
  auditLocalProject,
  discoverMonorepoWebApps,
  generateVisibilityPlaybook,
  renderHtmlAuditReport,
} from "../src/project.js";

test("parseRobotsTxt detects blocked AI bots and allowed search bots", () => {
  const robots = `
User-agent: GPTBot
Disallow: /

User-agent: OAI-SearchBot
Allow: /
`;
  const res = parseRobotsTxt(robots);
  assert.equal(res.GPTBot, "blocked");
  assert.equal(res["OAI-SearchBot"], "allowed");
  assert.equal(res.PerplexityBot, "allowed");
});

test("detectPlatform identifies Cloudflare, Next.js, and Client-Side SPAs", () => {
  assert.deepEqual(detectPlatform('<div id="root"></div><script src="/main.js"></script>', { server: "cloudflare" }), [
    "Cloudflare",
    "Client-Side SPA",
  ]);
  assert.deepEqual(detectPlatform('<script id="__NEXT_DATA__">{}</script>', {}), ["Next.js"]);
});

test("analyzeHtml distinguishes SSR pages from empty JS SPA shells", () => {
  const spa = `<html><head><title>App</title></head><body><div id="root"></div><script src="app.js"></script></body></html>`;
  const spaRes = analyzeHtml(spa);
  assert.equal(spaRes.ssrReadable, false);

  const words = Array.from({ length: 45 }, (_, i) => `word${i}`).join(" ");
  const ssr = `<html><head><title>Site</title><meta name="description" content="Desc"><link rel="canonical" href="https://a.com"><meta property="og:title" content="OG"><script type="application/ld+json">{"@type":"Organization","sameAs":["https://x.com/DevBruceWayne"]}</script></head><body><h1>Baslik</h1><h2>Nasil calisir?</h2><ul><li>1</li></ul><p>${words}</p></body></html>`;
  const ssrRes = analyzeHtml(ssr);
  assert.equal(ssrRes.ssrReadable, true);
  assert.deepEqual(ssrRes.jsonLdTypes, ["Organization"]);
  assert.equal(ssrRes.hasSameAs, true);
  assert.equal(ssrRes.ogTitle, "OG");
  assert.equal(ssrRes.questionHeadings, 1);
  assert.equal(ssrRes.listOrTableCount, 1);
});

test("scoreAudit gives 100/100 for fully compliant SEO & GEO site", () => {
  const report = {
    platforms: ["Static / Custom HTML"],
    aiFetchStatus: 200,
    perplexityFetchStatus: 200,
    sitemapStatus: 200,
    llmsTxtStatus: 200,
    robots: {
      bots: {
        "OAI-SearchBot": "allowed",
        PerplexityBot: "allowed",
        "Claude-SearchBot": "allowed",
        Googlebot: "allowed",
      },
    },
    html: {
      title: "Demo",
      description: "Demo desc",
      canonical: "https://example.com",
      noindex: false,
      ssrReadable: true,
      wordCount: 120,
      jsonLdTypes: ["Organization"],
      hasSameAs: true,
    },
  };
  const scored = scoreAudit(report, "en");
  assert.equal(scored.score, 100);
  assert.equal(scored.fixes.length, 0);
});

test("generateFixes, generateLocalPack, and formatMarkdownReport produce valid outputs", () => {
  const sample = {
    url: "https://example.com/",
    platforms: ["Next.js"],
    pageStatus: 200,
    aiFetchStatus: 200,
    perplexityFetchStatus: 200,
    sitemapStatus: 404,
    llmsTxtStatus: 404,
    score: 85,
    fixes: ["Add sitemap"],
    robots: { bots: { "OAI-SearchBot": "allowed" } },
    html: {
      title: "Example App",
      description: "Fast app",
      wordCount: 90,
      ssrReadable: true,
      jsonLdTypes: [],
    },
  };
  const fixes = generateFixes(sample);
  assert.ok(fixes["robots.txt"].includes("OAI-SearchBot"));
  assert.ok(fixes["sitemap.xml"].includes("https://example.com/"));
  assert.ok(fixes["llms.txt"].includes("Example App"));
  assert.ok(fixes["json-ld.html"].includes("application/ld+json"));

  const md = formatMarkdownReport(sample, "en");
  assert.ok(md.includes("**85/100**"));
  assert.ok(md.includes("Add sitemap"));

  const local = generateLocalPack(sample, { name: "Kafe X", city: "Istanbul", phone: "+90-212-000-0000" });
  assert.ok(local["local-business.html"].includes("LocalBusiness"));
  assert.ok(local["maps-checklist.md"].includes("Google Business Profile"));
  assert.ok(local["maps-checklist.md"].includes("Yandex Business"));
});

test("auditLocalProject scans a codebase and renderHtmlAuditReport generates standalone HTML", () => {
  const dir = mkdtempSync(join(tmpdir(), "geo-proj-"));
  try {
    mkdirSync(join(dir, "public"));
    writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "demo-spa", devDependencies: { vite: "^5.0.0", react: "^18.0.0" } }));
    writeFileSync(join(dir, "index.html"), '<html><head><title>Demo</title></head><body><div id="root"></div></body></html>');
    const proj = auditLocalProject(dir, "en");
    assert.equal(proj.stack, "Vite Client-Side SPA");
    assert.ok(proj.findings.length >= 3);

    const htmlReport = renderHtmlAuditReport(proj, "en");
    assert.ok(htmlReport.includes("Vite Client-Side SPA"));
    assert.ok(htmlReport.includes("AI Crawler Access"));
    assert.ok(htmlReport.includes("copySnip("));
    assert.ok(htmlReport.includes("@media print"));

    const applied = applyProjectFixes(dir, { siteUrl: "https://demo.dev" });
    assert.equal(applied.created.length, 3);
    assert.equal(applied.skipped.length, 0);

    // Re-running without force preserves existing files
    const secondRun = applyProjectFixes(dir, { siteUrl: "https://demo.dev" });
    assert.equal(secondRun.created.length, 0);
    assert.equal(secondRun.skipped.length, 3);

    assert.equal(addAuditScriptToPackageJson(dir), true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("discoverInternalUrls extracts same-origin page links and ignores assets", () => {
  const html = '<a href="/pricing">Pricing</a><a href="/logo.png">Img</a><a href="https://other.com/x">Out</a><a href="/about">About</a>';
  const urls = discoverInternalUrls(html, "https://mysite.com/", 5);
  assert.deepEqual(urls, ["https://mysite.com/pricing", "https://mysite.com/about"]);
});

test("auditLocalProject detects Next.js component JSON-LD, webmaster files, and monorepo sub-apps", () => {
  const dir = mkdtempSync(join(tmpdir(), "geo-mono-"));
  try {
    const webDir = join(dir, "apps", "web");
    mkdirSync(join(webDir, "app"), { recursive: true });
    mkdirSync(join(webDir, "components"), { recursive: true });
    mkdirSync(join(webDir, "public"), { recursive: true });
    writeFileSync(join(webDir, "package.json"), JSON.stringify({ name: "mono-web", dependencies: { next: "15.0.0" } }));
    writeFileSync(join(webDir, "app", "layout.tsx"), "export const metadata = { title: 'Hi' };");
    writeFileSync(join(webDir, "components", "JsonLd.tsx"), '<script type="application/ld+json">{}</script>');
    writeFileSync(join(webDir, "public", "BingSiteAuth.xml"), "<users/>");
    writeFileSync(join(webDir, "public", "yandex_1234abcd.html"), "<html></html>");

    const apps = discoverMonorepoWebApps(dir);
    assert.equal(apps.length, 1);

    const res = auditLocalProject(webDir, "en");
    assert.equal(res.stack, "Next.js");
    assert.equal(res.categories.schema.score, 25);
    assert.equal(res.webmaster.bing, true);
    assert.equal(res.webmaster.yandex, true);

    const pb = generateVisibilityPlaybook({ name: "mono-web", siteUrl: "https://mono.dev" });
    assert.ok(pb.includes("Google Search Console"));
    assert.ok(pb.includes("Bing Webmaster Tools"));
    assert.ok(pb.includes("Yandex Webmaster"));
    assert.ok(pb.includes("https://mono.dev"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
