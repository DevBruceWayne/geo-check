import { resolve } from "node:path";
import { startDashboardServer } from "../../server.js";

export async function serve(options) {
  const { positionals, getFlagValue } = options;
  const port = Number(getFlagValue("--port") || 4321);
  const defaultDir = resolve(positionals[0] || ".");
  await startDashboardServer({ port, defaultDir });
  return 0;
}
