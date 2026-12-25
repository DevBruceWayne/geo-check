import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  DIRECTORY_CATALOG,
  analyzeInternalLinkGraph,
  formatBacklinkPlanMarkdown,
  generateBacklinkArchitecture,
  writeBacklinkPack,
} from "../src/backlinks.js";

test("DIRECTORY_CATALOG contains 25+ curated white-hat submission channels", () => {
  assert.ok(DIRECTORY_CATALOG.length >= 25);
  for (const cat of ["open-source", "dev-tools", "mcp-ai", "saas-launch", "reviews", "local-maps"]) {
    assert.ok(DIRECTORY_CATALOG.some((d) => d.category === cat), `Missing category: ${cat}`);
  }
});

test("analyzeInternalLinkGraph detects orphan routes and hub routes", () => {
  const dir = mkdtempSync(join(tmpdir(), "geo-links-"));
  try {
    mkdirSync(join(dir, "app", "docs"), { recursive: true });
    mkdirSync(join(dir, "app", "orphan"), { recursive: true });
    writeFileSync(join(dir, "app", "page.tsx"), '<a href="/docs">Docs</a>');
    writeFileSync(join(dir, "app", "docs", "page.tsx"), '<a href="/">Home</a>');
    writeFileSync(join(dir, "app", "orphan", "page.tsx"), "<div>No inbound link</div>");

    const graph = analyzeInternalLinkGraph(dir);
    assert.ok(graph.orphanRoutes.includes("/orphan"));
    assert.ok(graph.hubRoutes.some((h) => h.route === "/docs" && h.inbound >= 1));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("generateBacklinkArchitecture and writeBacklinkPack emit playbook and 4 outreach templates", () => {
  const dir = mkdtempSync(join(tmpdir(), "geo-bl-"));
  try {
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify({ name: "demo-oss", license: "MIT", description: "Open-source demo CLI." })
    );
    writeFileSync(join(dir, "LICENSE"), "MIT");

    const plan = generateBacklinkArchitecture(dir, { siteUrl: "https://demo-oss.dev", lang: "en" });
    assert.ok(plan.directoryCount >= 25);
    assert.equal(plan.linkableAssets.length, 3);
    assert.equal(plan.directories[0].category, "open-source");

    const md = formatBacklinkPlanMarkdown(plan, "tr");
    assert.ok(md.includes("demo-oss"));
    assert.ok(md.includes("White-Hat Backlink"));

    const outDir = join(dir, "out");
    const written = writeBacklinkPack(plan, outDir);
    assert.equal(written.created.length, 5);
    assert.ok(existsSync(join(outDir, "BACKLINK-PLAYBOOK.md")));
    assert.ok(existsSync(join(outDir, "show-hn.md")));
    assert.ok(existsSync(join(outDir, "awesome-list-pr.md")));
    assert.ok(existsSync(join(outDir, "directory-listing.md")));
    assert.ok(existsSync(join(outDir, "partner-integration.md")));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
