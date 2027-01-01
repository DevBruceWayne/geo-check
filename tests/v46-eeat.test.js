import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { analyzeEeatWebMcpHtml, auditPageEeat, formatEeatMarkdown } from "../src/eeat.js";
import { MCP_TOOLS, handleMcpMessage } from "../src/mcp.js";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CLI_PATH = join(REPO_ROOT, "bin", "geo-check.js");

const RICH_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Zero-Dependency SEO &amp; WebMCP Guide</title>
  <meta name="author" content="Alex Rivera" />
  <meta property="article:published_time" content="2027-01-01" />
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "name": "Acme Docs",
        "url": "https://acme.example/",
        "potentialAction": {
          "@type": "SearchAction",
          "target": "https://acme.example/search?q={search_term_string}"
        }
      },
      {
        "@type": "Article",
        "headline": "Zero-Dependency SEO & WebMCP Guide",
        "author": { "@type": "Person", "name": "Alex Rivera", "sameAs": ["https://github.com/acme"] },
        "datePublished": "2027-01-01",
        "dateModified": "2027-01-01"
      }
    ]
  }
  </script>
  <script>
    if (navigator.modelContext) {
      navigator.modelContext.registerTool({ name: "search_docs", description: "Search documentation" });
    }
  </script>
</head>
<body>
  <header><nav><a href="/about">About</a> <a href="/contact">Contact</a> <a href="/privacy">Privacy</a> <a href="/security">Security</a></nav></header>
  <main>
    <article>
      <h1>Zero-Dependency SEO &amp; WebMCP Guide</h1>
      <p>Written by Alex Rivera on <time datetime="2027-01-01">Jan 1, 2027</time>. Our 2026 benchmark across 100 sites measured a 69% llms.txt adoption rate and found only 1% exposed an agent card manifest, proving how early agent discovery remains for developer documentation and technical SaaS teams.</p>
      <p>See primary specs from <a href="https://developers.google.com/search/docs">Google Search Central</a> and <a href="https://llmstxt.org">llmstxt.org</a>. Discovery manifests are served at <a href="/.well-known/agent-card.json">agent-card.json</a> and <a href="/llms.txt">llms.txt</a>.</p>
      <ul><li>Provenance signals</li><li>Freshness metadata</li></ul>
      <pre><code>npx -y github:DevBruceWayne/geo-check eeat https://acme.example</code></pre>
      <form action="/search" toolname="site_search" tooldescription="Search site docs"><input name="q" /></form>
      <img src="/diagram.png" alt="Agentic discovery architecture diagram" />
    </article>
  </main>
</body>
</html>`;

test("v4.6: analyzeEeatWebMcpHtml scores rich E-E-A-T + WebMCP HTML >= 85/100", () => {
  const report = analyzeEeatWebMcpHtml(RICH_HTML, { url: "https://acme.example/guide", isLive: true, lang: "en" });
  assert.ok(report.score >= 85, `Expected score >= 85, got ${report.score}: ${JSON.stringify(report.findings)}`);
  assert.equal(report.categories.provenance.score, 20);
  assert.equal(report.categories.transparency.score, 20);
  assert.equal(report.categories.evidence.score, 20);
  assert.equal(report.categories.webMcp.score, 25);
  assert.equal(report.categories.agentReadability.score, 15);
  assert.equal(report.score, 100);
  assert.equal(report.signals.hasImperativeWebMcp, true);
  assert.equal(report.signals.hasDeclarativeWebMcp, true);
  assert.match(formatEeatMarkdown(report, "en"), /E-E-A-T, WebMCP & Agentic Readiness Report/);
});

test("v4.6: analyzeEeatWebMcpHtml scores bare/broken HTML <= 25/100 with actionable findings", () => {
  const badHtml = '<!doctype html><html><head><meta charset="utf-8" /></head><body><img src="/hero.png" /><div id="app">Loading...</div></body></html>';
  const report = analyzeEeatWebMcpHtml(badHtml, { lang: "en" });
  assert.ok(report.score <= 25, `Expected bare HTML score <= 25, got ${report.score}`);
  assert.ok(report.findings.length >= 6);
  assert.ok(report.findings.some((f) => f.category === "webMcp"));
  assert.ok(report.findings.some((f) => f.category === "provenance"));
  assert.ok(report.findings.some((f) => f.category === "transparency"));
});

test("v4.6: CLI eeat runs on local HTML file, auditPageEeat probes live well-known manifests, MCP #20 works", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "geo-v46-eeat-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const filePath = join(dir, "rich.html");
  writeFileSync(filePath, RICH_HTML, "utf8");

  const cliRes = spawnSync(process.execPath, [CLI_PATH, "eeat", filePath, "--json"], { encoding: "utf8" });
  assert.equal(cliRes.status, 0, cliRes.stderr);
  const parsed = JSON.parse(cliRes.stdout);
  assert.equal(parsed.mode, "eeat");
  assert.ok(parsed.score >= 85);

  // Live probe mock
  const minimalLiveHtml = '<!doctype html><html lang="en"><body><main><h1>Live Test</h1><p>' + "word ".repeat(45) + "</p></main></body></html>";
  const mockFetch = async (url) => {
    if (url === "https://live.example/") return new Response(minimalLiveHtml, { status: 200, headers: { "content-type": "text/html" } });
    if (url === "https://live.example/.well-known/mcp.json") return new Response('{"name":"live-mcp"}', { status: 200, headers: { "content-type": "application/json" } });
    if (url === "https://live.example/.well-known/agent-card.json") return new Response("Not Found", { status: 404 });
    if (url === "https://live.example/llms.txt") return new Response("# Live\nSummary", { status: 200, headers: { "content-type": "text/plain" } });
    return new Response("Not Found", { status: 404 });
  };
  const liveReport = await auditPageEeat("https://live.example/", { fetchImpl: mockFetch });
  assert.equal(liveReport.signals.mcpJsonLive, true);
  assert.equal(liveReport.signals.agentCardLive, false);
  assert.equal(liveReport.signals.llmsTxtLive, true);
  assert.equal(liveReport.signals.hasDiscoveryManifest, true);
  assert.equal(liveReport.signals.hasLlmsHint, true);

  // MCP tool #20
  assert.equal(MCP_TOOLS.length, 20);
  assert.equal(MCP_TOOLS[19].name, "geo_eeat_audit");
  const mcpRes = await handleMcpMessage(
    {
      jsonrpc: "2.0",
      id: 46,
      method: "tools/call",
      params: { name: "geo_eeat_audit", arguments: { target: "https://live.example/", lang: "en" } },
    },
    { auditPageEeat: async () => liveReport }
  );
  const mcpData = JSON.parse(mcpRes.result.content[0].text);
  assert.equal(mcpData.report.mode, "eeat");
  assert.equal(mcpData.report.signals.mcpJsonLive, true);

  // COMPARISON.md exists and covers key OSS competitors cleanly
  const compPath = join(REPO_ROOT, "COMPARISON.md");
  assert.equal(existsSync(compPath), true);
  const comp = readFileSync(compPath, "utf8");
  assert.match(comp, /AgriciDaniel\/claude-seo/);
  assert.match(comp, /coreyhaines31\/marketingskills/);
  assert.match(comp, /Shipper-dot-now\/conqueror-seo/);
  assert.match(comp, /When to Pick Another Tool Instead/);
});

test("v4.6: formatEeatMarkdown supports TR output and auditPageEeat rejects non-OK HTTP responses", async () => {
  const trReport = analyzeEeatWebMcpHtml(RICH_HTML, { url: "https://acme.example/tr", lang: "tr" });
  const trMd = formatEeatMarkdown(trReport, "tr");
  assert.match(trMd, /E-E-A-T, WebMCP & Ajan Okunabilirlik Raporu/);
  assert.match(trMd, /Skor:/);

  await assert.rejects(
    () =>
      auditPageEeat("https://error.example/", {
        fetchImpl: async () => new Response("Server Error", { status: 500 }),
      }),
    /HTTP 500/
  );
});
