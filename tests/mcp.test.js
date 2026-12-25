import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import test from "node:test";
import { MCP_PROTOCOL_VERSION, MCP_TOOLS, handleMcpMessage } from "../src/mcp.js";
import { VERSION } from "../src/version.js";

test("handleMcpMessage handles initialize, ping, notifications, tools/list, and errors", async () => {
  const init = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: MCP_PROTOCOL_VERSION },
  });
  assert.equal(init.result.protocolVersion, MCP_PROTOCOL_VERSION);
  assert.equal(init.result.serverInfo.name, "geo-check");
  assert.equal(init.result.serverInfo.version, VERSION);

  const notif = await handleMcpMessage({ jsonrpc: "2.0", method: "notifications/initialized" });
  assert.equal(notif, null);

  const ping = await handleMcpMessage({ jsonrpc: "2.0", id: 2, method: "ping" });
  assert.deepEqual(ping.result, {});

  const list = await handleMcpMessage({ jsonrpc: "2.0", id: 3, method: "tools/list" });
  assert.equal(list.result.tools.length, MCP_TOOLS.length);
  assert.equal(list.result.tools.length, 11);

  const unknown = await handleMcpMessage({ jsonrpc: "2.0", id: 4, method: "nope/missing" });
  assert.equal(unknown.error.code, -32601);

  const badTool = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 5,
    method: "tools/call",
    params: { name: "nonexistent_tool", arguments: {} },
  });
  assert.equal(badTool.error.code, -32602);
});

test("handleMcpMessage executes geo_list_skills, geo_generate_fixes, geo_citation_prompts, geo_ping_indexnow, and geo_audit_project", async () => {
  const skillsRes = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 10,
    method: "tools/call",
    params: { name: "geo_list_skills", arguments: { lang: "tr" } },
  });
  const skillsPayload = JSON.parse(skillsRes.result.content[0].text);
  assert.equal(skillsPayload.skills.length, 10);

  const fixRes = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 11,
    method: "tools/call",
    params: { name: "geo_generate_fixes", arguments: { url: "https://example.com", framework: "next" } },
  });
  const fixPayload = JSON.parse(fixRes.result.content[0].text);
  assert.ok(fixPayload.files["app/robots.ts"]);

  const promptRes = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 12,
    method: "tools/call",
    params: { name: "geo_citation_prompts", arguments: { brand: "geo-check", lang: "en" } },
  });
  const promptPayload = JSON.parse(promptRes.result.content[0].text);
  assert.equal(promptPayload.prompts.length, 8);

  const idxRes = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 13,
    method: "tools/call",
    params: {
      name: "geo_ping_indexnow",
      arguments: {
        host: "example.com",
        key: "0123456789abcdef0123456789abcdef",
        urls: ["https://example.com/"],
      },
    },
  });
  const idxPayload = JSON.parse(idxRes.result.content[0].text);
  assert.equal(idxPayload.dryRun, true);
  assert.equal(idxPayload.ok, true);

  const batchRes = await handleMcpMessage(
    {
      jsonrpc: "2.0",
      id: 15,
      method: "tools/call",
      params: { name: "geo_batch_audit", arguments: { urls: ["https://b.test", "https://a.test"], lang: "en" } },
    },
    {
      auditSite: async (url) => ({
        url,
        score: url.includes("a.test") ? 94 : 61,
        categories: {
          crawlers: { score: 20, max: 20 },
          schema: { score: url.includes("a.test") ? 15 : 0, max: 15 },
          aiNative: { score: url.includes("a.test") ? 11 : 0, max: 15 },
        },
        fixes: url.includes("a.test") ? ["Missing agent-card.json"] : ["Missing JSON-LD"],
      }),
    }
  );
  const batchPayload = JSON.parse(batchRes.result.content[0].text);
  assert.equal(batchPayload.batch.count, 2);
  assert.equal(batchPayload.batch.results[0].url, "https://a.test");
  assert.ok(batchPayload.markdown.includes("https://a.test"));

  const blogRes = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 16,
    method: "tools/call",
    params: {
      name: "geo_blog_plan",
      arguments: { projectDir: resolve("examples/nextjs-app-router"), siteUrl: "https://example.com", lang: "en" },
    },
  });
  const blogPayload = JSON.parse(blogRes.result.content[0].text);
  assert.equal(blogPayload.plan.totalArticles, 12);

  const blRes = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 17,
    method: "tools/call",
    params: {
      name: "geo_backlink_plan",
      arguments: { projectDir: resolve("examples/nextjs-app-router"), siteUrl: "https://example.com", lang: "en" },
    },
  });
  const blPayload = JSON.parse(blRes.result.content[0].text);
  assert.ok(blPayload.plan.directoryCount >= 25);

  const rulesRes = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 18,
    method: "tools/call",
    params: {
      name: "geo_official_rules",
      arguments: { target: "cursor", siteUrl: "https://example.com", lang: "en" },
    },
  });
  const rulesPayload = JSON.parse(rulesRes.result.content[0].text);
  assert.equal(rulesPayload.specs.length, 7);
  assert.ok(rulesPayload.content.includes("alwaysApply: true"));

  const projRes = await handleMcpMessage({
    jsonrpc: "2.0",
    id: 14,
    method: "tools/call",
    params: {
      name: "geo_audit_project",
      arguments: { projectDir: resolve("examples/nextjs-app-router") },
    },
  });
  const projPayload = JSON.parse(projRes.result.content[0].text);
  assert.equal(projPayload.score, 100);
});

test("bin/geo-check.js mcp performs real stdio JSON-RPC handshake", () => {
  const input = [
    JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: MCP_PROTOCOL_VERSION } }),
    JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
    JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
  ].join("\n") + "\n";

  const proc = spawnSync(process.execPath, [resolve("bin/geo-check.js"), "mcp"], {
    input,
    encoding: "utf8",
  });
  assert.equal(proc.status, 0);
  const lines = proc.stdout.trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(lines.length, 2);
  assert.equal(lines[0].result.serverInfo.name, "geo-check");
  assert.equal(lines[1].result.tools.length, 11);
});
