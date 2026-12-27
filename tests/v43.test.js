import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { analyzeKeywordsFromHtml, formatKeywordsMarkdown } from "../src/keywords.js";
import { MCP_TOOLS, handleMcpMessage } from "../src/mcp.js";
import { analyzePageVitalsHtml, auditPageVitals, formatVitalsMarkdown } from "../src/vitals.js";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CLI_PATH = join(REPO_ROOT, "bin", "geo-check.js");

test("v4.3: analyzePageVitalsHtml scores clean pages 100/100 and flags blocking scripts / missing CLS dimensions", () => {
  const cleanHtml = `<!doctype html>
  <html lang="en"><head>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Fast Demo Site</title>
    <link rel="stylesheet" href="/app.css" />
    <script src="/app.js" defer></script>
  </head><body>
    <h1>Fast Demo</h1>
    <img src="/hero.webp" width="800" height="450" alt="Hero" />
    <img src="/card1.webp" width="400" height="300" alt="Card 1" />
    <img src="/card2.webp" width="400" height="300" loading="lazy" alt="Card 2" />
  </body></html>`;

  const clean = analyzePageVitalsHtml(cleanHtml, {
    url: "https://acme.example/",
    ttfbMs: 240,
    isLive: true,
    headers: {
      "content-encoding": "br",
      "cache-control": "public, max-age=300",
      "strict-transport-security": "max-age=31536000",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
    },
  });
  assert.equal(clean.score, 100);
  assert.equal(clean.findings.length, 0);
  assert.match(formatVitalsMarkdown(clean, "en"), /Page Vitals, Budget & Security Report/);

  const slowHtml = `<html><head>
    <script src="/legacy-1.js"></script>
    <script src="/legacy-2.js"></script>
    <link rel="stylesheet" href="/1.css"><link rel="stylesheet" href="/2.css">
    <link rel="stylesheet" href="/3.css"><link rel="stylesheet" href="/4.css">
  </head><body><img src="/no-size.png"><img src="/no-size-2.png"><img src="/no-size-3.png"></body></html>`;

  const slow = analyzePageVitalsHtml(slowHtml, {
    url: "http://slow.example/",
    ttfbMs: 2800,
    isLive: true,
    headers: {},
  });
  assert.ok(slow.score < 35, `Expected low score, got ${slow.score}`);
  assert.equal(slow.metrics.blockingScripts, 2);
  assert.equal(slow.metrics.imgsMissingDimensions, 3);
  assert.equal(slow.metrics.hasViewport, false);
  assert.ok(slow.findings.some((f) => /TTFB/i.test(f)));
  assert.ok(slow.findings.some((f) => /HTTPS/i.test(f)));
});

test("v4.3: analyzeKeywordsFromHtml extracts EN/TR weighted keywords, phrases, alignment, and 6 question headings", () => {
  const trHtml = `<!doctype html>
  <html lang="tr"><head>
    <title>Yapay Zeka Arama Denetimi ve Teknik SEO Rehberi</title>
    <meta name="description" content="Yapay zeka arama denetimi ile teknik SEO ve gorunurluk artirma rehberi." />
  </head><body>
    <h1>Yapay Zeka Arama Denetimi</h1>
    <h2>Teknik SEO neden kritik?</h2>
    <p>Yapay zeka arama denetimi modern siteler icin organik trafik saglar. Yapay zeka arama denetimi ve teknik SEO birlikte calisarak gorunurluk kazandirir.</p>
    <p>Teknik SEO kontrolleri robots.txt, sitemap.xml ve hizli acilis sureleri ile Google ve asistanlarda ust siraya tasir.</p>
  </body></html>`;

  const trRes = analyzeKeywordsFromHtml(trHtml, { url: "https://acme.example/yapay-zeka-arama", lang: "tr" });
  assert.ok(trRes.alignment.score >= 70, `Expected high alignment, got ${trRes.alignment.score}`);
  assert.equal(trRes.questionOpportunities.length, 6);
  assert.ok(trRes.topKeywords.some((k) => k.keyword === "arama" && k.inTitle && k.inH1));
  assert.ok(trRes.topPhrases.length > 0);
  assert.match(formatKeywordsMarkdown(trRes, "tr"), /Anahtar Kelime & Niyet Acigi Raporu/);

  const mismatchHtml = `<html><head><title>Quantum Rockets</title></head><body><h1>Garden Chairs</h1><p>Buy wooden garden chairs today.</p></body></html>`;
  const mismatch = analyzeKeywordsFromHtml(mismatchHtml, { lang: "en" });
  assert.equal(mismatch.alignment.titleInH1, 0);
  assert.ok(mismatch.findings.some((f) => /overlap/i.test(f)));
});

test("v4.3: MCP exposes 18 tools including geo_page_vitals and geo_keyword_gaps", async () => {
  assert.equal(MCP_TOOLS.length, 18);
  const listRes = await handleMcpMessage({ jsonrpc: "2.0", id: 1, method: "tools/list" });
  const names = listRes.result.tools.map((t) => t.name);
  assert.ok(names.includes("geo_page_vitals"));
  assert.ok(names.includes("geo_keyword_gaps"));

  const sample = `<!doctype html><html><head><meta name="viewport" content="width=device-width"><title>Demo Tool</title><meta name="description" content="Demo tool for fast SEO audits."></head><body><h1>Demo Tool</h1><p>Demo tool checks technical speed and keyword focus.</p></body></html>`;
  const vitalsCall = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 2,
    method: "tools/call",
    params: { name: "geo_page_vitals", arguments: { target: sample, lang: "en" } },
  });
  const vitalsPayload = JSON.parse(vitalsCall.result.content[0].text);
  assert.equal(vitalsPayload.report.score, 100);

  const kwCall = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "geo_keyword_gaps", arguments: { target: sample, lang: "en" } },
  });
  const kwPayload = JSON.parse(kwCall.result.content[0].text);
  assert.equal(kwPayload.report.questionOpportunities.length, 6);
});

test("v4.3: CLI vitals and keywords run cleanly on local HTML files", async () => {
  const dir = mkdtempSync(join(tmpdir(), "geo-v43-cli-"));
  try {
    const file = join(dir, "index.html");
    writeFileSync(
      file,
      `<!doctype html><html><head><meta name="viewport" content="width=device-width"><title>Open Source SEO</title><meta name="description" content="Open source SEO auditing guide."></head><body><h1>Open Source SEO</h1><h2>How does it work?</h2><p>Open source SEO tools audit pages for speed, structure, and AI search citations.</p></body></html>`
    );

    const directVitals = await auditPageVitals(file, { lang: "en" });
    assert.equal(directVitals.score, 100);

    const vRes = spawnSync(process.execPath, [CLI_PATH, "vitals", file, "--json"], { encoding: "utf8" });
    assert.equal(vRes.status, 0, vRes.stderr);
    assert.equal(JSON.parse(vRes.stdout).score, 100);

    const kRes = spawnSync(process.execPath, [CLI_PATH, "keywords", file, "--json"], { encoding: "utf8" });
    assert.equal(kRes.status, 0, kRes.stderr);
    assert.equal(JSON.parse(kRes.stdout).questionOpportunities.length, 6);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
