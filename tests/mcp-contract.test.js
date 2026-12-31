import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { test } from "node:test";
import { handleMcpMessage } from "../src/index.js";

test("MCP stdio recovers from malformed JSON and keeps notifications silent", () => {
  const input = [
    "{",
    JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
    JSON.stringify({ jsonrpc: "2.0", id: 0, method: "ping" }),
  ].join("\n") + "\n";
  const result = spawnSync(process.execPath, [resolve("bin/geo-check.js"), "mcp"], {
    input,
    encoding: "utf8",
    timeout: 15000,
  });
  assert.equal(result.status, 0, result.stderr);
  const lines = result.stdout.trim().split("\n").map((line) => JSON.parse(line));
  assert.equal(lines.length, 2);
  assert.equal(lines[0].id, null);
  assert.equal(lines[0].error.code, -32700);
  assert.deepEqual(lines[1], { jsonrpc: "2.0", id: 0, result: {} });
});

test("MCP only dispatches registered tool names", async () => {
  for (const name of ["constructor", "toString", "__proto__"]) {
    const response = await handleMcpMessage({
      jsonrpc: "2.0", id: name, method: "tools/call", params: { name },
    });
    assert.equal(response.id, name);
    assert.equal(response.error.code, -32602);
  }
});

test("MCP distinguishes invalid arguments from tool execution errors", async () => {
  const request = { jsonrpc: "2.0", id: "audit", method: "tools/call" };
  const deps = {
    auditLocalProject() {
      throw new Error("Project unavailable");
    },
  };
  const name = "geo_audit_project";
  const invalid = await handleMcpMessage({ ...request, params: { name, arguments: {} } }, deps);
  assert.equal(invalid.error.code, -32602);

  const failed = await handleMcpMessage({
    ...request, params: { name, arguments: { projectDir: "." } },
  }, deps);
  assert.equal(failed.id, request.id);
  assert.equal(failed.result.isError, true);
  assert.match(failed.result.content[0].text, /Project unavailable/);
});
