import assert from "node:assert/strict";
import test from "node:test";
import { buildBadgeMarkdown, renderScoreBadgeSvg } from "../src/badge.js";
import {
  formatBatchMarkdown,
  renderHtmlBatchReport,
  runBatchAudit,
} from "../src/batch.js";
import { VERSION } from "../src/version.js";

test("runBatchAudit deduplicates, bounds concurrency, sorts descending, and computes stats", async () => {
  const scores = {
    "https://alpha.test": 92,
    "https://beta.test": 64,
    "https://gamma.test": 85,
  };
  let active = 0;
  let peakActive = 0;

  const res = await runBatchAudit(
    ["alpha.test", "https://beta.test", "https://alpha.test", "https://gamma.test", "# comment"],
    {
      concurrency: 2,
      lang: "en",
      auditImpl: async (url) => {
        active += 1;
        peakActive = Math.max(peakActive, active);
        await new Promise((r) => setTimeout(r, 10));
        active -= 1;
        return {
          url,
          score: scores[url],
          categories: {
            crawlers: { score: 20, max: 20 },
            schema: { score: scores[url] >= 80 ? 15 : 0, max: 15 },
            aiNative: { score: scores[url] >= 90 ? 11 : 0, max: 15 },
          },
          fixes: scores[url] >= 90 ? ["Missing agent-card.json"] : ["Missing llms.txt"],
        };
      },
    }
  );

  assert.equal(res.count, 3);
  assert.ok(peakActive <= 2);
  assert.equal(res.averageScore, 80);
  assert.equal(res.results[0].url, "https://alpha.test");
  assert.equal(res.results[0].rank, 1);
  assert.equal(res.results[2].url, "https://beta.test");
  assert.equal(res.highest.score, 92);
  assert.equal(res.lowest.score, 64);

  const md = formatBatchMarkdown(res, "en");
  assert.ok(md.includes("**80/100**"));
  assert.ok(md.includes("https://alpha.test"));

  const html = renderHtmlBatchReport(res, "tr");
  assert.ok(html.includes("#F4F0E8"));
  assert.ok(html.includes(`GEO-CHECK V${VERSION}`));
  assert.ok(html.includes("92/100"));
  assert.ok(html.includes("64/100"));
});

test("renderScoreBadgeSvg uses score colors, escapes XML, and builds Markdown snippet", () => {
  const high = renderScoreBadgeSvg(94, { label: "AI & SEO" });
  assert.ok(high.includes("#0F766E"));
  assert.ok(high.includes("AI &amp; SEO"));
  assert.ok(high.includes("94/100"));

  const mid = renderScoreBadgeSvg(72);
  assert.ok(mid.includes("#B45309"));

  const low = renderScoreBadgeSvg(40);
  assert.ok(low.includes("#B91C1C"));

  const md = buildBadgeMarkdown({ score: 94, svgPath: "./docs/geo-badge.svg" });
  assert.equal(
    md,
    "[![GEO Score 94/100](./docs/geo-badge.svg)](https://github.com/DevBruceWayne/geo-check)"
  );
});
