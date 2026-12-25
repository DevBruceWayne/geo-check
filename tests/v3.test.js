import assert from "node:assert/strict";
import test from "node:test";
import { runCitationCheck } from "../src/cite.js";
import { generateFixes, generateFrameworkFixes } from "../src/generators.js";
import { formatSarifReport } from "../src/sarif.js";
import { createDashboardServer } from "../src/server.js";

test("search-only policy blocks training bots while allowing live AI search bots", () => {
  const staticFiles = generateFixes({ url: "https://example.com/" }, { policy: "search-only" });
  assert.ok(staticFiles["robots.txt"].includes("User-agent: OAI-SearchBot\nAllow: /"));
  assert.ok(staticFiles["robots.txt"].includes("User-agent: GPTBot\nDisallow: /"));
  assert.ok(staticFiles["robots.txt"].includes("User-agent: ClaudeBot\nDisallow: /"));
  assert.ok(staticFiles["robots.txt"].includes("User-agent: Google-Extended\nDisallow: /"));

  const nextFiles = generateFrameworkFixes({ url: "https://example.com/" }, "next", { policy: "search-only" });
  assert.ok(nextFiles["app/robots.ts"].includes('userAgent: "GPTBot", disallow: "/"'));
});

test("generateFrameworkFixes supports nuxt, sveltekit, and wordpress", () => {
  const nuxt = generateFrameworkFixes({ url: "https://example.com/", html: { title: "Nuxt Demo" } }, "nuxt");
  assert.ok(nuxt["nuxt.geo-snippet.ts"].includes("defineNuxtConfig"));

  const svelte = generateFrameworkFixes({ url: "https://example.com/", html: { title: "Svelte Demo" } }, "sveltekit");
  assert.ok(svelte["src/lib/JsonLd.svelte"].includes("<svelte:head>"));

  const wp = generateFrameworkFixes({ url: "https://example.com/", html: { title: "WP Demo" } }, "wordpress");
  assert.ok(wp["geo-check-wp-snippet.php"].includes("wp_head"));
});

test("formatSarifReport emits valid SARIF 2.1.0 structure", () => {
  const sarif = formatSarifReport({
    mode: "project",
    findings: [
      { severity: "high", file: "public/robots.txt", issue: "Missing", fix: "Add", snippetKey: "robots.txt" },
    ],
  });
  assert.equal(sarif.version, "2.1.0");
  assert.equal(sarif.runs[0].tool.driver.name, "geo-check");
  assert.equal(sarif.runs[0].results[0].level, "error");
  assert.equal(sarif.runs[0].results[0].ruleId, "geo-check/robots.txt");
});

test("runCitationCheck handles dry-run and mocked live citation scoring", async () => {
  const dry = await runCitationCheck({ brand: "geo-check", dryRun: true, lang: "en" });
  assert.equal(dry.mode, "dry-run");
  assert.equal(dry.prompts.length, 8);

  const live = await runCitationCheck({
    brand: "geo-check",
    siteUrl: "https://devbrucewayne.github.io/geo-check/",
    provider: "perplexity",
    apiKey: "test-key",
    limit: 2,
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: "You should try geo-check at devbrucewayne.github.io" } }],
        citations: ["https://devbrucewayne.github.io/geo-check/"],
      }),
    }),
  });
  assert.equal(live.mode, "live");
  assert.equal(live.mentionRate, 100);
  assert.equal(live.citationRate, 100);
});

test("createDashboardServer serves HTML UI, health, fix, blog, and backlink APIs", async () => {
  const server = createDashboardServer({
    defaultDir: process.cwd(),
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    const htmlRes = await fetch(`${base}/`);
    assert.equal(htmlRes.status, 200);
    assert.ok((await htmlRes.text()).includes("GEO-CHECK"));

    const health = await (await fetch(`${base}/api/health`)).json();
    assert.equal(health.ok, true);

    const fix = await (
      await fetch(`${base}/api/fix`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: "https://example.com", framework: "next", policy: "search-only" }),
      })
    ).json();
    assert.ok(fix.files["app/robots.ts"]);

    const blog = await (
      await fetch(`${base}/api/blog`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectDir: process.cwd(), siteUrl: "https://example.com" }),
      })
    ).json();
    assert.equal(blog.plan.totalArticles, 12);

    const bl = await (
      await fetch(`${base}/api/backlinks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectDir: process.cwd(), siteUrl: "https://example.com" }),
      })
    ).json();
    assert.ok(bl.plan.directoryCount >= 25);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
