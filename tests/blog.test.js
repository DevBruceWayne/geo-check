import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  extractProjectProfile,
  formatBlogPlanMarkdown,
  generateBlogArchitecture,
  lintBlogContent,
  renderBlogDraftMdx,
  writeBlogScaffolds,
} from "../src/blog.js";

test("extractProjectProfile, generateBlogArchitecture, and writeBlogScaffolds build 12-article 4-cluster blueprint", () => {
  const dir = mkdtempSync(join(tmpdir(), "geo-blog-"));
  try {
    mkdirSync(join(dir, "app", "pricing"), { recursive: true });
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify({
        name: "acme-cli",
        description: "Fast zero-dep developer auditing tool.",
        dependencies: { next: "15.0.0" },
        keywords: ["seo", "audit"],
      })
    );
    writeFileSync(
      join(dir, "README.md"),
      "# Acme CLI\n\nFast zero-dep developer auditing tool built for modern teams.\n\n## Live Auditing\n## Schema Generation\n## CI Gates\n"
    );
    writeFileSync(join(dir, "app", "page.tsx"), "export default function Home() { return null; }");
    writeFileSync(join(dir, "app", "pricing", "page.tsx"), "export default function Pricing() { return null; }");

    const profile = extractProjectProfile(dir);
    assert.equal(profile.brand, "acme-cli");
    assert.equal(profile.stack, "Next.js");
    assert.ok(profile.routes.includes("/pricing"));
    assert.ok(profile.features.includes("Live Auditing"));

    const plan = generateBlogArchitecture(dir, { siteUrl: "https://acme.dev", lang: "en" });
    assert.equal(plan.totalArticles, 12);
    assert.deepEqual(plan.clusters, ["pillar", "comparison", "tutorial", "faq-glossary"]);

    const md = formatBlogPlanMarkdown(plan, "en");
    assert.ok(md.includes("acme-cli"));
    assert.ok(md.includes("pillar"));

    const draftsDir = join(dir, "content", "blog");
    const written = writeBlogScaffolds(plan, draftsDir, { limit: 2, lang: "en" });
    assert.equal(written.created.length, 2);
    assert.ok(existsSync(written.created[0]));
    const mdx = readFileSync(written.created[0], "utf8");
    assert.ok(mdx.includes('"@type": "Article"'));
    assert.ok(mdx.includes('"@type": "FAQPage"'));
    assert.ok(mdx.includes('"@type": "BreadcrumbList"'));

    const draft = renderBlogDraftMdx(plan.articles[0], profile, { siteUrl: "https://acme.dev", lang: "tr" });
    assert.ok(draft.includes("Hızlı Karşılaştırma Tablosu"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("lintBlogContent scores clean drafts high and flags thin AI-slop drafts", () => {
  const dir = mkdtempSync(join(tmpdir(), "geo-lint-"));
  try {
    const filler = Array.from({ length: 320 }, (_, i) => `metric${i}`).join(" ");
    const cleanPath = join(dir, "clean.mdx");
    writeFileSync(
      cleanPath,
      `---
title: "Zero-Dependency SEO Auditing Guide"
description: "Practical guide to auditing websites for Google SEO and AI search visibility without heavy tooling."
datePublished: "2026-12-26"
---

## How does it work?

${filler}

- Item one
- [Home](/)
- [Docs](/docs)
`
    );
    const slopPath = join(dir, "slop.mdx");
    writeFileSync(
      slopPath,
      `---
title: "Hi"
description: "Short"
---

In today's fast-paced digital landscape, this game-changer will revolutionize everything — truly — truly — truly.
`
    );

    const res = lintBlogContent(dir, "en");
    assert.equal(res.filesChecked, 2);
    const clean = res.files.find((f) => f.file.endsWith("clean.mdx"));
    const slop = res.files.find((f) => f.file.endsWith("slop.mdx"));
    assert.equal(clean.score, 100);
    assert.ok(slop.score < 50);
    assert.ok(slop.issues.some((i) => i.includes("AI-slop")));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
