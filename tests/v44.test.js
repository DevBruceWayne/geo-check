import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createDashboardServer } from "../src/server.js";
import { validateSkillSuite } from "../src/skills.js";
import worker, { auditVitalsLite } from "../workers/live-audit/worker.js";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("v4.4: Local Studio v3 exposes 11 tabs including Vitals and Keywords endpoints", async () => {
  const server = createDashboardServer({
    vitalsImpl: async (target, { lang }) => ({
      target,
      score: 96,
      isLive: false,
      metrics: { ttfbMs: null, htmlKb: 4.2, blockingScripts: 0, stylesheetCount: 1, domElements: 32 },
      categories: {
        ttfb: { score: 20, max: 20 },
        payload: { score: 15, max: 15 },
        renderBlocking: { score: 20, max: 20 },
        layoutStability: { score: 11, max: 15 },
        domAndCaching: { score: 15, max: 15 },
        security: { score: 15, max: 15 },
      },
      findings: [],
      warnings: [],
      summary: lang === "tr" ? "TR vitals ok" : "EN vitals ok",
    }),
    keywordsImpl: async (target, { lang }) => ({
      target,
      lang,
      score: 88,
      wordCount: 420,
      existingQuestionHeadings: 2,
      alignment: { score: 90, titleTermsCount: 4, titleInH1: 4, titleInDescription: 3, titleInBody: 4 },
      topKeywords: [{ keyword: "seo", weight: 14, inTitle: true, inH1: true, inDescription: true, inHeadings: true }],
      topPhrases: [{ phrase: "technical seo", count: 3 }],
      questionOpportunities: [{ intent: "definition", heading: "What is technical seo?" }],
      findings: [],
    }),
  });

  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    const html = await (await fetch(`${base}/`)).text();
    assert.ok(html.includes("Vitals"));
    assert.ok(html.includes("Keywords"));
    assert.ok(html.includes("11 TABS"));

    const health = await (await fetch(`${base}/api/health`)).json();
    assert.equal(health.tabs, 11);

    const vitals = await (
      await fetch(`${base}/api/vitals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target: "https://acme.example", lang: "tr" }),
      })
    ).json();
    assert.equal(vitals.report.score, 96);
    assert.match(vitals.markdown, /Sayfa Hiz/);

    const kw = await (
      await fetch(`${base}/api/keywords`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target: "https://acme.example", lang: "en" }),
      })
    ).json();
    assert.equal(kw.report.alignment.score, 90);
    assert.match(kw.markdown, /Keyword & Intent Gap Report/);
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test("v4.4: Worker auditVitalsLite enforces SSRF guard and scores clean site 100/100", async () => {
  await assert.rejects(() => auditVitalsLite("http://127.0.0.1/"), /blocked/i);

  const fakeFetch = async () => ({
    ok: true,
    status: 200,
    headers: {
      get: (k) =>
        ({
          "content-encoding": "br",
          "cache-control": "public, max-age=600",
          "strict-transport-security": "max-age=31536000",
          "x-content-type-options": "nosniff",
          "referrer-policy": "strict-origin-when-cross-origin",
        })[k.toLowerCase()] || "",
    },
    text: async () =>
      `<!doctype html><html><head><meta name="viewport" content="width=device-width"><script src="/app.js" defer></script></head><body><h1>OK</h1><img src="/a.webp" width="300" height="200"></body></html>`,
  });

  const res = await auditVitalsLite("https://acme.example/", fakeFetch);
  assert.equal(res.score, 100);
  assert.equal(res.fixes.length, 0);

  const headHealth = await worker.fetch(new Request("https://worker.test/api/health"));
  const hJson = await headHealth.json();
  assert.ok(hJson.endpoints.includes("/api/vitals?url=https://example.com"));

  const missingUrl = await worker.fetch(new Request("https://worker.test/api/vitals"));
  assert.equal(missingUrl.status, 400);

  const ssrfHead = await worker.fetch(new Request("https://worker.test/api/vitals?url=http://10.0.0.1/", { method: "HEAD" }));
  assert.equal(ssrfHead.status, 400);
  assert.equal(await ssrfHead.text(), "");
});

test("v4.4: upgraded alparslan and kalem skills validate cleanly with vitals and keywords steps", () => {
  const check = validateSkillSuite();
  assert.equal(check.ok, true, check.errors.join("; "));
  assert.equal(check.checked, 10);

  const alparslan = readFileSync(join(REPO_ROOT, "skills", "alparslan", "SKILL.md"), "utf8");
  const kalem = readFileSync(join(REPO_ROOT, "skills", "kalem", "SKILL.md"), "utf8");
  assert.match(alparslan, /github:DevBruceWayne\/geo-check vitals/);
  assert.match(kalem, /github:DevBruceWayne\/geo-check keywords/);
});
