import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

function runCli(args, cwd) {
  return spawnSync(process.execPath, [resolve("bin/geo-check.js"), ...args], {
    cwd,
    encoding: "utf8",
    timeout: 15000,
  });
}

test("legacy --project and project share JSON output and respect score overrides", () => {
  const cwd = mkdtempSync(join(tmpdir(), "geo-cli-"));
  try {
    mkdirSync(join(cwd, "site"));
    writeFileSync(join(cwd, "site", "index.html"), "<!doctype html><title>Demo</title>");
    writeFileSync(join(cwd, "geo-check.config.json"), JSON.stringify({ minScore: 100 }));

    const legacy = runCli(["--project", "site", "--json"], cwd);
    assert.equal(legacy.status, 1, legacy.stderr);
    const report = JSON.parse(legacy.stdout);
    assert.equal(report.mode, "project");
    assert.ok(report.score < 100);

    const explicit = runCli(["project", "site", "--min-score", "0", "--json"], cwd);
    assert.equal(explicit.status, 0, explicit.stderr);
    assert.deepEqual(JSON.parse(explicit.stdout), report);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test("IndexNow dry run collects repeated --url values and positional URLs exactly once", () => {
  const urls = ["https://example.com/a", "https://example.com/b", "https://example.com/c"];
  const result = runCli([
    "indexnow", "--dry-run", "--host", "example.com", "--key", "example-key",
    "--url", urls[0], "--url", urls[1], urls[2],
  ]);
  assert.equal(result.status, 0, result.stderr);
  const response = JSON.parse(result.stdout);
  assert.equal(response.dryRun, true);
  assert.deepEqual(response.payload.urlList, urls);
});
