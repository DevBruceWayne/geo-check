import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { MCP_PROTOCOL_VERSION, MCP_TOOLS } from "../src/mcp.js";
import { VERSION } from "../src/version.js";

const REPO_ROOT = resolve(".");

test("npm pack tarball installs offline and runs --version, doctor, and MCP stdio handshake", () => {
  const work = mkdtempSync(join(tmpdir(), "geo-pack-e2e-"));
  const consumer = join(work, "consumer");
  mkdirSync(consumer, { recursive: true });

  try {
    const pack = spawnSync("npm", ["pack", "--pack-destination", work], {
      cwd: REPO_ROOT,
      encoding: "utf8",
      timeout: 30000,
    });
    assert.equal(pack.status, 0, `${pack.stdout}\n${pack.stderr}`);

    const tgzName = readdirSync(work).find((f) => f.endsWith(".tgz"));
    assert.ok(tgzName, "Expected npm pack to produce a .tgz file");
    const tgzPath = join(work, tgzName);

    writeFileSync(
      join(consumer, "package.json"),
      JSON.stringify({ name: "geo-consumer-test", version: "1.0.0", private: true }, null, 2),
      "utf8"
    );

    const install = spawnSync(
      "npm",
      ["install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund", tgzPath],
      {
        cwd: consumer,
        encoding: "utf8",
        timeout: 30000,
      }
    );
    assert.equal(install.status, 0, `${install.stdout}\n${install.stderr}`);

    const installedBin = join(consumer, "node_modules", ".bin", "geo-check");

    const ver = spawnSync(installedBin, ["--version"], {
      cwd: consumer,
      encoding: "utf8",
      timeout: 15000,
    });
    assert.equal(ver.status, 0, ver.stderr);
    assert.equal(ver.stdout.trim(), VERSION);

    const doc = spawnSync(installedBin, ["doctor", "--json"], {
      cwd: consumer,
      encoding: "utf8",
      timeout: 15000,
    });
    assert.equal(doc.status, 0, doc.stderr);
    const docJson = JSON.parse(doc.stdout);
    assert.equal(docJson.ok, true);
    assert.equal(docJson.checks.find((c) => c.id === "mcp-tools").ok, true);
    assert.match(docJson.checks.find((c) => c.id === "skills-suite").detail, /10 skills checked/);

    const mcpInput = [
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: MCP_PROTOCOL_VERSION } }),
      JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
      JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
    ].join("\n") + "\n";

    const mcp = spawnSync(installedBin, ["mcp"], {
      cwd: consumer,
      input: mcpInput,
      encoding: "utf8",
      timeout: 15000,
    });
    assert.equal(mcp.status, 0, mcp.stderr);
    const lines = mcp.stdout.trim().split("\n").map((l) => JSON.parse(l));
    assert.equal(lines.length, 2);
    assert.equal(lines[0].result.serverInfo.name, "geo-check");
    assert.equal(lines[0].result.serverInfo.version, VERSION);
    assert.deepEqual(lines[1].result.tools, MCP_TOOLS);

    // Resolve the installed package via its public entry point, outside the checkout.
    const api = spawnSync(process.execPath, ["--input-type=module", "-e", `
      import { handleMcpMessage } from "@devbrucewayne/geo-check";
      const response = await handleMcpMessage({
        jsonrpc: "2.0", id: 0, method: "tools/call", params: { name: "geo_list_skills" },
      });
      console.log(response.result.content[0].text);
    `], { cwd: consumer, encoding: "utf8", timeout: 15000 });
    assert.equal(api.status, 0, api.stderr);
    assert.ok(JSON.parse(api.stdout).skills.some((skill) => skill.name === "geo-visibility"));
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});
