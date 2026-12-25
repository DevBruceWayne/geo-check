import assert from "node:assert/strict";
import test from "node:test";
import { analyzeHtml, parseRobotsTxt, scoreAudit } from "../src/audit.js";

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

test("analyzeHtml distinguishes SSR pages from empty JS SPA shells", () => {
  const spa = `<html><head><title>App</title></head><body><div id="root"></div><script src="app.js"></script></body></html>`;
  const spaRes = analyzeHtml(spa);
  assert.equal(spaRes.ssrReadable, false);

  const words = Array.from({ length: 45 }, (_, i) => `word${i}`).join(" ");
  const ssr = `<html><head><title>Site</title><meta name="description" content="Desc"><link rel="canonical" href="https://a.com"><script type="application/ld+json">{"@type":"Organization","sameAs":["https://x.com/DevBruceWayne"]}</script></head><body><h1>Baslik</h1><p>${words}</p></body></html>`;
  const ssrRes = analyzeHtml(ssr);
  assert.equal(ssrRes.ssrReadable, true);
  assert.deepEqual(ssrRes.jsonLdTypes, ["Organization"]);
  assert.equal(ssrRes.hasSameAs, true);
});

test("scoreAudit gives 100/100 for fully compliant SEO & GEO site", () => {
  const report = {
    aiFetchStatus: 200,
    sitemapStatus: 200,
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
  const scored = scoreAudit(report);
  assert.equal(scored.score, 100);
  assert.equal(scored.fixes.length, 0);
});
