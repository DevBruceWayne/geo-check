/**
 * Optional geo-check.config.json loader and audit snapshot history/diff helper.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const MAX_HISTORY_ENTRIES = 30;

/**
 * Load geo-check.config.json from a project directory if present.
 * @param {string} [dir]
 * @returns {object | null}
 */
export function loadGeoConfig(dir = ".") {
  const cfgPath = join(resolve(dir), "geo-check.config.json");
  if (!existsSync(cfgPath)) return null;
  try {
    const parsed = JSON.parse(readFileSync(cfgPath, "utf8"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function getHistoryPath(dir) {
  return join(resolve(dir), ".geo-check", "history.json");
}

function readHistory(dir) {
  const filePath = getHistoryPath(dir);
  if (!existsSync(filePath)) return [];
  try {
    const parsed = JSON.parse(readFileSync(filePath, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Append an audit snapshot to .geo-check/history.json (keeps last 30 entries).
 * @param {string} dir
 * @param {object} record
 */
export function saveAuditSnapshot(dir, record) {
  const filePath = getHistoryPath(dir);
  const history = readHistory(dir);
  const entry = {
    timestamp: new Date().toISOString(),
    target: record.url || record.projectDir || record.name || "unknown",
    mode: record.mode || "live",
    score: record.score ?? 0,
    categories: record.categories
      ? Object.fromEntries(
          Object.entries(record.categories).map(([k, v]) => [k, v?.score ?? 0])
        )
      : {},
  };
  history.push(entry);
  const trimmed = history.slice(-MAX_HISTORY_ENTRIES);
  mkdirSync(join(resolve(dir), ".geo-check"), { recursive: true });
  writeFileSync(filePath, `${JSON.stringify(trimmed, null, 2)}\n`, "utf8");
  return entry;
}

/**
 * Compare the current audit result against the most recent matching snapshot.
 * @param {string} dir
 * @param {object} current
 */
export function diffWithLastSnapshot(dir, current) {
  const history = readHistory(dir);
  const target = current.url || current.projectDir || current.name || "unknown";
  const matching = [...history].reverse().find((h) => h.target === target);
  if (!matching) {
    return { hasPrevious: false, previousScore: null, delta: null, previousTimestamp: null, categoryDeltas: {} };
  }

  const currentScore = current.score ?? 0;
  const categoryDeltas = {};
  if (current.categories && matching.categories) {
    for (const [key, val] of Object.entries(current.categories)) {
      const prev = typeof matching.categories[key] === "number" ? matching.categories[key] : 0;
      const cur = typeof val?.score === "number" ? val.score : 0;
      categoryDeltas[key] = cur - prev;
    }
  }

  return {
    hasPrevious: true,
    previousScore: matching.score,
    delta: currentScore - matching.score,
    previousTimestamp: matching.timestamp || null,
    categoryDeltas,
  };
}
