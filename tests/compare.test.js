import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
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
import { generateCitationPromptPack, generateFrameworkFixes } from "../src/generators.js";
import { VERSION } from "../src/version.js";

function sampleAudit(url, overrides = {}) {
  return {
    url,
    platforms: ["Static / Custom HTML"],
    score: 100,
    aiFetchStatus: 200,
    perplexityFetchStatus: 200,
    claudeFetchStatus: 200,
    sitemapStatus: 200,
    llmsTxtStatus: 200,
    llmsFullTxtStatus: 200,
    agentCardStatus: 200,
    robots: { found: true, bots: { "OAI-SearchBot": "allowed" } },
    categories: {
      crawlers: { score: 20, max: 20 },
      readability: { score: 20, max: 20 },
      schema: { score: 15, max: 15 },
      technical: { score: 20, max: 20 },
      aiNative: { score: 15, max: 15 },
      citability: { score: 10, max: 10 },
    },
    html: {
      ssrReadable: true,
      noindex: false,
      ogTitle: "Demo",
      jsonLdTypes: ["Organization"],
      hasSameAs: true,
      questionHeadings: 1,
      listOrTableCount: 1,
      imgCount: 1,
      imgsWithAlt: 1,
    },
    ...overrides,
  };
}

test("compareAudits computes delta, gaps, advantages, Markdown, and editorial HTML report", () => {
  const primary = sampleAudit("https://mine.example", {
    score: 85,
    llmsTxtStatus: 404,
    llmsFullTxtStatus: 404,
    agentCardStatus: 404,
    categories: {
      crawlers: { score: 20, max: 20 },
      readability: { score: 20, max: 20 },
      schema: { score: 15, max: 15 },
      technical: { score: 20, max: 20 },
      aiNative: { score: 0, max: 15 },
      citability: { score: 10, max: 10 },
    },
  });
  const competitor = sampleAudit("https://rival.example", {
    score: 95,
    html: { ...sampleAudit("x").html, hasSameAs: false },
    categories: {
      crawlers: { score: 20, max: 20 },
      readability: { score: 20, max: 20 },
      schema: { score: 10, max: 15 },
      technical: { score: 20, max: 20 },
      aiNative: { score: 15, max: 15 },
      citability: { score: 10, max: 10 },
    },
  });

  const cmp = compareAudits(primary, competitor, "en");
  assert.equal(cmp.delta, -10);
  assert.equal(cmp.winner, "competitor");
  assert.ok(cmp.gaps.some((g) => g.id === "llms-txt"));
  assert.ok(cmp.advantages.some((a) => a.id === "same-as"));

  const md = formatCompareMarkdown(cmp, "en");
  assert.ok(md.includes("https://mine.example"));
  assert.ok(md.includes("Where Competitor Leads"));

  const html = renderHtmlCompareReport(cmp, "en");
  assert.ok(html.includes("#F4F0E8"));
  assert.ok(html.includes(`GEO-CHECK V${VERSION}`));
  assert.ok(html.includes("GAP"));
  assert.ok(html.includes("WIN"));
});

test("generateFrameworkFixes supports static, next, and astro", () => {
  const nextFiles = generateFrameworkFixes(
    { url: "https://demo.dev/", html: { title: "Demo", description: "Fast demo" } },
    "next"
  );
  assert.ok(nextFiles["app/robots.ts"].includes("OAI-SearchBot"));
  assert.ok(nextFiles["app/sitemap.ts"].includes("https://demo.dev/"));
  assert.ok(nextFiles["app/llms.txt/route.ts"].includes("Content-Type"));
  assert.ok(nextFiles["app/.well-known/agent-card.json/route.ts"].includes("Response.json"));
  assert.ok(nextFiles["components/JsonLd.tsx"].includes("application/ld+json"));

  const astroFiles = generateFrameworkFixes(
    { url: "https://demo.dev/", html: { title: "Demo", description: "Fast demo" } },
    "astro"
  );
  assert.ok(astroFiles["src/components/JsonLd.astro"].includes("set:html"));
  assert.ok(astroFiles["astro.sitemap-snippet.mjs"].includes("@astrojs/sitemap"));

  assert.throws(
    () => generateFrameworkFixes({ url: "https://demo.dev/" }, "unknown"),
    /Unsupported framework/
  );
});

test("generateCitationPromptPack emits 8 prompts in EN and TR", () => {
  const en = generateCitationPromptPack({ brand: "geo-check", category: "AI SEO CLI", lang: "en" });
  assert.equal(en.prompts.length, 8);
  assert.equal(en.engines.length, 4);
  assert.ok(en.prompts.some((p) => p.prompt.includes("geo-check")));

  const tr = generateCitationPromptPack({ brand: "geo-check", category: "AI SEO CLI", lang: "tr" });
  assert.equal(tr.prompts.length, 8);
  assert.ok(tr.rubric.includes("0-3"));
});

test("loadGeoConfig and snapshot history diff work cleanly", () => {
  const dir = mkdtempSync(join(tmpdir(), "geo-cfg-"));
  try {
    assert.equal(loadGeoConfig(dir), null);
    writeFileSync(join(dir, "geo-check.config.json"), JSON.stringify({ minScore: 90, lang: "tr" }));
    const cfg = loadGeoConfig(dir);
    assert.equal(cfg.minScore, 90);
    assert.equal(cfg.lang, "tr");

    saveAuditSnapshot(dir, {
      url: "https://example.com/",
      score: 70,
      categories: { crawlers: { score: 10 }, aiNative: { score: 0 } },
    });
    const diff = diffWithLastSnapshot(dir, {
      url: "https://example.com/",
      score: 85,
      categories: { crawlers: { score: 20 }, aiNative: { score: 5 } },
    });
    assert.equal(diff.hasPrevious, true);
    assert.equal(diff.delta, 15);
    assert.equal(diff.categoryDeltas.crawlers, 10);
    assert.equal(diff.categoryDeltas.aiNative, 5);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
