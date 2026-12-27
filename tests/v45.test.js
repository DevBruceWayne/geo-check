import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  analyzeTieredLinks,
  buildTieredLinkArchitecture,
  formatTieredLinksMarkdown,
  parseGscCsv,
  renderHtmlTieredLinksReport,
} from "../src/links.js";
import { MCP_TOOLS, handleMcpMessage } from "../src/mcp.js";
import { createDashboardServer } from "../src/server.js";
import { validateSkillSuite } from "../src/skills.js";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CLI_PATH = join(REPO_ROOT, "bin", "geo-check.js");

test("v4.5: parseGscCsv parses EN and TR headers, quoted fields, and percent CTR", () => {
  const enCsv = `Top pages,Clicks,Impressions,CTR,Position\n"https://acme.example/invoice-templates",420,18000,2.33%,6.4\nhttps://acme.example/pricing,90,1200,7.5%,2.1`;
  const enMap = parseGscCsv(enCsv);
  assert.equal(enMap.size, 2);
  assert.equal(enMap.get("/invoice-templates").impressions, 18000);
  assert.ok(enMap.get("/invoice-templates").ctr < 0.03);
  assert.equal(enMap.get("/invoice-templates").position, 6.4);

  const trCsv = `En iyi sayfalar,Tıklamalar,Gösterimler,TO,Konum\nhttps://acme.example/fiyatlar,55,2400,%2.29,8.2`;
  const trMap = parseGscCsv(trCsv);
  assert.equal(trMap.get("/fiyatlar").clicks, 55);
  assert.equal(trMap.get("/fiyatlar").impressions, 2400);
});

test("v4.5: buildTieredLinkArchitecture classifies 3 tiers, flags downward leakage, ranks opportunities and Tier 2 backlinks", () => {
  const gscData = parseGscCsv(
    `Top pages,Clicks,Impressions,CTR,Position\nhttps://acme.example/templates/invoice,310,15000,2.1%,7.5\nhttps://acme.example/pricing,120,4000,3.0%,4.2`
  );
  const pages = [
    {
      path: "/pricing",
      title: "Invoice Software Pricing",
      h1: "Simple invoice software pricing",
      text: "Online invoice software pricing plans for freelancers and agencies with automated billing.",
      internalLinks: ["/blog/invoice-numbers-guide"], // Downward leakage Tier 1 -> Tier 3!
    },
    {
      path: "/templates/invoice",
      title: "Free Invoice Templates",
      h1: "Invoice templates for freelancers",
      text: "Free invoice templates and automated billing tools connected to invoice software pricing.",
      internalLinks: [],
    },
    {
      path: "/blog/invoice-numbers-guide",
      title: "How to Format Invoice Numbers",
      h1: "Invoice numbering rules for freelancers",
      text: "Complete guide to invoice templates, numbering rules, and invoice software billing workflows.",
      internalLinks: [],
    },
  ];

  const report = buildTieredLinkArchitecture(pages, {
    target: "https://acme.example",
    moneyPaths: ["/pricing"],
    gscData,
    minSimilarity: 0.05,
    lang: "en",
  });

  assert.equal(report.summary.tier1Count, 1);
  assert.equal(report.summary.tier2Count, 1);
  assert.equal(report.summary.tier3Count, 1);
  assert.equal(report.summary.leakageCount, 1);
  assert.equal(report.leakageViolations[0].fromPath, "/pricing");
  assert.equal(report.leakageViolations[0].toPath, "/blog/invoice-numbers-guide");
  assert.ok(report.opportunities.some((o) => o.fromPath === "/blog/invoice-numbers-guide" && o.toPath === "/templates/invoice"));
  assert.ok(report.opportunities.some((o) => o.fromPath === "/templates/invoice" && o.toPath === "/pricing"));
  assert.equal(report.tier2BacklinkTargets[0].path, "/templates/invoice");
  assert.ok(report.strikingDistancePages.some((p) => p.path === "/templates/invoice"));

  const md = formatTieredLinksMarkdown(report, "en");
  const html = renderHtmlTieredLinksReport(report, "en");
  assert.match(md, /Tiered Internal Link Architecture/);
  assert.match(md, /Downward Equity Leakage/);
  assert.match(html, /3-Tier Internal Link Architecture/);
  assert.match(html, /TIER 1/);
});

test("v4.5: CLI links scans local repo, MCP exposes 19th tool geo_tiered_links, Studio has 12 tabs, kale skill validates", async () => {
  const dir = mkdtempSync(join(tmpdir(), "geo-v45-links-"));
  try {
    mkdirSync(join(dir, "blog"), { recursive: true });
    mkdirSync(join(dir, "templates"), { recursive: true });
    writeFileSync(join(dir, "pricing.md"), "---\ntitle: Invoice Software Pricing\n---\n# Invoice Software Pricing\nBilling plans for invoice software.\n[Bad link](/blog/tips)");
    writeFileSync(join(dir, "templates", "invoice.md"), "---\ntitle: Invoice Templates\n---\n# Invoice Templates\nFree invoice templates for billing software.");
    writeFileSync(join(dir, "blog", "tips.md"), "---\ntitle: Freelance Billing Tips\n---\n# Freelance Billing Tips\nUse invoice templates to speed up billing.");

    const cliRes = spawnSync(process.execPath, [CLI_PATH, "links", dir, "--money", "/pricing", "--json"], {
      encoding: "utf8",
    });
    assert.equal(cliRes.status, 0, cliRes.stderr);
    const parsed = JSON.parse(cliRes.stdout);
    assert.equal(parsed.summary.totalPages, 3);
    assert.equal(parsed.summary.leakageCount, 1);

    const direct = await analyzeTieredLinks(dir, { moneyPaths: ["/pricing"] });
    assert.equal(direct.summary.tier2Count, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  // MCP tool #19
  assert.equal(MCP_TOOLS.length, 19);
  const mcpCall = await handleMcpMessage(
    {
      jsonrpc: "2.0",
      id: 99,
      method: "tools/call",
      params: { name: "geo_tiered_links", arguments: { target: "https://acme.example", moneyPaths: ["/pricing"] } },
    },
    {
      analyzeTieredLinks: async (target) => ({
        target,
        score: 92,
        reviewCadence: "Every 14 days",
        summary: { totalPages: 3, tier1Count: 1, tier2Count: 1, tier3Count: 1, orphanCount: 0, leakageCount: 0, opportunityCount: 1 },
        opportunities: [],
        leakageViolations: [],
        tier2BacklinkTargets: [],
        strikingDistancePages: [],
      }),
    }
  );
  const mcpData = JSON.parse(mcpCall.result.content[0].text);
  assert.equal(mcpData.report.score, 92);

  // Studio 12 tabs + POST /api/links
  const server = createDashboardServer({
    linksImpl: async (target) => ({
      target,
      score: 90,
      reviewCadence: "Every 14 days",
      summary: { totalPages: 2, tier1Count: 1, tier2Count: 1, tier3Count: 0, orphanCount: 0, leakageCount: 0, opportunityCount: 0 },
      opportunities: [],
      leakageViolations: [],
      tier2BacklinkTargets: [],
      strikingDistancePages: [],
    }),
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    const html = await (await fetch(`${base}/`)).text();
    assert.ok(html.includes("Tiered Links"));
    assert.ok(html.includes("12 TABS"));
    const health = await (await fetch(`${base}/api/health`)).json();
    assert.equal(health.tabs, 12);
    const apiRes = await (
      await fetch(`${base}/api/links`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target: "https://acme.example", moneyPaths: "/pricing" }),
      })
    ).json();
    assert.equal(apiRes.report.score, 90);
  } finally {
    await new Promise((r) => server.close(r));
  }

  // Skill check
  const sk = validateSkillSuite();
  assert.equal(sk.ok, true, sk.errors.join("; "));
  const kale = readFileSync(join(REPO_ROOT, "skills", "kale", "SKILL.md"), "utf8");
  assert.match(kale, /github:DevBruceWayne\/geo-check links/);
});
