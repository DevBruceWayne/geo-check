/**
 * Programmatic API exports for geo-check v1.0.0.
 */

export {
  AI_BOTS,
  analyzeHtml,
  auditSite,
  detectPlatform,
  discoverInternalUrls,
  parseRobotsTxt,
  scoreAudit,
} from "./audit.js";

export {
  generateFixes,
  generateIndexNowKey,
  generateLocalPack,
  generateVisibilityPlaybook,
} from "./generators.js";

export { INDEXNOW_ENDPOINT, buildIndexNowPayload, submitIndexNow } from "./indexnow.js";

export {
  addAuditScriptToPackageJson,
  applyProjectFixes,
  auditLocalProject,
  discoverMonorepoWebApps,
} from "./project.js";

export { formatMarkdownReport, renderHtmlAuditReport } from "./report.js";

export { BUNDLED_SKILL_DIR, installAgentSkills } from "./skills.js";
