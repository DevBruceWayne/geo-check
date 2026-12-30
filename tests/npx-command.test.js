import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { generateVisibilityPlaybook } from "../src/generators.js";
import { validateSkillSuite } from "../src/skills.js";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BARE_NPX = /npx\s+(?:-y\s+)?geo-check\b/;

function listFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full) : [full];
  });
}

test("bundled skills, CLI help and playbook use a resolvable npx command", () => {
  const files = ["skills", "src", "bin"].flatMap((dir) => listFiles(join(REPO_ROOT, dir)));
  for (const file of [...files, join(REPO_ROOT, "CLAUDE.md")]) {
    assert.doesNotMatch(readFileSync(file, "utf8"), BARE_NPX, file);
  }
  assert.doesNotMatch(generateVisibilityPlaybook({ siteUrl: "https://example.com" }), BARE_NPX);
});

test("validateSkillSuite checks subcommands in the GitHub npx form", () => {
  const root = mkdtempSync(join(tmpdir(), "geo-check-npx-"));
  try {
    mkdirSync(join(root, "demo"));
    writeFileSync(
      join(root, "demo", "SKILL.md"),
      "---\nname: demo\ndescription: Demo\n---\n## When to Use\n## Workflow\nnpx -y github:DevBruceWayne/geo-check nope\n## Done Criteria\n"
    );
    const result = validateSkillSuite(root, [{ name: "demo" }]);
    assert.deepEqual(result.errors, ["[demo] Unknown geo-check subcommand referenced: 'nope'."]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
