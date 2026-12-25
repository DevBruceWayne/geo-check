import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  addAuditScriptToPackageJson,
  applyProjectFixes,
  auditLocalProject,
  discoverMonorepoWebApps,
} from "../src/project.js";
import { installAgentSkills, listBundledSkills, validateSkillSuite } from "../src/skills.js";

test("auditLocalProject detects Next.js App Router route handlers, JSON-LD, and webmaster files", () => {
  const dir = mkdtempSync(join(tmpdir(), "geo-next-"));
  try {
    const webDir = join(dir, "apps", "web");
    mkdirSync(join(webDir, "app", "robots.txt"), { recursive: true });
    mkdirSync(join(webDir, "app", "llms.txt"), { recursive: true });
    mkdirSync(join(webDir, "app", "llms-full.txt"), { recursive: true });
    mkdirSync(join(webDir, "app", ".well-known", "agent-card.json"), { recursive: true });
    mkdirSync(join(webDir, "components"), { recursive: true });
    mkdirSync(join(webDir, "public"), { recursive: true });

    writeFileSync(join(webDir, "package.json"), JSON.stringify({ name: "demo-next", dependencies: { next: "15.0.0" } }));
    writeFileSync(join(webDir, "app", "layout.tsx"), "export const metadata = { title: 'Demo Next', openGraph: {} };");
    writeFileSync(join(webDir, "app", "sitemap.ts"), "export default function sitemap() { return []; }");
    writeFileSync(join(webDir, "app", "opengraph-image.tsx"), "export default function Image() {}");
    writeFileSync(join(webDir, "app", "robots.txt", "route.ts"), "export function GET() { return new Response(''); }");
    writeFileSync(join(webDir, "app", "llms.txt", "route.ts"), "export function GET() { return new Response(''); }");
    writeFileSync(join(webDir, "app", "llms-full.txt", "route.ts"), "export function GET() { return new Response(''); }");
    writeFileSync(join(webDir, "app", ".well-known", "agent-card.json", "route.ts"), "export function GET() { return Response.json({}); }");
    writeFileSync(join(webDir, "components", "JsonLd.tsx"), '<script type="application/ld+json">{"sameAs":["https://x.com/demo"]}</script>');
    writeFileSync(join(webDir, "public", "BingSiteAuth.xml"), "<users/>");
    writeFileSync(join(webDir, "public", "yandex_1234abcd.html"), "<html></html>");
    writeFileSync(join(webDir, "public", "0123456789abcdef0123456789abcdef.txt"), "0123456789abcdef0123456789abcdef");

    const apps = discoverMonorepoWebApps(dir);
    assert.equal(apps.length, 1);

    const res = auditLocalProject(webDir, "en");
    assert.equal(res.stack, "Next.js");
    assert.equal(res.score, 100);
    assert.ok(res.robotsFile);
    assert.ok(res.llmsFile);
    assert.ok(res.llmsFullFile);
    assert.ok(res.agentCardFile);
    assert.ok(res.opengraphFile);
    assert.equal(res.webmaster.bing, true);
    assert.equal(res.webmaster.yandex, true);
    assert.equal(res.webmaster.indexNow, true);

    // applyProjectFixes must NOT overwrite or duplicate App Router route.ts files
    const applied = applyProjectFixes(webDir, { siteUrl: "https://demo.dev" });
    assert.equal(applied.created.length, 0);
    assert.equal(applied.skipped.length, 5);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("applyProjectFixes creates missing files safely and preserves existing ones", () => {
  const dir = mkdtempSync(join(tmpdir(), "geo-spa-"));
  try {
    mkdirSync(join(dir, "public"));
    writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "demo-spa", devDependencies: { vite: "^5.0.0", react: "^18.0.0" } }));
    writeFileSync(join(dir, "index.html"), '<html><head><title>Demo</title></head><body><div id="root"></div></body></html>');

    const first = applyProjectFixes(dir, { siteUrl: "https://demo.dev", withIndexNowKey: true });
    assert.equal(first.created.length, 6);
    assert.ok(first.indexNowKey && first.indexNowKey.length === 32);
    assert.ok(existsSync(join(dir, "public", ".well-known", "agent-card.json")));

    const second = applyProjectFixes(dir, { siteUrl: "https://demo.dev" });
    assert.equal(second.created.length, 0);
    assert.equal(second.skipped.length, 5);

    assert.equal(addAuditScriptToPackageJson(dir), true);
    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    assert.equal(pkg.scripts["geo:audit"], "geo-check project . --html ./geo-audit-report.html");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("listBundledSkills validates all 10 skills and YAML frontmatter", () => {
  const skills = listBundledSkills();
  assert.equal(skills.length, 10);
  const names = skills.map((s) => s.name);
  for (const expected of ["fatih", "alparslan", "bilge", "piri", "ulak", "gozcu", "kalem", "kale", "kanun", "geo-visibility"]) {
    assert.ok(names.includes(expected), `Missing skill: ${expected}`);
  }
  const fatih = skills.find((s) => s.name === "fatih");
  assert.equal(fatih.flagship, true);

  for (const s of skills) {
    assert.equal(s.exists, true, `SKILL.md missing for ${s.name}`);
    const content = readFileSync(join(s.sourceDir, "SKILL.md"), "utf8");
    assert.ok(content.startsWith("---\n"), `${s.name} missing YAML frontmatter start`);
    assert.ok(content.includes(`name: ${s.name}\n`), `${s.name} frontmatter name mismatch`);
    assert.ok(content.includes("description: "), `${s.name} missing frontmatter description`);
  }
});

test("installAgentSkills installs full 10-skill suite and supports selective installs", () => {
  const dir = mkdtempSync(join(tmpdir(), "geo-skills-"));
  try {
    const first = installAgentSkills(dir);
    assert.equal(first.installedPaths.length, 20);
    assert.equal(first.skillsInstalled.length, 10);
    assert.ok(existsSync(join(dir, ".claude", "skills", "fatih", "SKILL.md")));
    assert.ok(existsSync(join(dir, ".agents", "skills", "fatih", "SKILL.md")));
    assert.ok(existsSync(join(dir, ".claude", "skills", "kalem", "SKILL.md")));
    assert.ok(existsSync(join(dir, ".agents", "skills", "kale", "SKILL.md")));
    assert.ok(existsSync(join(dir, ".claude", "skills", "kanun", "SKILL.md")));
    assert.ok(existsSync(join(dir, ".claude", "skills", "piri", "SKILL.md")));
    assert.ok(existsSync(join(dir, ".agents", "skills", "gozcu", "SKILL.md")));
    assert.ok(
      existsSync(
        join(dir, ".claude", "skills", "geo-visibility", "references", "search-console-bing-yandex.md")
      )
    );

    const second = installAgentSkills(dir);
    assert.equal(second.installedPaths.length, 0);
    assert.equal(second.skippedPaths.length, 20);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  const subsetDir = mkdtempSync(join(tmpdir(), "geo-skills-only-"));
  try {
    const subset = installAgentSkills(subsetDir, { only: ["fatih", "piri"] });
    assert.equal(subset.installedPaths.length, 4);
    assert.deepEqual(subset.skillsInstalled, ["fatih", "piri"]);
    assert.ok(existsSync(join(subsetDir, ".claude", "skills", "fatih", "SKILL.md")));
    assert.ok(
      existsSync(join(subsetDir, ".claude", "skills", "fatih", "references", "orchestration-roadmap.md"))
    );
    assert.ok(existsSync(join(subsetDir, ".agents", "skills", "piri", "SKILL.md")));
    assert.ok(
      existsSync(join(subsetDir, ".agents", "skills", "piri", "references", "consoles-and-maps-runbook.md"))
    );
    assert.equal(existsSync(join(subsetDir, ".claude", "skills", "ulak", "SKILL.md")), false);

    assert.throws(() => installAgentSkills(subsetDir, { only: ["nonexistent"] }), /Unknown skill/);
  } finally {
    rmSync(subsetDir, { recursive: true, force: true });
  }
});

test("validateSkillSuite passes on bundled suite and catches broken links, missing refs, and missing sections", () => {
  const real = validateSkillSuite();
  assert.equal(real.ok, true, `Unexpected validation errors: ${real.errors.join("; ")}`);
  assert.equal(real.checked, 10);
  assert.equal(real.errors.length, 0);

  const badRoot = mkdtempSync(join(tmpdir(), "geo-bad-skill-"));
  try {
    mkdirSync(join(badRoot, "demo"), { recursive: true });
    writeFileSync(
      join(badRoot, "demo", "SKILL.md"),
      [
        "---",
        "name: demo",
        "description: Broken demo skill",
        "---",
        "## When to Use",
        "Use ../other/secret.md and references/missing.md",
        "## Workflow",
        "Run geo-check audit https://example.com",
      ].join("\n")
    );
    const badRes = validateSkillSuite(badRoot, [{ name: "demo" }]);
    assert.equal(badRes.ok, false);
    assert.ok(badRes.errors.some((e) => e.includes("../")));
    assert.ok(badRes.errors.some((e) => e.includes("references/missing.md")));
    assert.ok(badRes.errors.some((e) => e.includes("## Done Criteria")));
  } finally {
    rmSync(badRoot, { recursive: true, force: true });
  }
});

test("auditLocalProject flags missing llms-full.txt and agent-card.json with snippetKeys", () => {
  const dir = mkdtempSync(join(tmpdir(), "geo-min-"));
  try {
    writeFileSync(join(dir, "index.html"), "<html><head><title>Minimal</title></head><body><h1>Hi</h1></body></html>");
    const res = auditLocalProject(dir, "en");
    const keys = res.findings.map((f) => f.snippetKey).filter(Boolean);
    assert.ok(keys.includes("llms-full.txt"));
    assert.ok(keys.includes("agent-card.json"));
    assert.ok(keys.includes("robots.txt"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
