#!/usr/bin/env node
/**
 * Reproducible Top-100 AI, Dev & SaaS GEO Benchmark builder.
 * Writes benchmarks/latest.json, docs/benchmarks.html, and BENCHMARKS.md.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { renderHtmlBatchReport, runBatchAudit } from "../src/batch.js";
import { VERSION } from "../src/version.js";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SITES_PATH = join(REPO_ROOT, "benchmarks", "sites.txt");
const JSON_OUT = join(REPO_ROOT, "benchmarks", "latest.json");
const HTML_OUT = join(REPO_ROOT, "docs", "benchmarks.html");
const MD_OUT = join(REPO_ROOT, "BENCHMARKS.md");

function hostLabel(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function pct(count, total) {
  if (!total) return "0%";
  return `${Math.round((count / total) * 100)}%`;
}

function safeCell(text) {
  return String(text || "-").replace(/\|/g, "\\|").replace(/\r?\n/g, " ").slice(0, 120);
}

async function main() {
  const urls = readFileSync(SITES_PATH, "utf8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));

  console.log(`Running Top-${urls.length} live GEO benchmark (concurrency=8)...`);
  const batch = await runBatchAudit(urls, { concurrency: 8, lang: "en" });

  mkdirSync(dirname(JSON_OUT), { recursive: true });
  writeFileSync(JSON_OUT, `${JSON.stringify(batch, null, 2)}\n`, "utf8");
  writeFileSync(HTML_OUT, renderHtmlBatchReport(batch, "en"), "utf8");

  const results = batch.results || [];
  const total = results.length;
  const avg = batch.averageScore;
  const highest = results[0];
  const lowest = results[results.length - 1];

  const validLlms = results.filter((r) => r.llmsValid || r.categories?.aiNative?.score >= 7).length;
  const validLlmsFull = results.filter((r) => r.llmsFullValid || r.categories?.aiNative?.score >= 11).length;
  const validAgentCard = results.filter((r) => r.agentCardValid || r.categories?.aiNative?.score === 15).length;
  const validSchema = results.filter((r) => (r.categories?.schema?.score || 0) >= 15).length;
  const perfect = results.filter((r) => r.score === 100).length;
  const blocked403 = results.filter((r) => /403/.test(r.topGap || "") || (r.categories?.crawlers?.score || 0) <= 10).length;

  const today = new Date().toISOString().slice(0, 10);
  const tableRows = results.map((r) => {
    const c = r.categories || {};
    return `| ${r.rank} | [${hostLabel(r.url)}](${r.url}) | **${r.score}** | ${c.crawlers?.score ?? 0}/${c.crawlers?.max ?? 20} | ${c.readability?.score ?? 0}/${c.readability?.max ?? 20} | ${c.schema?.score ?? 0}/${c.schema?.max ?? 15} | ${c.technical?.score ?? 0}/${c.technical?.max ?? 20} | ${c.aiNative?.score ?? 0}/${c.aiNative?.max ?? 15} | ${c.citability?.score ?? 0}/${c.citability?.max ?? 10} | ${safeCell(r.topGap)} |`;
  });

  const md = `# State of AI Search Visibility (2026) — Top ${total} Live Benchmark

Reproducible live audit measured on **${today}** with \`geo-check v${VERSION}\` (zero external dependencies, zero synthetic scores).

- **Live HTML Leaderboard:** [https://devbrucewayne.github.io/geo-check/benchmarks.html](https://devbrucewayne.github.io/geo-check/benchmarks.html)
- **Raw JSON Dataset:** [\`benchmarks/latest.json\`](benchmarks/latest.json)
- **Site List:** [\`benchmarks/sites.txt\`](benchmarks/sites.txt)

## Summary Metrics
| Metric | Value |
| --- | --- |
| Sites Audited | **${total}** (global AI, dev, cloud, SaaS & major Turkish brands) |
| Overall Average Score | **${avg}/100** |
| Perfect 100/100 Sites | **${perfect}/${total}** (${pct(perfect, total)}) |
| Highest | **${highest ? `${highest.score}/100 (${hostLabel(highest.url)})` : "-"}** |
| Lowest | **${lowest ? `${lowest.score}/100 (${hostLabel(lowest.url)})` : "-"}** |
| AI-Native \`/llms.txt\` Signal (aiNative >= 7) | **${validLlms}/${total}** (${pct(validLlms, total)}) |
| Expanded \`/llms-full.txt\` Signal (aiNative >= 11) | **${validLlmsFull}/${total}** (${pct(validLlmsFull, total)}) |
| Full AI-Native Suite (15/15 incl. \`agent-card.json\`) | **${validAgentCard}/${total}** (${pct(validAgentCard, total)}) |
| Valid JSON-LD Schema (15/15) | **${validSchema}/${total}** (${pct(validSchema, total)}) |
| Crawler / WAF Friction (<= 10/20 or HTTP 403 gap) | **${blocked403}/${total}** (${pct(blocked403, total)}) |

## Full ${total}-Site Ranked Table
| Rank | Site | Score | Crawlers | Readability | Schema | Technical | AI-Native | Citability | Top Gap |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
${tableRows.join("\n")}

## Reproduce It Yourself
\`\`\`bash
npx -y github:DevBruceWayne/geo-check batch --file benchmarks/sites.txt --html ./benchmarks.html
\`\`\`

Or audit your own domain:
\`\`\`bash
npx skills add DevBruceWayne/geo-check
npx -y github:DevBruceWayne/geo-check audit https://example.com --html ./geo-report.html
\`\`\`
`;

  writeFileSync(MD_OUT, md, "utf8");
  console.log(`Done! ${total} sites audited | avg=${avg}/100 | llms=${validLlms}/${total} | schema=${validSchema}/${total}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
