import assert from "node:assert/strict";
import test from "node:test";
import {
  AI_BOTS,
  analyzeHtml,
  detectPlatform,
  discoverInternalUrls,
  parseRobotsTxt,
  scoreAudit,
} from "../src/audit.js";

test("AI_BOTS includes 10 core search and AI crawlers", () => {
  assert.equal(AI_BOTS.length, 10);
  for (const bot of ["OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Claude-SearchBot", "Bingbot", "Googlebot"]) {
    assert.ok(AI_BOTS.includes(bot));
  }
});

test("parseRobotsTxt detects blocked AI bots and allowed search bots", () => {
  const robots = `
User-agent: GPTBot
Disallow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: Claude-SearchBot
Allow: /
`;
  const res = parseRobotsTxt(robots);
  assert.equal(res.GPTBot, "blocked");
  assert.equal(res["OAI-SearchBot"], "allowed");
  assert.equal(res["Claude-SearchBot"], "allowed");
  assert.equal(res.PerplexityBot, "allowed");
});

test("detectPlatform identifies Cloudflare, Next.js, WordPress, Shopify, and SPAs", () => {
  assert.deepEqual(detectPlatform('<div id="root"></div><script src="/main.js"></script>', { server: "cloudflare" }), [
    "Cloudflare",
    "Client-Side SPA",
  ]);
  assert.deepEqual(detectPlatform('<script id="__NEXT_DATA__">{}</script>', {}), ["Next.js"]);
  assert.deepEqual(detectPlatform('<link href="/wp-content/themes/x/style.css">', {}), ["WordPress"]);
  assert.deepEqual(detectPlatform('<script src="https://cdn.shopify.com/app.js"></script>', {}), ["Shopify"]);
});

test("analyzeHtml extracts SSR, OG, Twitter card, citability, and JSON-LD", () => {
  const spa = `<html><head><title>App</title></head><body><div id="root"></div><script src="app.js"></script></body></html>`;
  const spaRes = analyzeHtml(spa);
  assert.equal(spaRes.ssrReadable, false);

  const words = Array.from({ length: 45 }, (_, i) => `word${i}`).join(" ");
  const ssr = `<html><head><title>Site</title><meta name="description" content="Desc"><link rel="canonical" href="https://a.com"><meta property="og:title" content="OG"><meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">{"@type":"Organization","sameAs":["https://x.com/DevBruceWayne"]}</script></head><body><h1>Title</h1><h2>How does it work?</h2><ul><li>One</li></ul><img src="a.png" alt="Diagram"><p>${words}</p></body></html>`;
  const ssrRes = analyzeHtml(ssr);
  assert.equal(ssrRes.ssrReadable, true);
  assert.deepEqual(ssrRes.jsonLdTypes, ["Organization"]);
  assert.equal(ssrRes.hasSameAs, true);
  assert.equal(ssrRes.ogTitle, "OG");
  assert.equal(ssrRes.twitterCard, "summary_large_image");
  assert.equal(ssrRes.questionHeadings, 1);
  assert.equal(ssrRes.listOrTableCount, 1);
  assert.equal(ssrRes.imgsWithAlt, 1);
});

test("scoreAudit returns 100/100 across 6 categories for compliant site", () => {
  const report = {
    platforms: ["Static / Custom HTML"],
    aiFetchStatus: 200,
    perplexityFetchStatus: 200,
    claudeFetchStatus: 200,
    sitemapStatus: 200,
    llmsTxtStatus: 200,
    llmsFullTxtStatus: 200,
    agentCardStatus: 200,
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
      ogTitle: "Demo",
      noindex: false,
      ssrReadable: true,
      wordCount: 120,
      jsonLdTypes: ["Organization"],
      hasSameAs: true,
      questionHeadings: 1,
      listOrTableCount: 1,
      imgCount: 2,
      imgsWithAlt: 2,
    },
  };
  const scored = scoreAudit(report, "en");
  assert.equal(scored.score, 100);
  assert.equal(scored.categories.crawlers.score, 20);
  assert.equal(scored.categories.readability.score, 20);
  assert.equal(scored.categories.schema.score, 15);
  assert.equal(scored.categories.technical.score, 20);
  assert.equal(scored.categories.aiNative.score, 15);
  assert.equal(scored.categories.citability.score, 10);
  assert.equal(scored.fixes.length, 0);
});

test("scoreAudit flags blocked bots, WAF 403, missing AI-native files, and low alt ratio", () => {
  const report = {
    platforms: ["Cloudflare", "Client-Side SPA"],
    aiFetchStatus: 403,
    perplexityFetchStatus: 200,
    claudeFetchStatus: 403,
    sitemapStatus: 404,
    llmsTxtStatus: 404,
    llmsFullTxtStatus: 404,
    agentCardStatus: 404,
    robots: {
      bots: {
        "OAI-SearchBot": "blocked",
        PerplexityBot: "allowed",
        "Claude-SearchBot": "allowed",
        Googlebot: "allowed",
      },
    },
    html: {
      title: "",
      description: "",
      canonical: "",
      noindex: false,
      ssrReadable: false,
      wordCount: 5,
      jsonLdTypes: [],
      hasSameAs: false,
      questionHeadings: 0,
      listOrTableCount: 0,
      imgCount: 5,
      imgsWithAlt: 1,
    },
  };
  const scored = scoreAudit(report, "en");
  assert.equal(scored.score, 0);
  assert.ok(scored.fixes.some((f) => f.includes("Cloudflare")));
  assert.ok(scored.fixes.some((f) => f.includes("SPA")));
  assert.ok(scored.fixes.some((f) => f.includes("llms.txt")));
  assert.ok(scored.fixes.some((f) => f.includes("agent-card.json")));
});

test("discoverInternalUrls extracts same-origin page links and ignores assets", () => {
  const html =
    '<a href="/pricing">Pricing</a><a href="/logo.png">Img</a><a href="https://other.com/x">Out</a><a href="/about">About</a><a href="mailto:hi@a.com">Mail</a>';
  const urls = discoverInternalUrls(html, "https://mysite.com/", 5);
  assert.deepEqual(urls, ["https://mysite.com/pricing", "https://mysite.com/about"]);
});
