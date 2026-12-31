/**
 * JSON-RPC 2.0 and newline-delimited stdio transport for the native MCP server.
 * Tool implementations return data. Only this layer writes protocol messages.
 */
import { createInterface } from "node:readline";
import { InvalidToolArguments } from "./mcp/arguments.js";
import { getToolHandler, MCP_TOOLS } from "./mcp/registry.js";
import { VERSION } from "./version.js";

export { MCP_TOOLS };
export const MCP_PROTOCOL_VERSION = "2024-11-05";

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id, result };
}

function jsonRpcError(id, code, message) {
  return { jsonrpc: "2.0", id, error: { code, message } };
}

function toolText(obj) {
  return {
    content: [
      {
        type: "text",
        text: typeof obj === "string" ? obj : JSON.stringify(obj, null, 2),
      },
    ],
  };
}

/**
 * Pure async JSON-RPC 2.0 handler for MCP messages (easy to unit test without stdio).
 * Returns null for notifications (messages without id).
 * @param {object} msg
 * @param {object} [deps]
 */
export async function handleMcpMessage(msg, deps = {}) {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    return jsonRpcError(msg?.id ?? null, -32600, "Invalid JSON-RPC 2.0 request.");
  }

  const hasId = Object.prototype.hasOwnProperty.call(msg, "id") && msg.id !== undefined;
  const id = hasId ? msg.id : null;
  const method = msg.method;
  const params = msg.params || {};

  // Notifications require no response
  if (method.startsWith("notifications/") || !hasId) {
    return null;
  }

  if (method === "initialize") {
    return jsonRpcResult(id, {
      protocolVersion: MCP_PROTOCOL_VERSION,
      capabilities: { tools: {} },
      serverInfo: {
        name: "geo-check",
        version: VERSION,
      },
    });
  }

  if (method === "ping") {
    return jsonRpcResult(id, {});
  }

  if (method === "tools/list") {
    return jsonRpcResult(id, { tools: MCP_TOOLS });
  }

  if (method === "tools/call") {
    const name = params.name;
    const args = params.arguments;
    if (typeof name !== "string" || !name) {
      return jsonRpcError(id, -32602, "Tool name is required.");
    }
    if (args !== undefined && (typeof args !== "object" || args === null || Array.isArray(args))) {
      return jsonRpcError(id, -32602, "Tool arguments must be an object.");
    }
    const run = getToolHandler(name);
    if (!run) return jsonRpcError(id, -32602, `Unknown tool: ${name}`);

    const input = args || {};
    const lang = input.lang === "tr" ? "tr" : "en";
    try {
      const data = await run(input, { lang, deps });
      return jsonRpcResult(id, toolText(data));
    } catch (err) {
      if (err instanceof InvalidToolArguments) return jsonRpcError(id, -32602, err.message);
      return jsonRpcResult(id, {
        isError: true,
        content: [{ type: "text", text: `Error: ${err?.message || String(err)}` }],
      });
    }
  }

  return jsonRpcError(id, -32601, `Method not found: ${method}`);
}

/**
 * Start the newline-delimited JSON-RPC 2.0 MCP server on stdin/stdout.
 * Never write non-JSON text to stdout.
 */
export function startMcpServer() {
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      process.stdout.write(`${JSON.stringify(jsonRpcError(null, -32700, "Parse error."))}\n`);
      return;
    }
    const response = await handleMcpMessage(parsed);
    if (response !== null) {
      process.stdout.write(`${JSON.stringify(response)}\n`);
    }
  });
}
