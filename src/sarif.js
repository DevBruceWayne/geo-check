/**
 * SARIF 2.1.0 report formatter for GitHub Code Scanning / Security tab integration.
 */

import { VERSION } from "./version.js";

function toSarifLevel(severity) {
  const s = String(severity || "").toLowerCase();
  if (s === "high" || s === "error") return "error";
  if (s === "medium" || s === "warning") return "warning";
  return "note";
}

/**
 * Convert a geo-check project or live URL audit report into SARIF 2.1.0 JSON.
 * @param {object} report
 */
export function formatSarifReport(report) {
  const isProject = report.mode === "project";
  const items = isProject
    ? (report.findings || []).map((f, idx) => ({
        ruleId: f.snippetKey ? `geo-check/${f.snippetKey}` : `geo-check/finding-${idx + 1}`,
        level: toSarifLevel(f.severity),
        message: { text: `${f.issue} — ${f.fix}` },
        locations: [
          {
            physicalLocation: {
              artifactLocation: { uri: String(f.file || ".") },
            },
          },
        ],
      }))
    : (report.fixes || []).map((fix, idx) => ({
        ruleId: `geo-check/live-${idx + 1}`,
        level: "warning",
        message: { text: String(fix) },
        locations: [
          {
            physicalLocation: {
              artifactLocation: { uri: String(report.url || "https://example.com") },
            },
          },
        ],
      }));

  return {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: {
            name: "geo-check",
            version: VERSION,
            informationUri: "https://github.com/DevBruceWayne/geo-check",
            rules: [],
          },
        },
        results: items,
      },
    ],
  };
}
