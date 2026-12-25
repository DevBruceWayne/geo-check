import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { scoreAudit } from "../src/audit.js";
import { renderHtmlAuditReport } from "../src/report.js";
import {
  EVIDENCE_RULES,
  OFFICIAL_SPECS,
  attachCitationsToFindings,
  exportAgentRules,
  generateAgentRulesFile,
} from "../src/specs.js";

test("OFFICIAL_SPECS contains all 7 primary specs and EVIDENCE_RULES contains 18 traceable rules", () => {
  assert.equal(OFFICIAL_SPECS.length, 7);
  assert.ok(EVIDENCE_RULES.length >= 18);
  const specIds = new Set(OFFICIAL_SPECS.map((s) => s.id));
  for (const r of EVIDENCE_RULES) {
    assert.ok(specIds.has(r.specId), `Rule ${r.id} references unknown spec ${r.specId}`);
    assert.ok(r.sourceUrl.startsWith("https://"));
  }
});

test("attachCitationsToFindings maps audit fixes to exact official primary sources", () => {
  const cited = attachCitationsToFindings([
    "Allow search crawlers in robots.txt: OAI-SearchBot",
    "HTTP X-Robots-Tag header contains noindex; remove it so search engines and AI can index this page.",
    "Missing /llms.txt for AI agents (generate with geo-check fix).",
    "Add sameAs social/GitHub profile links inside your JSON-LD schema.",
    "Some generic advisory text",
  ]);
  assert.equal(cited[0].sourceName, "Cloudflare AI Crawl Control");
  assert.equal(cited[1].sourceName, "Google Search Central");
  assert.equal(cited[2].sourceName, "llmstxt.org Specification");
  assert.equal(cited[3].sourceName, "Schema.org");
  assert.equal(cited[4].sourceName, "Google Search Central");
});

test("generateAgentRulesFile and exportAgentRules write Claude, Cursor (.mdc), and Codex files safely", () => {
  const cursor = generateAgentRulesFile("cursor", { siteUrl: "https://demo.dev", lang: "en" });
  assert.ok(cursor.startsWith("---\n"));
  assert.ok(cursor.includes("alwaysApply: true"));
  assert.ok(cursor.includes("https://developers.google.com/search/docs"));
  assert.ok(cursor.includes("https://llmstxt.org"));

  const trMd = generateAgentRulesFile("markdown", { siteUrl: "https://demo.dev", lang: "tr" });
  assert.ok(trMd.includes("7 Resmi Birincil Kaynak"));

  const dir = mkdtempSync(join(tmpdir(), "geo-rules-"));
  try {
    const first = exportAgentRules(dir, { target: "all", siteUrl: "https://demo.dev" });
    assert.equal(first.created.length, 3);
    assert.ok(existsSync(join(dir, ".claude", "rules", "seo-geo-official-specs.md")));
    assert.ok(existsSync(join(dir, ".cursor", "rules", "seo-geo-official-specs.mdc")));
    assert.ok(existsSync(join(dir, "SEO-GEO-OFFICIAL-RULES.md")));
    assert.ok(readFileSync(join(dir, ".cursor", "rules", "seo-geo-official-specs.mdc"), "utf8").includes("alwaysApply: true"));

    const second = exportAgentRules(dir, { target: "all", siteUrl: "https://demo.dev" });
    assert.equal(second.created.length, 0);
    assert.equal(second.skipped.length, 3);

    const forced = exportAgentRules(dir, { target: "cursor", force: true });
    assert.equal(forced.created.length, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("scoreAudit returns citedFixes and HTML report renders clickable source citations", () => {
  const scored = scoreAudit(
    {
      url: "https://example.com/",
      platforms: ["Cloudflare"],
      aiFetchStatus: 403,
      perplexityFetchStatus: 200,
      claudeFetchStatus: 200,
      sitemapStatus: 404,
      llmsTxtStatus: 404,
      llmsFullTxtStatus: 404,
      agentCardStatus: 404,
      robots: { found: true, bots: {} },
      html: {
        title: "Demo",
        description: "Demo desc",
        canonical: "https://example.com/",
        ogTitle: "Demo",
        noindex: false,
        ssrReadable: true,
        wordCount: 100,
        jsonLdTypes: [],
        hasSameAs: false,
        questionHeadings: 1,
        listOrTableCount: 1,
        imgCount: 0,
        imgsWithAlt: 0,
      },
    },
    "en"
  );
  assert.equal(scored.citedFixes.length, scored.fixes.length);
  assert.ok(scored.citedFixes.some((c) => c.sourceName === "Cloudflare AI Crawl Control"));
  assert.ok(scored.citedFixes.some((c) => c.sourceName === "llmstxt.org Specification"));

  const html = renderHtmlAuditReport({ url: "https://example.com/", platforms: ["Cloudflare"], ...scored }, "en");
  assert.ok(html.includes('class="cite-link"'));
  assert.ok(html.includes("https://llmstxt.org"));
});
