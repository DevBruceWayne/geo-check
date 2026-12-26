import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  MAPS_PLATFORMS,
  auditLocalSiteSignals,
  formatMapsPlanMarkdown,
  generateLocalMapsPlan,
  renderHtmlMapsReport,
  writeMapsPack,
} from "../src/maps.js";
import { handleMcpMessage } from "../src/mcp.js";

test("MAPS_PLATFORMS includes all 7 major map ecosystems", () => {
  assert.equal(MAPS_PLATFORMS.length, 7);
  const ids = MAPS_PLATFORMS.map((p) => p.id);
  for (const required of [
    "google-maps",
    "apple-maps",
    "bing-places",
    "yandex-maps",
    "openstreetmap",
    "foursquare",
    "waze",
  ]) {
    assert.ok(ids.includes(required), `Missing platform: ${required}`);
  }
});

test("generateLocalMapsPlan creates 90-day plan, LocalBusiness JSON-LD, prompt, HTML, and pack files", () => {
  const plan = generateLocalMapsPlan({
    name: "Moda Dis Klinigi",
    city: "Istanbul",
    category: "Dentist",
    siteUrl: "https://modaclinic.example",
    phone: "+90 216 555 11 22",
    address: "Bahariye Cad. No:12, Kadikoy",
    competitors: ["Rival A", "Rival B"],
    lang: "tr",
  });

  assert.equal(plan.platforms.length, 7);
  assert.equal(plan.phases.length, 3);
  assert.equal(plan.localBusinessJsonLd["@type"], "LocalBusiness");
  assert.equal(plan.localBusinessJsonLd.address.addressCountry, "TR");
  assert.match(plan.agentCompetitorPrompt, /Rival A/);
  assert.match(plan.agentCompetitorPrompt, /Google Haritalar, Apple Haritalar ve Yandex Haritalar/);

  const md = formatMapsPlanMarkdown(plan, "tr");
  const html = renderHtmlMapsReport(plan, "tr");
  assert.match(md, /90 Günlük Harita & Yerel SEO Planı/);
  assert.match(html, /GEO-CHECK V3\.3 · 7-PLATFORM MAPS SEO/);

  const tmp = mkdtempSync(join(tmpdir(), "geo-v33-maps-"));
  try {
    const out = writeMapsPack(plan, tmp);
    assert.equal(out.created.length, 4);
    for (const f of out.created) {
      assert.equal(existsSync(f), true);
      assert.ok(readFileSync(f, "utf8").length > 50);
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("auditLocalSiteSignals scores 100/100 on compliant LocalBusiness page and flags missing signals", async () => {
  const compliantHtml = `<!doctype html><html><head>
    <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@type": "Dentist",
        "name": "Moda Clinic",
        "url": "https://modaclinic.example/",
        "telephone": "+90 216 555 11 22",
        "openingHours": "Mo-Sa 09:00-19:00",
        "hasMap": "https://www.google.com/maps/search/?api=1&query=Moda+Clinic+Istanbul",
        "address": { "@type": "PostalAddress", "streetAddress": "Bahariye", "addressLocality": "Istanbul" },
        "sameAs": ["https://instagram.com/modaclinic"]
      }
    </script>
  </head><body><h1>Moda Clinic — Istanbul</h1><a href="tel:+902165551122">Call +90 216 555 11 22</a></body></html>`;

  const pass = await auditLocalSiteSignals(compliantHtml, {
    name: "Moda Clinic",
    city: "Istanbul",
    phone: "+90 216 555 11 22",
  });
  assert.equal(pass.score, 100);
  assert.equal(pass.findings.length, 0);

  const fail = await auditLocalSiteSignals("<html><body><h1>Hello</h1></body></html>");
  assert.equal(fail.score, 0);
  assert.ok(fail.findings.length >= 6);
});

test("MCP exposes geo_maps_plan as the 14th tool", async () => {
  const list = await handleMcpMessage({ jsonrpc: "2.0", id: 30, method: "tools/list" });
  assert.equal(list.result.tools.length, 14);
  assert.ok(list.result.tools.some((t) => t.name === "geo_maps_plan"));

  const call = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 31,
    method: "tools/call",
    params: {
      name: "geo_maps_plan",
      arguments: {
        name: "Acme Coffee",
        city: "Istanbul",
        category: "Coffee Shop",
        siteUrl: "https://acmecoffee.example",
        auditTarget: "<html><body><h1>Acme Coffee</h1></body></html>",
        lang: "en",
      },
    },
  });
  const payload = JSON.parse(call.result.content[0].text);
  assert.equal(payload.plan.platforms.length, 7);
  assert.equal(payload.localAudit.score, 0);
});
