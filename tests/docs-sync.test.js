import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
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
  assert.equal(mcpCount, 20);
  for (const { name } of MCP_TOOLS) {
    assert.ok(readme.includes("`" + name + "`"), `Missing MCP tool in README: ${name}`);
  }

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

test("CLI help exposes the same commands as the README", () => {
  const help = execFileSync(process.execPath, [join(REPO_ROOT, "bin", "geo-check.js"), "--help"], {
    encoding: "utf8",
  });
  const readme = readFileSync(join(REPO_ROOT, "README.md"), "utf8");
  const commands = [...help.matchAll(/^  geo-check ([a-z-]+)\b/gm)].map((m) => m[1]);
  const documented = [...readme.matchAll(/^\| `geo-check ([a-z-]+)\b/gm)].map((m) => m[1]);

  assert.match(help, /9-skill Turkish heritage visibility suite/);
  assert.deepEqual(commands.sort(), documented.sort());
});

test("benchmark artifacts match the configured sites", () => {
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
  assert.equal(expectedSites.length, 100);
});

test("v4.1 growth artifacts exist (Dockerfile, demo SVG, Worker API, weekly benchmark CI)", () => {
  for (const rel of [
    "Dockerfile",
    ".dockerignore",
    "docs/demo-terminal.svg",
    "workers/live-audit/worker.js",
    "workers/live-audit/wrangler.toml",
    "scripts/build-benchmarks.js",
    ".github/workflows/benchmark.yml",
  ]) {
    assert.equal(existsSync(join(REPO_ROOT, rel)), true, `Missing v4.1 artifact: ${rel}`);
  }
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

test("npm packaging metadata, MCP registry manifests, and IDE plugin manifests stay in sync", () => {
  const pkg = JSON.parse(readFileSync(join(REPO_ROOT, "package.json"), "utf8"));
  assert.equal(pkg.name, "@devbrucewayne/geo-check");
  assert.equal(pkg.bin["geo-check"], "bin/geo-check.js");
  assert.equal(pkg.version, VERSION);
  assert.equal(pkg.mcpName, "io.github.DevBruceWayne/geo-check");
  assert.equal(pkg.publishConfig?.access, "public");
  assert.ok(pkg.repository?.url?.includes("github.com/DevBruceWayne/geo-check"));
  assert.ok(pkg.homepage?.includes("devbrucewayne.github.io/geo-check"));
  assert.ok(pkg.bugs?.url?.includes("github.com/DevBruceWayne/geo-check/issues"));

  for (const requiredFile of ["server.json", "glama.json", "smithery.yaml"]) {
    assert.ok(pkg.files.includes(requiredFile), `package.json files missing ${requiredFile}`);
    assert.equal(existsSync(join(REPO_ROOT, requiredFile)), true, `Missing ${requiredFile}`);
  }

  const serverJson = JSON.parse(readFileSync(join(REPO_ROOT, "server.json"), "utf8"));
  assert.equal(serverJson.name, pkg.mcpName);
  assert.ok(serverJson.description.length <= 100, `server.json description must be <= 100 chars (got ${serverJson.description.length})`);
  assert.equal(serverJson.version, VERSION);
  assert.equal(serverJson.packages[0].version, VERSION);
  assert.equal(serverJson.packages[0].identifier, pkg.name);
  assert.equal(serverJson.packages[0].packageArguments[0].value, "mcp");

  const glama = JSON.parse(readFileSync(join(REPO_ROOT, "glama.json"), "utf8"));
  assert.ok(Array.isArray(glama.maintainers) && glama.maintainers.includes("DevBruceWayne"));

  const mcpCountStr = String(MCP_TOOLS.length);
  const claudePlugin = JSON.parse(readFileSync(join(REPO_ROOT, ".claude-plugin", "plugin.json"), "utf8"));
  const claudeMarket = JSON.parse(readFileSync(join(REPO_ROOT, ".claude-plugin", "marketplace.json"), "utf8"));
  const cursorPlugin = JSON.parse(readFileSync(join(REPO_ROOT, ".cursor-plugin", "plugin.json"), "utf8"));
  const geminiExt = JSON.parse(readFileSync(join(REPO_ROOT, "gemini-extension.json"), "utf8"));

  assert.equal(claudePlugin.version, VERSION);
  assert.ok(claudePlugin.description.includes(mcpCountStr));
  assert.equal(claudeMarket.metadata.version, VERSION);
  assert.equal(claudeMarket.plugins[0].version, VERSION);
  assert.ok(claudeMarket.plugins[0].description.includes(mcpCountStr));
  assert.equal(cursorPlugin.version, VERSION);
  assert.ok(cursorPlugin.description.includes(mcpCountStr));
  assert.equal(geminiExt.version, VERSION);
  assert.ok(geminiExt.description.includes(mcpCountStr));

  const actionYml = readFileSync(join(REPO_ROOT, "action.yml"), "utf8");
  const descMatch = actionYml.match(/^description:\s*"([^"]+)"/m);
  assert.ok(descMatch && descMatch[1].length < 125, `action.yml description must be < 125 chars (got ${descMatch?.[1]?.length})`);
});
