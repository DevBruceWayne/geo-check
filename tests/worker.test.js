import assert from "node:assert/strict";
import { test } from "node:test";
import worker, { auditUrlLite, isBlockedHost } from "../workers/live-audit/worker.js";

test("isBlockedHost rejects localhost, private IPv4, link-local, and IPv6 loopback", () => {
  for (const bad of ["localhost", "sub.localhost", "printer.local", "metadata.google.internal", "127.0.0.1", "10.0.0.1", "172.16.5.4", "192.168.1.10", "169.254.169.254", "::1", "fe80::1"]) {
    assert.equal(isBlockedHost(bad), true, `Expected blocked host: ${bad}`);
  }
  for (const good of ["example.com", "cloudflare.com", "devbrucewayne.github.io"]) {
    assert.equal(isBlockedHost(good), false, `Expected allowed host: ${good}`);
  }
});

test("auditUrlLite blocks SSRF URLs and scores compliant sites 100/100", async () => {
  await assert.rejects(() => auditUrlLite("http://127.0.0.1/admin"), /blocked/i);
  await assert.rejects(() => auditUrlLite("http://169.254.169.254/latest/meta-data/"), /blocked/i);
  await assert.rejects(() => auditUrlLite("file:///etc/passwd"), /Only http/i);

  const mockRes = (body, contentType = "text/plain") => ({
    ok: true,
    status: 200,
    headers: { get: (k) => (k.toLowerCase() === "content-type" ? contentType : "") },
    text: async () => body,
  });

  const filler = Array.from({ length: 220 }, (_, i) => (i === 10 ? "2026" : "word")).join(" ");
  const fakeFetch = async (url) => {
    if (url.endsWith("/robots.txt")) return mockRes("User-agent: *\nAllow: /\n");
    if (url.endsWith("/sitemap.xml")) return mockRes('<?xml version="1.0"?><urlset><url><loc>https://ok.example/</loc></url></urlset>', "application/xml");
    if (url.endsWith("/llms.txt")) return mockRes("# OK\n> Great open-source tool with complete documentation.\n", "text/markdown");
    if (url.endsWith("/llms-full.txt")) return mockRes("# OK Full\n> Expanded reference documentation covering every command, flag, and workflow.\n", "text/markdown");
    if (url.endsWith("/.well-known/agent-card.json")) return mockRes(JSON.stringify({ name: "ok", url: "https://ok.example/" }), "application/json");
    return mockRes(
      `<!doctype html><html><head><title>OK Example Site</title><meta name="description" content="Complete SEO and AI visibility reference site for live worker testing." /><link rel="canonical" href="https://ok.example/" /><meta property="og:title" content="OK" /><script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"OK"}</script></head><body><h1>OK</h1><p>${filler}</p></body></html>`,
      "text/html"
    );
  };

  const report = await auditUrlLite("https://ok.example/", fakeFetch);
  assert.equal(report.score, 100);
  assert.equal(report.fixes.length, 0);
  assert.equal(report.files.agentCard, true);
});

test("worker fetch handles OPTIONS, /api/health, and SSRF 400 with CORS", async () => {
  const pre = await worker.fetch(new Request("https://worker.test/api/audit", { method: "OPTIONS" }));
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get("Access-Control-Allow-Origin"), "*");

  const health = await worker.fetch(new Request("https://worker.test/api/health"));
  assert.equal(health.status, 200);
  const hJson = await health.json();
  assert.equal(hJson.ok, true);

  const blocked = await worker.fetch(new Request("https://worker.test/api/audit?url=http://10.0.0.1/"));
  assert.equal(blocked.status, 400);

  const headHealth = await worker.fetch(new Request("https://worker.test/api/health", { method: "HEAD" }));
  assert.equal(headHealth.status, 200);
  assert.equal(await headHealth.text(), "");
  assert.equal(headHealth.headers.get("Access-Control-Allow-Methods"), "GET, HEAD, OPTIONS");

  const headBadge = await worker.fetch(new Request("https://worker.test/api/badge?url=http://10.0.0.1/", { method: "HEAD" }));
  assert.equal(headBadge.status, 400);
  assert.equal(await headBadge.text(), "");
});
