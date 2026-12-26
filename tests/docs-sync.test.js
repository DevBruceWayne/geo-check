import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { generateVisibilityPlaybook } from "../src/generators.js";
import { MCP_TOOLS } from "../src/mcp.js";
import { auditLocalProject } from "../src/project.js";
import { listBundledSkills } from "../src/skills.js";
import { VERSION } from "../src/version.js";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DOCS_DIR = join(REPO_ROOT, "docs");

test("README and Playground HTML match live MCP tool count and specialist skill count", () => {
  const readme = readFileSync(join(REPO_ROOT, "README.md"), "utf8");
  const playgroundHtml = readFileSync(join(DOCS_DIR, "index.html"), "utf8");
  const specialistCount = listBundledSkills().filter((s) => s.name !== "geo-visibility").length;
  const mcpCount = MCP_TOOLS.length;
  const minorVersion = VERSION.split(".").slice(0, 2).join(".");

  assert.equal(specialistCount, 9);
  assert.equal(mcpCount, 13);

  assert.match(readme, new RegExp(`\\b${mcpCount}-tool stdio MCP server\\b`));
  assert.match(readme, new RegExp(`\\b${specialistCount} specialist agent skills\\b`));
  assert.match(readme, new RegExp(`Installs all ${specialistCount} specialist skills`));
  assert.match(readme, new RegExp(`version-${VERSION.replaceAll(".", "\\.")}`));

  assert.match(playgroundHtml, new RegExp(`\\b${mcpCount} MCP\\b`));
  assert.match(playgroundHtml, new RegExp(`\\b${specialistCount} SKILLS\\b`));
  assert.match(playgroundHtml, new RegExp(`v${minorVersion.replaceAll(".", "\\.")}`, "i"));
});

test("GitHub Pages docs/ dogfoods discovery files to 100/100", () => {
  assert.equal(existsSync(join(DOCS_DIR, ".nojekyll")), true, "docs/.nojekyll must exist for .well-known serving");

  const cardPath = join(DOCS_DIR, ".well-known", "agent-card.json");
  assert.equal(existsSync(cardPath), true, "docs/.well-known/agent-card.json must exist");
  const card = JSON.parse(readFileSync(cardPath, "utf8"));
  assert.equal(card.name, "geo-check");
  assert.equal(card.version, VERSION);
  assert.equal(card.url, "https://devbrucewayne.github.io/geo-check/");
  assert.ok(Array.isArray(card.skills) && card.skills.length >= 4);

  const report = auditLocalProject(DOCS_DIR, {
    siteUrl: "https://devbrucewayne.github.io/geo-check",
  });
  assert.equal(report.score, 100, `Expected docs/ score 100, got ${report.score}: ${JSON.stringify(report.findings)}`);
});

test("CLI help and 18-site benchmark artifacts stay in sync", () => {
  const cli = readFileSync(join(REPO_ROOT, "bin", "geo-check.js"), "utf8");
  assert.match(cli, /9-skill Turkish heritage visibility suite/);

  const sitesPath = join(REPO_ROOT, "benchmarks", "sites.txt");
  const jsonPath = join(REPO_ROOT, "benchmarks", "latest.json");
  const mdPath = join(REPO_ROOT, "BENCHMARKS.md");
  const htmlPath = join(DOCS_DIR, "benchmarks.html");

  for (const p of [sitesPath, jsonPath, mdPath, htmlPath]) {
    assert.equal(existsSync(p), true, `Missing benchmark artifact: ${p}`);
  }

  const expectedSites = readFileSync(sitesPath, "utf8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
  const dataset = JSON.parse(readFileSync(jsonPath, "utf8"));
  assert.equal(dataset.results.length, expectedSites.length);
  assert.equal(expectedSites.length, 18);
});

test("playbook and piri runbook include Brave Search independent index submission", () => {
  const playbook = generateVisibilityPlaybook({ siteUrl: "https://example.com" });
  const runbook = readFileSync(
    join(REPO_ROOT, "skills", "piri", "references", "consoles-and-maps-runbook.md"),
    "utf8"
  );
  assert.match(playbook, /https:\/\/search\.brave\.com\/submit-url/);
  assert.match(runbook, /https:\/\/search\.brave\.com\/submit-url/);
});
