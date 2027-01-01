/**
 * Programmatic API exports for geo-check.
 */

export { VERSION } from "./version.js";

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
  extractRobotsSitemaps,
  parseSitemapXml,
  parseXRobotsTag,
  validateAgentCard,
  validateLlmsTxt,
} from "./sitemap.js";

export {
  compareAudits,
  formatCompareMarkdown,
  renderHtmlCompareReport,
} from "./compare.js";

export {
  formatBatchMarkdown,
  renderHtmlBatchReport,
  runBatchAudit,
} from "./batch.js";

export { buildBadgeMarkdown, renderScoreBadgeSvg } from "./badge.js";

export {
  detectBlogCannibalization,
  extractProjectProfile,
  formatBlogPlanMarkdown,
  generateBlogArchitecture,
  lintBlogContent,
  renderBlogDraftMdx,
  suggestInternalLinks,
  writeBlogScaffolds,
} from "./blog.js";

export {
  DIRECTORY_CATALOG,
  analyzeInternalLinkGraph,
  findBrokenOutboundLinks,
  formatBacklinkPlanMarkdown,
  generateBacklinkArchitecture,
  verifyBacklinkMentions,
  writeBacklinkPack,
} from "./backlinks.js";

export {
  crawlSite,
  fetchWithRedirectChain,
  formatCrawlMarkdown,
  renderHtmlCrawlReport,
} from "./crawl.js";

export {
  SCHEMA_RULES,
  extractJsonLdBlocks,
  formatSchemaMarkdown,
  validateSchemaEntities,
} from "./schema.js";

export {
  MAPS_PLATFORMS,
  auditLocalSiteSignals,
  formatMapsPlanMarkdown,
  generateLocalMapsPlan,
  renderHtmlMapsReport,
  writeMapsPack,
} from "./maps.js";

export {
  checkOmniPresence,
  formatPresenceMarkdown,
  renderHtmlPresenceReport,
} from "./presence.js";

export {
  formatPseoMarkdown,
  generatePseoPages,
  parsePseoDataset,
  writePseoPack,
} from "./pseo.js";

export {
  analyzePageVitalsHtml,
  auditPageVitals,
  formatVitalsMarkdown,
} from "./vitals.js";

export {
  analyzeKeywordsFromHtml,
  auditPageKeywords,
  formatKeywordsMarkdown,
} from "./keywords.js";

export {
  analyzeTieredLinks,
  buildTieredLinkArchitecture,
  classifyPageTier,
  computeSemanticSimilarity,
  formatTieredLinksMarkdown,
  parseGscCsv,
  renderHtmlTieredLinksReport,
} from "./links.js";

export {
  analyzeEeatWebMcpHtml,
  auditPageEeat,
  formatEeatMarkdown,
} from "./eeat.js";

export { runCitationCheck } from "./cite.js";
export { formatSarifReport } from "./sarif.js";
export { createDashboardServer, startDashboardServer } from "./server.js";

export {
  EVIDENCE_RULES,
  OFFICIAL_SPECS,
  attachCitationsToFindings,
  exportAgentRules,
  generateAgentRulesFile,
} from "./specs.js";

export {
  diffWithLastSnapshot,
  loadGeoConfig,
  saveAuditSnapshot,
} from "./config.js";

export {
  generateCitationPromptPack,
  generateFixes,
  generateFrameworkFixes,
  generateIndexNowKey,
  generateLocalPack,
  generateVisibilityPlaybook,
} from "./generators.js";

export { INDEXNOW_ENDPOINT, buildIndexNowPayload, submitIndexNow } from "./indexnow.js";

export {
  MCP_PROTOCOL_VERSION,
  MCP_TOOLS,
  handleMcpMessage,
  startMcpServer,
} from "./mcp.js";

export {
  addAuditScriptToPackageJson,
  applyProjectFixes,
  auditLocalProject,
  discoverMonorepoWebApps,
} from "./project.js";

export { formatMarkdownReport, renderHtmlAuditReport } from "./report.js";

export {
  BUNDLED_SKILLS_ROOT,
  BUNDLED_SKILL_DIR,
  SKILL_CATALOG,
  installAgentSkills,
  listBundledSkills,
  validateSkillSuite,
} from "./skills.js";
