import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { generateVisibilityPlaybook } from "../src/generators.js";
import { auditLocalProject } from "../src/project.js";

test("auditLocalProject detects Microsoft Clarity and GA4 tags and builds 10-tool zeroCostStack", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "geo-zero-cost-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  writeFileSync(
    join(dir, "index.html"),
    `<!doctype html>
<html lang="en">
<head>
  <title>Demo Zero Cost SEO Stack</title>
  <meta name="description" content="Complete first-party SEO and AI visibility setup.">
  <meta name="google-site-verification" content="abc123">
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-ABC123456"></script>
  <script src="https://www.clarity.ms/tag/demo123"></script>
</head>
<body><h1>Demo</h1><p>Zero cost first-party SEO &amp; AI visibility stack.</p></body>
</html>`
  );

  const report = auditLocalProject(dir);
  assert.equal(report.analytics.clarity, true);
  assert.equal(report.analytics.ga4, true);
  assert.equal(report.webmaster.google, true);

  const keys = Object.keys(report.zeroCostStack);
  assert.equal(keys.length, 10);
  assert.equal(report.zeroCostStack.searchConsole.ready, true);
  assert.equal(report.zeroCostStack.clarity.ready, true);
  assert.equal(report.zeroCostStack.ga4.ready, true);
  assert.equal(report.zeroCostStack.bingWebmaster.ready, false);
});

test("auditLocalProject detects @microsoft/clarity dependency without penalizing score when absent", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "geo-zero-cost-pkg-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  mkdirSync(join(dir, "public"), { recursive: true });
  writeFileSync(
    join(dir, "package.json"),
    JSON.stringify({ name: "clarity-app", dependencies: { "@microsoft/clarity": "^1.0.0" } })
  );
  writeFileSync(join(dir, "index.html"), "<!doctype html><title>App</title><h1>App</h1>");

  const report = auditLocalProject(dir);
  assert.equal(report.analytics.clarity, true);
  assert.equal(report.analytics.ga4, false);
  assert.equal(report.zeroCostStack.clarity.ready, true);
});

test("generateVisibilityPlaybook includes $0 First-Party SEO & AI Team stack, Clarity AI bot tracking, and GSC AI Mode", () => {
  const md = generateVisibilityPlaybook({ name: "Demo", siteUrl: "https://example.com" });
  assert.match(md, /\$0 First-Party SEO & AI Team/);
  assert.match(md, /AI Overviews & AI Mode/);
  assert.match(md, /Microsoft Clarity/);
  assert.match(md, /AI bot visit tracking/i);
  assert.match(md, /AI Performance/);
});
