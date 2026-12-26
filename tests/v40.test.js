import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { handleMcpMessage } from "../src/mcp.js";
import {
  formatPseoMarkdown,
  generatePseoPages,
  parsePseoDataset,
  writePseoPack,
} from "../src/pseo.js";
import { createDashboardServer } from "../src/server.js";

test("parsePseoDataset parses JSON arrays, quoted RFC-4180 CSVs, and files", () => {
  const csv = [
    "city,service,neighborhood,priceRange,duration,highlight,localNotes,proof",
    'Istanbul,"Dental Implants, Titanium","Kadikoy, Moda","$700-$1,200","2 visits","3D CBCT-guided titanium implant placement with local follow-up.","Bring panoramic X-ray; English and Turkish consultations available.","ISO 9001 clinic with 1,400+ completed cases"',
    'Ankara,"Clear Aligners","Cankaya","TRY 45,000-75,000","6-12 months","Digital intraoral scan with staged invisible aligner trays.","Monthly check-ins near Kizilay metro station; zero metal brackets.","Board-certified orthodontist team"',
  ].join("\n");

  const rows = parsePseoDataset(csv);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].service, "Dental Implants, Titanium");
  assert.equal(rows[0].neighborhood, "Kadikoy, Moda");
  assert.equal(rows[1].city, "Ankara");

  const dir = mkdtempSync(join(tmpdir(), "geo-pseo-parse-"));
  try {
    const jsonPath = join(dir, "rows.json");
    writeFileSync(jsonPath, JSON.stringify({ rows }), "utf8");
    const loaded = parsePseoDataset(jsonPath);
    assert.equal(loaded.length, 2);
    assert.equal(loaded[0].city, "Istanbul");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("generatePseoPages passes unique datasets, builds @graph JSON-LD, and flags duplicate/thin rows", () => {
  const uniqueRows = [
    {
      city: "Istanbul",
      service: "Emergency Roof Repair",
      neighborhood: "Besiktas",
      priceRange: "$350-$900",
      duration: "Same day",
      highlight: "Bosphorus wind damage inspection, membrane patching, and waterproof gutter sealing across slate and metal roofs with photo documentation before and after work.",
      localNotes: "Winter rainstorms around Besiktas and Ortakoy commonly lift flashing around brick chimneys. Technicians arrive with temporary tarps and structural sealant kits.",
      proof: "14-year licensed roofing crew, 5-year leak warranty on sealed joints, 480 documented emergency repairs.",
    },
    {
      city: "Izmir",
      service: "Solar Panel Cleaning",
      neighborhood: "Karsiyaka",
      priceRange: "$120-$280",
      duration: "3 hours",
      highlight: "Deionized soft-brush washing for rooftop photovoltaic arrays exposed to coastal salt haze and Aegean pollen dust to recover lost inverter yield.",
      localNotes: "Morning appointments avoid thermal shock on hot tempered glass panels along Karsiyaka rooftops. Crew provides before/after voltage logs and micro-crack inspection.",
      proof: "Average 11.4% output recovery recorded across 90 coastal residential arrays inspected in 2025.",
    },
    {
      city: "Antalya",
      service: "Pool Leak Detection",
      neighborhood: "Konyaalti",
      priceRange: "$240-$520",
      duration: "Half day",
      highlight: "Non-destructive acoustic hydrophone and pressure-line testing for concrete swimming pools losing water silently underground without breaking perimeter tiles.",
      localNotes: "High summer evaporation near Konyaalti often masks skimmer cracks. We run a calibrated bucket control test alongside dye tracing around return jets.",
      proof: "Over 310 residential villa pools pinpointed within 15 cm accuracy before targeted epoxy repair.",
    },
  ];

  const plan = generatePseoPages(uniqueRows, {
    siteUrl: "https://trades.example",
    brand: "Trades Atlas",
    template: "city-service",
    format: "html",
    basePath: "/services",
    maxSimilarity: 0.70,
    lang: "en",
  });

  assert.equal(plan.totalPages, 3);
  assert.equal(plan.duplicateWarnings.length, 0, `Unexpected duplicate warnings: ${JSON.stringify(plan.duplicateWarnings)}`);
  assert.equal(plan.thinWarnings.length, 0, `Unexpected thin warnings: ${JSON.stringify(plan.thinWarnings)}`);
  assert.equal(plan.passCount, 3);

  const types = plan.pages[0].jsonLd["@graph"].map((node) => node["@type"]);
  assert.deepEqual(types, ["WebPage", "FAQPage", "BreadcrumbList"]);
  assert.match(plan.sitemapXml, /https:\/\/trades\.example\/services\/istanbul-emergency-roof-repair\.html/);
  assert.match(plan.indexHtml, /Izmir Solar Panel Cleaning/);

  const dir = mkdtempSync(join(tmpdir(), "geo-pseo-write-"));
  try {
    const written = writePseoPack(plan, dir);
    assert.equal(written.created.length, 6); // 3 pages + index.html + sitemap-pseo.xml + pseo-report.json
    assert.equal(existsSync(join(dir, "sitemap-pseo.xml")), true);
    assert.equal(existsSync(join(dir, "pseo-report.json")), true);
    assert.equal(existsSync(join(dir, "index.html")), true);
    const saved = JSON.parse(readFileSync(join(dir, "pseo-report.json"), "utf8"));
    assert.equal(saved.passCount, 3);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  // Duplicate + thin guard
  const dupRows = [
    { slug: "item-a", service: "Widget Cleaning", highlight: "Fast cleaning service for home widgets." },
    { slug: "item-b", service: "Widget Cleaning", highlight: "Fast cleaning service for home widgets." },
  ];
  const dupPlan = generatePseoPages(dupRows, { siteUrl: "https://dup.example", maxSimilarity: 0.70 });
  assert.ok(dupPlan.duplicateWarnings.length >= 1, "Expected duplicate warning on cloned rows");
  assert.ok(dupPlan.thinWarnings.length === 2, "Expected thin warnings on <120 word rows");

  const md = formatPseoMarkdown(plan, "tr");
  assert.match(md, /Programatik SEO \(pSEO\) Paketi/);
});

test("Local Studio v2 exposes 9 tabs and /api/presence, /api/crawl, /api/schema, /api/maps, /api/rules", async () => {
  const server = createDashboardServer({
    presenceImpl: async ({ name }) => ({
      brand: name,
      presenceScore: 88,
      scores: { search: 90, ai: 85, maps: 80, knowledgeGraph: 95 },
      layers: { search: [], maps: [], knowledgeGraph: [], ai: [] },
      contrasts: [],
      actions: [],
      agentVerificationPrompt: "",
    }),
    crawlImpl: async (url) => ({
      startUrl: url,
      healthScore: 95,
      crawledCount: 2,
      maxPages: 5,
      brokenLinks: [],
      redirectChains: [],
      duplicateTitles: [],
      duplicateDescriptions: [],
      noindexPages: [],
      canonicalMismatches: [],
      pages: [],
    }),
    schemaImpl: async (target) => ({
      target,
      score: 100,
      entityCount: 1,
      eligibleCount: 1,
      invalidBlockCount: 0,
      summary: "1/1 entities satisfy Rich Results required fields (0 invalid block(s)).",
      entities: [{ type: "SoftwareApplication", eligible: true, missingRequired: [], missingRecommended: [] }],
      invalidBlocks: [],
    }),
    mapsAuditImpl: async (target) => ({ target, score: 85, findings: [] }),
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const html = await (await fetch(`${base}/`)).text();
    for (const label of ["Live Audit", "Omni-Presence", "Full Crawl", "Schema", "Maps 90-Day", "Compare", "Fix", "Blog", "Backlinks"]) {
      assert.ok(html.includes(label), `Missing studio tab: ${label}`);
    }

    const health = await (await fetch(`${base}/api/health`)).json();
    assert.equal(health.tabs, 9);

    const post = (p, body) =>
      fetch(`${base}${p}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }).then((r) => r.json());

    const pres = await post("/api/presence", { name: "Demo", liveExternal: false });
    assert.equal(pres.report.presenceScore, 88);

    const crawl = await post("/api/crawl", { url: "https://example.com", maxPages: 5 });
    assert.equal(crawl.report.healthScore, 95);

    const schema = await post("/api/schema", { target: "https://example.com" });
    assert.equal(schema.report.score, 100);

    const maps = await post("/api/maps", { name: "Demo Clinic", city: "Istanbul", auditTarget: "https://example.com" });
    assert.equal(maps.plan.platforms.length, 7);
    assert.equal(maps.localAudit.score, 85);

    const rules = await post("/api/rules", { target: "cursor" });
    assert.equal(rules.specCount, 7);
    assert.match(rules.content, /alwaysApply: true/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("MCP exposes geo_pseo_plan as the 16th tool", async () => {
  const list = await handleMcpMessage({ jsonrpc: "2.0", id: 50, method: "tools/list" });
  assert.equal(list.result.tools.length, 16);
  assert.ok(list.result.tools.some((t) => t.name === "geo_pseo_plan"));

  const call = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 51,
    method: "tools/call",
    params: {
      name: "geo_pseo_plan",
      arguments: {
        siteUrl: "https://cmp.example",
        template: "comparison",
        format: "mdx",
        rows: [
          { productA: "geo-check", productB: "PaidTool", category: "SEO CLI", pricingA: "$0 MIT", pricingB: "$199/mo", summary: "Open-source CLI vs subscription suite." },
        ],
      },
    },
  });
  const payload = JSON.parse(call.result.content[0].text);
  assert.equal(payload.plan.totalPages, 1);
  assert.equal(payload.plan.template, "comparison");
  assert.equal(payload.plan.format, "mdx");
});
