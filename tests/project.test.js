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
import { installAgentSkills } from "../src/skills.js";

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

test("installAgentSkills installs geo-visibility skill for Claude and Codex/Agents", () => {
  const dir = mkdtempSync(join(tmpdir(), "geo-skills-"));
  try {
    const first = installAgentSkills(dir);
    assert.equal(first.installedPaths.length, 2);
    assert.ok(existsSync(join(dir, ".claude", "skills", "geo-visibility", "SKILL.md")));
    assert.ok(existsSync(join(dir, ".agents", "skills", "geo-visibility", "SKILL.md")));
    assert.ok(
      existsSync(
        join(dir, ".claude", "skills", "geo-visibility", "references", "search-console-bing-yandex.md")
      )
    );

    const second = installAgentSkills(dir);
    assert.equal(second.installedPaths.length, 0);
    assert.equal(second.skippedPaths.length, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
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
