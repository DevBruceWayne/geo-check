import assert from "node:assert/strict";
import test from "node:test";
import {
  generateFixes,
  generateIndexNowKey,
  generateLocalPack,
  generateVisibilityPlaybook,
} from "../src/generators.js";
import { formatMarkdownReport, renderHtmlAuditReport } from "../src/report.js";

test("generateFixes emits AI-native discovery artifacts including agent-card.json", () => {
  const fixes = generateFixes({
    url: "https://example.com/",
    html: { title: "Example App", description: "Fast SaaS" },
  });
  assert.ok(fixes["robots.txt"].includes("OAI-SearchBot"));
  assert.ok(fixes["robots.txt"].includes("Claude-SearchBot"));
  assert.ok(fixes["sitemap.xml"].includes("https://example.com/"));
  assert.ok(fixes["llms.txt"].includes("Example App"));
  assert.ok(fixes["llms-full.txt"].includes("Full AI Context"));
  const card = JSON.parse(fixes["agent-card.json"]);
  assert.equal(card.name, "Example App");
  assert.equal(card.documentationUrl, "https://example.com/llms.txt");
  assert.ok(fixes["json-ld.html"].includes("application/ld+json"));
  assert.equal(generateIndexNowKey().length, 32);
});

test("generateLocalPack and generateVisibilityPlaybook include all major platforms", () => {
  const local = generateLocalPack(
    { url: "https://example.com/" },
    { name: "Cafe Demo", city: "Istanbul", phone: "+90-212-000-0000" }
  );
  assert.ok(local["local-business.html"].includes("LocalBusiness"));
  assert.ok(local["maps-checklist.md"].includes("Google Business Profile"));
  assert.ok(local["maps-checklist.md"].includes("Bing Places"));
  assert.ok(local["maps-checklist.md"].includes("Yandex Business"));

  const pb = generateVisibilityPlaybook({ name: "Demo", siteUrl: "https://demo.dev", stack: "Next.js" });
  assert.ok(pb.includes("Google Search Console"));
  assert.ok(pb.includes("Bing Webmaster Tools"));
  assert.ok(pb.includes("Yandex Webmaster"));
  assert.ok(pb.includes("IndexNow"));
  assert.ok(pb.includes("Claude Code"));
  assert.ok(pb.includes("Codex"));
  for (const skillName of ["fatih", "alparslan", "bilge", "piri", "ulak", "gozcu"]) {
    assert.ok(pb.includes(skillName), `Playbook missing skill reference: ${skillName}`);
  }
});

test("renderHtmlAuditReport renders cream editorial 6-category report with copy snippets and print styles", () => {
  const sample = {
    mode: "project",
    name: "sample-saas",
    projectDir: "/tmp/sample-saas",
    stack: "Vite Client-Side SPA",
    score: 25,
    categories: {
      crawlers: { score: 0, max: 20 },
      readability: { score: 0, max: 20 },
      schema: { score: 0, max: 15 },
      technical: { score: 15, max: 20 },
      aiNative: { score: 5, max: 15 },
      citability: { score: 5, max: 10 },
    },
    robotsFile: null,
    sitemapFile: "/tmp/sample-saas/public/sitemap.xml",
    llmsFile: null,
    llmsFullFile: null,
    agentCardFile: null,
    webmaster: { bing: true, yandex: false, google: false, indexNow: false },
    findings: [
      {
        severity: "high",
        file: "public/robots.txt",
        issue: "Missing robots.txt",
        fix: "Create robots.txt",
        snippetKey: "robots.txt",
      },
    ],
  };

  const html = renderHtmlAuditReport(sample, "en");
  assert.ok(html.includes("#F4F0E8"));
  assert.ok(html.includes("25/100"));
  assert.ok(html.includes("AI-Native Discovery"));
  assert.ok(html.includes("Citability"));
  assert.ok(html.includes("copySnip("));
  assert.ok(html.includes("@media print"));
  assert.ok(html.includes("✓ Bing"));
});

test("formatMarkdownReport includes 6-category table", () => {
  const md = formatMarkdownReport(
    {
      url: "https://example.com/",
      platforms: ["Next.js"],
      pageStatus: 200,
      aiFetchStatus: 200,
      perplexityFetchStatus: 200,
      claudeFetchStatus: 200,
      sitemapStatus: 200,
      llmsTxtStatus: 200,
      llmsFullTxtStatus: 200,
      agentCardStatus: 200,
      score: 100,
      robots: { bots: { "OAI-SearchBot": "allowed" } },
      html: {
        wordCount: 150,
        ssrReadable: true,
        jsonLdTypes: ["Organization"],
        hasSameAs: true,
        title: "Ex",
        description: "Desc",
        canonical: "https://example.com/",
        ogTitle: "Ex",
        questionHeadings: 1,
        listOrTableCount: 1,
        imgCount: 0,
        imgsWithAlt: 0,
      },
      fixes: [],
    },
    "en"
  );
  assert.ok(md.includes("**100/100**"));
  assert.ok(md.includes("AI-Native Discovery | 15/15"));
  assert.ok(md.includes("Citability | 10/10"));
});

test("renderHtmlAuditReport renders Turkish live URL audit cleanly", () => {
  const html = renderHtmlAuditReport(
    {
      url: "https://example.com/",
      platforms: ["Static / Custom HTML"],
      score: 83,
      pageStatus: 200,
      aiFetchStatus: 200,
      perplexityFetchStatus: 200,
      claudeFetchStatus: 200,
      robots: { found: true },
      sitemapStatus: 200,
      llmsTxtStatus: 200,
      llmsFullTxtStatus: 404,
      agentCardStatus: 404,
      fixes: ["Missing /llms-full.txt"],
    },
    "tr"
  );
  assert.ok(html.includes('lang="tr"'));
  assert.ok(html.includes("83/100"));
  assert.ok(html.includes("NOT A"));
  assert.ok(html.includes("CANLI URL DENETİMİ"));
  assert.ok(html.includes("Tespitler &amp; Hazır Çözümler") || html.includes("Tespitler & Hazır Çözümler"));
});
