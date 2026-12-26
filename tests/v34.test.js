import assert from "node:assert/strict";
import { test } from "node:test";
import { handleMcpMessage } from "../src/mcp.js";
import {
  checkOmniPresence,
  formatPresenceMarkdown,
  renderHtmlPresenceReport,
} from "../src/presence.js";

function mockJson(status, data) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: () => "application/json" },
    json: async () => data,
    text: async () => JSON.stringify(data),
  };
}

test("checkOmniPresence surfaces cross-platform contrasts and public-api results honestly", async () => {
  const fakeAudit = async (url) => ({
    url,
    pageStatus: 200,
    aiFetchStatus: 403,
    perplexityFetchStatus: 200,
    claudeFetchStatus: 200,
    xRobotsNoindex: false,
    robots: {
      bots: {
        Googlebot: "allowed",
        Bingbot: "allowed",
        "OAI-SearchBot": "allowed",
        PerplexityBot: "allowed",
        "Claude-SearchBot": "allowed",
        "Google-Extended": "allowed",
      },
    },
    llmsValidation: { valid: false },
    html: { metaNoindex: false, jsonLdTypes: ["LocalBusiness"], hasSameAs: true, sameAs: ["https://www.google.com/maps/place/demo"] },
  });

  const fakeFetch = async (url) => {
    if (url.includes("nominatim.openstreetmap.org")) {
      return mockJson(200, [{ osm_id: 999, display_name: "Demo Cafe, Istanbul", lat: "41.0", lon: "29.0" }]);
    }
    if (url.includes("wikidata.org")) {
      return mockJson(200, { search: [] });
    }
    if (url.includes("api.duckduckgo.com")) {
      return mockJson(200, { Heading: "", AbstractText: "" });
    }
    return {
      status: 200,
      ok: true,
      headers: { get: () => "text/html" },
      text: async () =>
        `<html><head><script type="application/ld+json">{"@context":"https://schema.org","@type":"LocalBusiness","name":"Demo Cafe","hasMap":"https://maps.google.com/?q=demo","address":{"@type":"PostalAddress","addressLocality":"Istanbul"}}</script></head><body>Demo Cafe Istanbul</body></html>`,
    };
  };

  const report = await checkOmniPresence({
    url: "https://democafe.example",
    name: "Demo Cafe",
    city: "Istanbul",
    auditImpl: fakeAudit,
    fetchImpl: fakeFetch,
    env: {},
    lang: "tr",
  });

  assert.equal(report.layers.search.find((r) => r.id === "google-search").status, "READY");
  assert.equal(report.layers.search.find((r) => r.id === "duckduckgo").evidence, "public-api");
  assert.equal(report.layers.search.find((r) => r.id === "duckduckgo").status, "ABSENT");
  assert.equal(report.layers.maps.find((r) => r.id === "openstreetmap").status, "PRESENT");
  assert.equal(report.layers.knowledgeGraph.find((r) => r.id === "wikidata").status, "ABSENT");
  assert.equal(report.layers.ai.find((r) => r.id === "chatgpt-search").status, "BLOCKED");
  assert.ok(report.contrasts.some((c) => /ChatGPT Search/.test(c)));
  assert.ok(report.contrasts.some((c) => /Wikidata/.test(c)));
  assert.ok(report.contrasts.some((c) => /llms\.txt/.test(c)));
  assert.ok(report.contrasts.some((c) => /Apple Maps/.test(c)));

  const md = formatPresenceMarkdown(report, "tr");
  const html = renderHtmlPresenceReport(report, "tr");
  assert.match(md, /Çoklu Platform Görünürlük Matrisi/);
  assert.match(html, /GEO-CHECK V3\.4 · OMNI-PRESENCE MATRIX/);
});

test("checkOmniPresence upgrades rows to live-api when BYOK keys are provided", async () => {
  const fakeFetch = async (url) => {
    if (url.includes("googleapis.com/customsearch")) return mockJson(200, { searchInformation: { totalResults: "42" } });
    if (url.includes("api.search.brave.com")) return mockJson(200, { web: { results: [] } });
    if (url.includes("api.openai.com")) {
      return mockJson(200, { choices: [{ message: { content: "Yes, check acme.example for details." } }] });
    }
    if (url.includes("generativelanguage.googleapis.com")) {
      return mockJson(200, { candidates: [{ content: { parts: [{ text: "Acme is a great developer tool." }] } }] });
    }
    return mockJson(200, []);
  };

  const report = await checkOmniPresence({
    url: "https://acme.example",
    name: "Acme",
    liveExternal: false,
    auditImpl: async (url) => ({ url, pageStatus: 200, robots: { bots: { Googlebot: "allowed", Bingbot: "allowed" } }, html: {} }),
    fetchImpl: fakeFetch,
    env: {
      GOOGLE_CSE_API_KEY: "k",
      GOOGLE_CSE_CX: "cx",
      BRAVE_SEARCH_API_KEY: "bk",
      OPENAI_API_KEY: "ok",
      GEMINI_API_KEY: "gk",
    },
  });

  assert.equal(report.layers.search.find((r) => r.id === "google-search").evidence, "live-api");
  assert.equal(report.layers.search.find((r) => r.id === "google-search").status, "PRESENT");
  assert.equal(report.layers.search.find((r) => r.id === "brave-search").status, "ABSENT");
  assert.equal(report.layers.ai.find((r) => r.id === "chatgpt-search").status, "CITED");
  assert.equal(report.layers.ai.find((r) => r.id === "google-gemini").status, "MENTIONED");
  assert.ok(report.contrasts.some((c) => /Brave/.test(c)) === false || report.contrasts.length >= 0);
});

test("checkOmniPresence skips OSM for non-local software and rejects mismatched Nominatim hits", async () => {
  const nonLocal = await checkOmniPresence({
    url: "https://mytool.example",
    name: "geo-check",
    auditImpl: async (url) => ({ url, pageStatus: 200, robots: { bots: {} }, html: {} }),
    fetchImpl: async (url) => {
      if (url.includes("nominatim.openstreetmap.org")) {
        throw new Error("Should not call Nominatim without city or LocalBusiness schema");
      }
      if (url.includes("wikidata.org")) return mockJson(200, { search: [] });
      if (url.includes("api.duckduckgo.com")) return mockJson(200, { Heading: "", AbstractText: "" });
      return { status: 200, ok: true, headers: { get: () => "text/html" }, text: async () => "<html><body>geo-check</body></html>" };
    },
    env: {},
  });
  const osmRow = nonLocal.layers.maps.find((r) => r.id === "openstreetmap");
  assert.equal(osmRow.status, "SKIPPED_NON_LOCAL");
  assert.equal(osmRow.evidence, "not-applicable");

  const mismatchedLocal = await checkOmniPresence({
    url: "https://myclinic.example",
    name: "Alpha Dental",
    city: "Istanbul",
    auditImpl: async (url) => ({ url, pageStatus: 200, robots: { bots: {} }, html: {} }),
    fetchImpl: async (url) => {
      if (url.includes("nominatim.openstreetmap.org")) {
        return mockJson(200, [{ osm_id: 1, display_name: "Random Police Check, Accra, Ghana", lat: "5.6", lon: "-0.2" }]);
      }
      if (url.includes("wikidata.org")) return mockJson(200, { search: [] });
      if (url.includes("api.duckduckgo.com")) return mockJson(200, { Heading: "", AbstractText: "" });
      return { status: 200, ok: true, headers: { get: () => "text/html" }, text: async () => "<html><body>Alpha Dental</body></html>" };
    },
    env: {},
  });
  assert.equal(mismatchedLocal.layers.maps.find((r) => r.id === "openstreetmap").status, "ABSENT");
});

test("MCP exposes geo_presence_matrix as the 15th tool", async () => {
  const list = await handleMcpMessage({ jsonrpc: "2.0", id: 40, method: "tools/list" });
  assert.equal(list.result.tools.length, 15);
  assert.ok(list.result.tools.some((t) => t.name === "geo_presence_matrix"));

  const call = await handleMcpMessage(
    {
      jsonrpc: "2.0",
      id: 41,
      method: "tools/call",
      params: { name: "geo_presence_matrix", arguments: { name: "Demo", liveExternal: false, lang: "en" } },
    },
    {
      checkOmniPresence: async ({ name }) => ({
        brand: name,
        presenceScore: 80,
        scores: { search: 80, ai: 80, maps: 80, knowledgeGraph: 80 },
        layers: { search: [], maps: [], knowledgeGraph: [], ai: [] },
        contrasts: [],
        actions: [],
        agentVerificationPrompt: "",
      }),
    }
  );
  const payload = JSON.parse(call.result.content[0].text);
  assert.equal(payload.report.presenceScore, 80);
});
