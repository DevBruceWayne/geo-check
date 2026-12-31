import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export function writeHtmlReport({ htmlOut, asJson }, html, label) {
  mkdirSync(dirname(htmlOut), { recursive: true });
  writeFileSync(htmlOut, html, "utf8");
  if (!asJson) console.log(`HTML ${label} Report written to: ${htmlOut}`);
}

// Always emit the report, including when the score fails a CI threshold.
export function printScoredReport({ asJson, lang, minScore }, report, formatMarkdown, score = report.score) {
  console.log(asJson ? JSON.stringify(report, null, 2) : formatMarkdown(report, lang));
  return minScore !== null && score < minScore ? 1 : 0;
}
