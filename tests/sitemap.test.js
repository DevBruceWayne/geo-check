import assert from "node:assert/strict";
import test from "node:test";
import { analyzeHtml, scoreAudit } from "../src/audit.js";
import {
  extractRobotsSitemaps,
  parseSitemapXml,
  parseXRobotsTag,
  validateAgentCard,
  validateLlmsTxt,
} from "../src/sitemap.js";

test("parseSitemapXml parses urlset, sitemapindex, and rejects SPA soft-404 HTML", () => {
  const urlset = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://example.com/</loc></url>
  <url><loc>https://example.com/pricing</loc></url>
  <url><loc>https://other.com/external</loc></url>
</urlset>`;
  const parsed = parseSitemapXml(urlset, "https://example.com", "application/xml");
  assert.equal(parsed.valid, true);
  assert.equal(parsed.type, "urlset");
  assert.equal(parsed.count, 3);
  assert.deepEqual(parsed.sameOriginUrls, ["https://example.com/", "https://example.com/pricing"]);

  const indexXml = `<?xml version="1.0"?><sitemapindex><sitemap><loc>https://example.com/sitemap-posts.xml</loc></sitemap></sitemapindex>`;
  const idxParsed = parseSitemapXml(indexXml, "https://example.com", "text/xml");
  assert.equal(idxParsed.valid, true);
  assert.equal(idxParsed.type, "sitemapindex");

  const soft404 = `<!doctype html><html><head><title>App</title></head><body><div id="root"></div></body></html>`;
  const bad = parseSitemapXml(soft404, "https://example.com", "text/html; charset=utf-8");
  assert.equal(bad.valid, false);
  assert.equal(bad.isSoft404Html, true);
});

test("extractRobotsSitemaps extracts unique Sitemap directives", () => {
  const robots = `
User-agent: *
Allow: /
Sitemap: https://example.com/sitemap.xml
sitemap: https://example.com/sitemap-blog.xml # comment
Sitemap: https://example.com/sitemap.xml
`;
  assert.deepEqual(extractRobotsSitemaps(robots), [
    "https://example.com/sitemap.xml",
    "https://example.com/sitemap-blog.xml",
  ]);
});

test("validateLlmsTxt and validateAgentCard accept valid files and reject HTML soft-404s", () => {
  const goodLlms = "# Example App\n\n> Fast CLI tool.\n\n- [Home](https://example.com/)\n";
  assert.equal(validateLlmsTxt(goodLlms, "text/plain").valid, true);
  assert.equal(validateLlmsTxt("<html><body>SPA</body></html>", "text/html").isSoft404Html, true);
  assert.equal(validateLlmsTxt("<html><body>SPA</body></html>", "text/html").valid, false);

  const goodCard = JSON.stringify({
    name: "Example App",
    url: "https://example.com/",
    skills: [{ id: "overview" }],
  });
  const cardRes = validateAgentCard(goodCard, "application/json");
  assert.equal(cardRes.valid, true);
  assert.equal(cardRes.name, "Example App");
  assert.equal(cardRes.skillCount, 1);

  assert.equal(validateAgentCard("<!DOCTYPE html><html></html>", "text/html").isSoft404Html, true);
  assert.equal(validateAgentCard('{"foo":"bar"}', "application/json").valid, false);
});

test("parseXRobotsTag detects global and bot-scoped noindex directives", () => {
  assert.equal(parseXRobotsTag("noindex, nofollow").noindex, true);
  assert.equal(parseXRobotsTag("googlebot: noindex").noindex, true);
  assert.equal(parseXRobotsTag("none").noindex, true);
  assert.equal(parseXRobotsTag("index, follow").noindex, false);
  assert.equal(parseXRobotsTag("").noindex, false);
});

test("analyzeHtml traverses @graph JSON-LD and extracts author, dates, lang, hreflang, and stats", () => {
  const words = Array.from({ length: 45 }, (_, i) => `word${i}`).join(" ");
  const html = `<!doctype html>
<html lang="en">
<head>
  <title>Production App Guide</title>
  <meta name="description" content="A thorough production guide with verified structured data and benchmarks.">
  <link rel="canonical" href="https://example.com/guide">
  <link rel="alternate" hreflang="tr" href="https://example.com/tr/guide">
  <link rel="alternate" hreflang="en" href="https://example.com/guide">
  <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "name": "Example Org",
          "sameAs": ["https://github.com/example"]
        },
        {
          "@type": "Article",
          "headline": "Guide",
          "author": { "@type": "Person", "name": "Bruce" },
          "dateModified": "2026-12-25"
        }
      ]
    }
  </script>
</head>
<body>
  <h1>Guide</h1>
  <p>${words} 99.9% uptime in 2026 saves $500.</p>
</body>
</html>`;
  const res = analyzeHtml(html);
  assert.equal(res.lang, "en");
  assert.equal(res.hreflangCount, 2);
  assert.deepEqual(res.jsonLdTypes, ["Organization", "Article"]);
  assert.equal(res.hasSameAs, true);
  assert.equal(res.hasAuthor, true);
  assert.equal(res.hasDates, true);
  assert.ok(res.statMentions >= 2);
});

test("scoreAudit penalizes X-Robots-Tag noindex and SPA soft-404 responses", () => {
  const scored = scoreAudit(
    {
      url: "https://example.com/",
      platforms: ["Client-Side SPA"],
      aiFetchStatus: 200,
      perplexityFetchStatus: 200,
      claudeFetchStatus: 200,
      xRobotsNoindex: true,
      robots: { found: true, bots: {}, sitemaps: [] },
      sitemapStatus: 200,
      sitemap: { valid: false, isSoft404Html: true },
      llmsTxtStatus: 200,
      llmsValidation: { valid: false, isSoft404Html: true },
      llmsFullTxtStatus: 200,
      llmsFullValidation: { valid: false, isSoft404Html: true },
      agentCardStatus: 200,
      agentCardValidation: { valid: false, isSoft404Html: true },
      html: {
        title: "Hi",
        description: "Short",
        canonical: "https://other.com/",
        lang: "",
        h1Count: 0,
        ssrReadable: true,
        noindex: false,
        wordCount: 100,
        jsonLdTypes: ["Organization"],
        hasSameAs: true,
        questionHeadings: 1,
        listOrTableCount: 1,
        imgCount: 0,
        imgsWithAlt: 0,
      },
    },
    "en"
  );
  assert.equal(scored.categories.readability.score, 0);
  assert.equal(scored.categories.aiNative.score, 0);
  assert.ok(scored.fixes.some((f) => f.includes("X-Robots-Tag")));
  assert.ok(scored.fixes.some((f) => f.includes("soft-404")));
  assert.ok(scored.warnings.some((w) => w.includes("lang")));
  assert.ok(scored.warnings.some((w) => w.includes("<h1>")));
  assert.ok(scored.warnings.some((w) => w.includes("Sitemap:")));
  assert.ok(scored.warnings.some((w) => w.includes("Canonical origin")));
});
