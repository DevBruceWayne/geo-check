import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { applyProjectFixes, auditLocalProject } from "../src/project.js";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURE_DIR = join(REPO_ROOT, "examples", "bad-seo-demo");

test("examples/bad-seo-demo starts deliberately broken (<= 40/100) with missing discovery files", () => {
  assert.equal(existsSync(join(FIXTURE_DIR, "index.html")), true);
  assert.equal(existsSync(join(FIXTURE_DIR, "README.md")), true);

  const report = auditLocalProject(FIXTURE_DIR, "en");
  assert.equal(report.stack, "Static HTML");
  assert.equal(report.appRole, "public-web");
  assert.ok(report.score <= 40, `Expected broken fixture score <= 40, got ${report.score}`);
  assert.equal(report.robotsFile, null);
  assert.equal(report.sitemapFile, null);
  assert.equal(report.llmsFile, null);
  assert.equal(report.llmsFullFile, null);
  assert.equal(report.agentCardFile, null);
});

test("applyProjectFixes upgrades a temp copy of bad-seo-demo with 5 discovery files and >= +35 pts", (t) => {
  const copyDir = mkdtempSync(join(tmpdir(), "geo-bad-seo-demo-"));
  t.after(() => rmSync(copyDir, { recursive: true, force: true }));
  cpSync(FIXTURE_DIR, copyDir, { recursive: true });

  const before = auditLocalProject(copyDir, "en");
  const applied = applyProjectFixes(copyDir, { siteUrl: "https://example.com" });
  const after = auditLocalProject(copyDir, "en");

  assert.equal(applied.created.length, 5);
  assert.ok(existsSync(join(copyDir, "robots.txt")));
  assert.ok(existsSync(join(copyDir, "sitemap.xml")));
  assert.ok(existsSync(join(copyDir, "llms.txt")));
  assert.ok(existsSync(join(copyDir, "llms-full.txt")));
  assert.ok(existsSync(join(copyDir, ".well-known", "agent-card.json")));

  const delta = after.score - before.score;
  assert.ok(delta >= 35, `Expected score jump >= +35, got +${delta} (${before.score} -> ${after.score})`);

  // Verify the committed fixture directory was never mutated
  assert.equal(existsSync(join(FIXTURE_DIR, "robots.txt")), false);
  assert.equal(existsSync(join(FIXTURE_DIR, "sitemap.xml")), false);
  assert.equal(existsSync(join(FIXTURE_DIR, "llms.txt")), false);
});
