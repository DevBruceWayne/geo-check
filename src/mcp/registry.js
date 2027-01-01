import { auditUrlTool, auditProjectTool, compareUrlsTool, batchAuditTool } from "./tools/audits.js";
import { generateFixesTool, pingIndexNowTool, officialRulesTool, listSkillsTool } from "./tools/publishing.js";
import { citationPromptsTool, blogPlanTool, backlinkPlanTool, pseoPlanTool } from "./tools/content.js";
import { crawlSiteTool, validateSchemaTool, pageVitalsTool, keywordGapsTool, tieredLinksTool, eeatAuditTool } from "./tools/analysis.js";
import { mapsPlanTool, presenceMatrixTool } from "./tools/visibility.js";

// Preserve the order advertised by tools/list. Only metadata leaves the registry.
const tools = [
  auditUrlTool,
  auditProjectTool,
  compareUrlsTool,
  generateFixesTool,
  pingIndexNowTool,
  listSkillsTool,
  citationPromptsTool,
  batchAuditTool,
  blogPlanTool,
  backlinkPlanTool,
  officialRulesTool,
  crawlSiteTool,
  validateSchemaTool,
  mapsPlanTool,
  presenceMatrixTool,
  pseoPlanTool,
  pageVitalsTool,
  keywordGapsTool,
  tieredLinksTool,
  eeatAuditTool,
];

export const MCP_TOOLS = tools.map(({ name, description, inputSchema }) => ({
  name,
  description,
  inputSchema,
}));

const handlers = new Map();
for (const { name, run } of tools) {
  if (handlers.has(name)) throw new Error(`Duplicate MCP tool: ${name}`);
  if (typeof run !== "function") throw new Error(`Missing handler for MCP tool: ${name}`);
  handlers.set(name, run);
}

export function getToolHandler(name) {
  return handlers.get(name);
}
