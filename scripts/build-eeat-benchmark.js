#!/usr/bin/env node
/**
 * Live 20-site E-E-A-T & WebMCP Readiness Benchmark runner using geo-check v4.6.0.
 * Zero external dependencies; gracefully records HTTP errors without fabricating scores.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { auditPageEeat } from "../src/eeat.js";
import { VERSION } from "../src/version.js";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(REPO_ROOT, "benchmarks");
const JSON_PATH = join(OUT_DIR, "eeat-latest.json");
const MD_PATH = join(OUT_DIR, "EEAT-WEBMCP-2027.md");

const SITES = [
  "https://fly.io",
  "https://supabase.com",
  "https://www.cloudflare.com",
  "https://stripe.com",
  "https://vercel.com",
  "https://cursor.com",
  "https://posthog.com",
  "https://resend.com",
  "https://www.anthropic.com",
  "https://openai.com",
  "https://github.com",
  "https://www.shopify.com",
  "https://www.figma.com",
  "https://www.perplexity.ai",
  "https://ikas.com",
  "https://www.turkcell.com.tr",
  "https://www.migros.com.tr",
  "https://www.hepsiburada.com",
  "https://www.trendyol.com",
  "https://www.yemeksepeti.com",
];

function shortHost(url) {
  return new URL(url).hostname.replace(/^www\./, "");
}

async function runPool(items, concurrency, fn) {
  const results = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const i = idx++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
}

async function main() {
  const checkedAt = new Date().toISOString();
  const measured = await runPool(SITES, 4, async (url) => {
    const host = shortHost(url);
    try {
      const report = await auditPageEeat(url, { timeoutMs: 10000, lang: "en" });
      console.log(`[OK] ${host}: ${report.score}/100 (WebMCP API: ${report.signals.hasImperativeWebMcp || report.signals.hasDeclarativeWebMcp ? "YES" : "NO"}, Discovery: ${report.signals.hasDiscoveryManifest ? "YES" : "NO"})`);
      return {
        url,
        host,
        ok: true,
        score: report.score,
        categories: report.categories,
        signals: {
          hasAuthorSignal: report.signals.hasAuthorSignal,
          hasEntitySchema: report.signals.hasEntitySchema,
          hasSameAs: report.signals.hasSameAs,
          hasFreshnessSignal: report.signals.hasFreshnessSignal,
          trustPolicyCount: report.signals.matchedTrustPolicies.length,
          externalCitationCount: report.signals.externalCitationCount,
          webMcpApi: Boolean(report.signals.hasImperativeWebMcp || report.signals.hasDeclarativeWebMcp),
          discoveryManifest: Boolean(report.signals.hasDiscoveryManifest),
          mcpJsonLive: report.signals.mcpJsonLive,
          agentCardLive: report.signals.agentCardLive,
          llmsTxtLive: report.signals.llmsTxtLive,
          wordCount: report.signals.wordCount,
        },
        topGap: report.findings[0]?.issue || "All core checks passed",
      };
    } catch (err) {
      const msg = String(err?.message || err);
      console.log(`[ERR] ${host}: ${msg}`);
      return { url, host, ok: false, score: null, error: msg };
    }
  });

  const okRows = measured.filter((r) => r.ok).sort((a, b) => b.score - a.score || a.host.localeCompare(b.host));
  const errRows = measured.filter((r) => !r.ok).sort((a, b) => a.host.localeCompare(b.host));
  const allRows = [...okRows, ...errRows];

  const avgScore = okRows.length ? Math.round(okRows.reduce((s, r) => s + r.score, 0) / okRows.length) : null;
  const webMcpApiCount = okRows.filter((r) => r.signals.webMcpApi).length;
  const discoveryCount = okRows.filter((r) => r.signals.discoveryManifest).length;
  const llmsLiveCount = okRows.filter((r) => r.signals.llmsTxtLive).length;
  const authorCount = okRows.filter((r) => r.signals.hasAuthorSignal).length;

  const dataset = {
    version: VERSION,
    checkedAt,
    totalSites: SITES.length,
    succeeded: okRows.length,
    failed: errRows.length,
    summary: {
      avgScore,
      highest: okRows[0] ? { host: okRows[0].host, score: okRows[0].score } : null,
      lowest: okRows.length ? { host: okRows[okRows.length - 1].host, score: okRows[okRows.length - 1].score } : null,
      webMcpApiCount,
      discoveryCount,
      llmsLiveCount,
      authorCount,
    },
    results: allRows,
  };

  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(JSON_PATH, `${JSON.stringify(dataset, null, 2)}\n`, "utf8");

  const md = [
    `# Live E-E-A-T & WebMCP Readiness Benchmark (2027) — 20 Sites`,
    "",
    `Reproducible live audit measured on **${checkedAt.slice(0, 10)}** with \`geo-check v${VERSION} eeat\` (zero external dependencies, zero synthetic scores).`,
    "",
    `- **Raw JSON Dataset:** [\`benchmarks/eeat-latest.json\`](eeat-latest.json)`,
    "",
    `## Summary Metrics`,
    `| Metric | Value |`,
    `| --- | --- |`,
    `| Sites Audited | **${SITES.length}** (${okRows.length} HTTP 200 measured, ${errRows.length} blocked/unreachable) |`,
    `| Average Score (measured) | **${avgScore !== null ? `${avgScore}/100` : "N/A"}** |`,
    `| Highest | **${okRows[0] ? `${okRows[0].score}/100 (${okRows[0].host})` : "N/A"}** |`,
    `| Lowest (measured) | **${okRows.length ? `${okRows[okRows.length - 1].score}/100 (${okRows[okRows.length - 1].host})` : "N/A"}** |`,
    `| WebMCP API Detected (\`navigator.modelContext\` / \`form toolname\`) | **${webMcpApiCount}/${okRows.length}** |`,
    `| \`/.well-known/mcp.json\` or \`agent-card.json\` Discovery | **${discoveryCount}/${okRows.length}** |`,
    `| Live \`/llms.txt\` Probe (HTTP 200 non-HTML) | **${llmsLiveCount}/${okRows.length}** |`,
    `| Author Provenance Signal | **${authorCount}/${okRows.length}** |`,
    "",
    `## Ranked Results`,
    `| Rank | Site | Score | Provenance | Transparency | Evidence | WebMCP | Readability | WebMCP API | Discovery | Top Gap |`,
    `| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: | --- |`,
  ];

  okRows.forEach((r, i) => {
    const c = r.categories;
    md.push(
      `| ${i + 1} | [${r.host}](${r.url}) | **${r.score}** | ${c.provenance.score}/20 | ${c.transparency.score}/20 | ${c.evidence.score}/20 | ${c.webMcp.score}/25 | ${c.agentReadability.score}/15 | ${r.signals.webMcpApi ? "YES" : "NO"} | ${r.signals.discoveryManifest ? "YES" : "NO"} | ${r.topGap.replace(/\|/g, "\\|")} |`
    );
  });

  if (errRows.length > 0) {
    md.push("", "## Blocked / Unreachable Sites (Measured Honestly — Not Scored)");
    for (const r of errRows) {
      md.push(`- **${r.host}** (${r.url}): \`${r.error}\``);
    }
    md.push(
      "",
      "> Footnote: Some consumer/e-commerce sites return HTTP 403/timeout to generic headless HTTP user-agents via WAF/bot-protection rules. Those entries are excluded from the average rather than assigned synthetic scores."
    );
  }

  writeFileSync(MD_PATH, `${md.join("\n")}\n`, "utf8");
  console.log(`\nWrote ${JSON_PATH} and ${MD_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
