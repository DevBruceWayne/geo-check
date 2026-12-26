import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  DIRECTORY_CATALOG,
  findBrokenOutboundLinks,
  verifyBacklinkMentions,
} from "../src/backlinks.js";
import {
  detectBlogCannibalization,
  extractProjectProfile,
  suggestInternalLinks,
} from "../src/blog.js";
import { crawlSite, formatCrawlMarkdown, renderHtmlCrawlReport } from "../src/crawl.js";
import { handleMcpMessage } from "../src/mcp.js";
import { formatSchemaMarkdown, validateSchemaEntities } from "../src/schema.js";

function mockResponse(status, body = "", headers = {}) {
  const map = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: (k) => map[String(k).toLowerCase()] ?? null },
    text: async () => body,
  };
}

test("crawlSite detects broken links, redirect chains, duplicates, noindex, and canonical mismatches", async () => {
  const pages = {
    "https://demo.test/": mockResponse(
      200,
      `<html><head><title>Home</title><meta name="description" content="Main desc" /><link rel="canonical" href="https://demo.test/" /></head>
       <body><p>${"word ".repeat(180)}</p>
       <a href="/dup-a">A</a><a href="/dup-b">B</a><a href="/chain">Chain</a><a href="/missing">Missing</a><a href="/hidden">Hidden</a><a href="/wrong-canon">Canon</a>
       </body></html>`,
      { "content-type": "text/html" }
    ),
    "https://demo.test/dup-a": mockResponse(
      200,
      `<html><head><title>Same Title</title><meta name="description" content="Same Desc" /></head><body><p>short</p></body></html>`,
      { "content-type": "text/html" }
    ),
    "https://demo.test/dup-b": mockResponse(
      200,
      `<html><head><title>Same Title</title><meta name="description" content="Same Desc" /></head><body><p>short</p></body></html>`,
      { "content-type": "text/html" }
    ),
    "https://demo.test/chain": mockResponse(301, "", { location: "/chain-2" }),
    "https://demo.test/chain-2": mockResponse(302, "", { location: "/chain-final" }),
    "https://demo.test/chain-final": mockResponse(
      200,
      `<html><head><title>Final</title><meta name="description" content="Final Desc" /></head><body><p>done</p></body></html>`,
      { "content-type": "text/html" }
    ),
    "https://demo.test/missing": mockResponse(404, "Not found", { "content-type": "text/html" }),
    "https://demo.test/hidden": mockResponse(
      200,
      `<html><head><title>Hidden</title><meta name="robots" content="noindex" /></head><body><p>secret</p></body></html>`,
      { "content-type": "text/html" }
    ),
    "https://demo.test/wrong-canon": mockResponse(
      200,
      `<html><head><title>Canon</title><link rel="canonical" href="https://demo.test/other" /></head><body><p>text</p></body></html>`,
      { "content-type": "text/html" }
    ),
  };

  const report = await crawlSite("https://demo.test/", {
    maxPages: 20,
    concurrency: 2,
    fetchImpl: async (url) => pages[url] || mockResponse(404, "miss"),
  });

  assert.equal(report.crawledCount, 7);
  assert.equal(report.brokenLinks.length, 1);
  assert.equal(report.brokenLinks[0].targetUrl, "https://demo.test/missing");
  assert.deepEqual(report.brokenLinks[0].sourceUrls, ["https://demo.test/"]);
  assert.equal(report.redirectChains.length, 1);
  assert.equal(report.redirectChains[0].hopCount, 2);
  assert.equal(report.duplicateTitles.length, 1);
  assert.equal(report.duplicateDescriptions.length, 1);
  assert.equal(report.noindexPages.length, 1);
  assert.equal(report.canonicalMismatches.length, 1);
  assert.ok(report.healthScore < 100 && report.healthScore >= 0);

  const md = formatCrawlMarkdown(report);
  const html = renderHtmlCrawlReport(report);
  assert.match(md, /Full-Site SEO Crawl Report/);
  assert.match(html, /Technical SEO Crawl Report/);
});

test("validateSchemaEntities checks @graph entities and flags missing required fields and invalid JSON", async () => {
  const html = `<html><head>
    <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "Organization", "name": "Acme", "url": "https://acme.test", "sameAs": ["https://github.com/acme"] },
          { "@type": "Article", "headline": "Test Post" },
          { "@type": "FAQPage", "mainEntity": [] }
        ]
      }
    </script>
    <script type="application/ld+json">{ bad json </script>
  </head></html>`;

  const report = await validateSchemaEntities(html);
  assert.equal(report.entityCount, 3);
  assert.equal(report.eligibleCount, 1);
  assert.equal(report.invalidBlockCount, 1);

  const article = report.entities.find((e) => e.type === "Article");
  assert.equal(article.eligible, false);
  assert.deepEqual(article.missingRequired, ["author", "datePublished"]);

  const md = formatSchemaMarkdown(report);
  assert.match(md, /Rich Results Schema Audit/);
  assert.match(md, /Article/);
});

test("extractProjectProfile filters boilerplate headings; blog cannibalization and autolink work idempotently", () => {
  const dir = mkdtempSync(join(tmpdir(), "geo-v32-blog-"));
  try {
    const postsDir = join(dir, "posts");
    writeFileSync(
      join(dir, "README.md"),
      `# MyTool\n\n## Quick Start\nfoo\n## Installation\nbar\n## Live Crawler\nbaz\n## Schema Validator\nqux\n`
    );
    const profile = extractProjectProfile(dir);
    assert.equal(profile.features.includes("Quick Start"), false);
    assert.equal(profile.features.includes("Installation"), false);
    assert.ok(profile.features.includes("Live Crawler"));

    mkdirSync(postsDir, { recursive: true });
    writeFileSync(
      join(postsDir, "ai-search-visibility-audit.mdx"),
      `---\ntitle: "AI Search Visibility Audit Guide"\nslug: "ai-search-visibility-audit"\ndatePublished: "2024-01-10"\n---\n# AI Search Visibility Audit Guide\n\nBody text.\n`
    );
    writeFileSync(
      join(postsDir, "ai-search-visibility-checklist.mdx"),
      `---\ntitle: "AI Search Visibility Audit Checklist"\nslug: "ai-search-visibility-checklist"\ndatePublished: "2026-12-01"\n---\n# AI Search Visibility Audit Checklist\n\nBody text.\n`
    );

    const cann = detectBlogCannibalization(postsDir, { staleDays: 180, now: new Date("2026-12-26") });
    assert.equal(cann.filesScanned, 2);
    assert.equal(cann.conflictCount, 1);
    assert.equal(cann.staleCount, 1);

    const firstPass = suggestInternalLinks(postsDir, { apply: true });
    assert.equal(firstPass.suggestionCount, 2);
    assert.equal(firstPass.appliedFiles.length, 2);
    assert.match(readFileSync(join(postsDir, "ai-search-visibility-audit.mdx"), "utf8"), /## Related Guides/);

    const secondPass = suggestInternalLinks(postsDir, { apply: true });
    assert.equal(secondPass.suggestionCount, 0);
    assert.equal(secondPass.appliedFiles.length, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("backlinks module includes Brave Search, finds broken outbound links, and verifies dofollow/nofollow", async () => {
  assert.ok(DIRECTORY_CATALOG.length >= 26);
  assert.ok(DIRECTORY_CATALOG.some((d) => d.url === "https://search.brave.com/submit-url"));

  const brokenRes = await findBrokenOutboundLinks("https://hub.test/list", {
    fetchImpl: async (url) => {
      if (url === "https://hub.test/list") {
        return mockResponse(
          200,
          `<a href="https://alive.test/ok">OK</a><a href="https://dead.test/gone">Dead</a>`,
          { "content-type": "text/html" }
        );
      }
      if (url === "https://alive.test/ok") return mockResponse(200);
      if (url === "https://dead.test/gone") return mockResponse(404);
      return mockResponse(500);
    },
  });
  assert.equal(brokenRes.checkedCount, 2);
  assert.equal(brokenRes.brokenCount, 1);
  assert.equal(brokenRes.brokenLinks[0].url, "https://dead.test/gone");
  assert.match(brokenRes.outreachDraft, /dead\.test\/gone/);

  const verifyRes = await verifyBacklinkMentions(
    "https://www.mysite.dev",
    ["https://dir1.test", "https://dir2.test", "https://dir3.test"],
    {
      fetchImpl: async (url) => {
        if (url === "https://dir1.test") return mockResponse(200, `<a href="https://mysite.dev/tool">MySite</a>`);
        if (url === "https://dir2.test") return mockResponse(200, `<a href="https://mysite.dev" rel="nofollow ugc">MySite</a>`);
        return mockResponse(200, `<a href="https://other.test">Other</a>`);
      },
    }
  );
  assert.equal(verifyRes.checkedCount, 3);
  assert.equal(verifyRes.liveCount, 2);
  assert.equal(verifyRes.dofollowCount, 1);
  assert.equal(verifyRes.results[0].rel, "dofollow");
  assert.equal(verifyRes.results[1].rel, "ugc");
  assert.equal(verifyRes.results[2].live, false);
});

test("MCP exposes geo_crawl_site and geo_validate_schema tools cleanly", async () => {
  const crawlCall = await handleMcpMessage(
    {
      jsonrpc: "2.0",
      id: 21,
      method: "tools/call",
      params: { name: "geo_crawl_site", arguments: { url: "https://demo.test/", maxPages: 5 } },
    },
    {
      crawlSite: async (url) => ({
        startUrl: url,
        origin: "https://demo.test",
        crawledCount: 1,
        maxPages: 5,
        healthScore: 100,
        brokenLinks: [],
        redirectChains: [],
        duplicateTitles: [],
        duplicateDescriptions: [],
        missingTitles: [],
        missingDescriptions: [],
        noindexPages: [],
        canonicalMismatches: [],
        thinPages: [],
        pages: [],
      }),
    }
  );
  const crawlPayload = JSON.parse(crawlCall.result.content[0].text);
  assert.equal(crawlPayload.report.healthScore, 100);

  const schemaCall = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 22,
    method: "tools/call",
    params: {
      name: "geo_validate_schema",
      arguments: {
        target: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "geo-check",
          applicationCategory: "DeveloperApplication",
        }),
      },
    },
  });
  const schemaPayload = JSON.parse(schemaCall.result.content[0].text);
  assert.equal(schemaPayload.report.eligibleCount, 1);
});
