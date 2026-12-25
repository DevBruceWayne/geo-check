/**
 * Installs bundled AI Agent Skills into .claude/skills/ and .agents/skills/.
 */

import { cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const BUNDLED_SKILL_DIR = resolve(HERE, "..", "skills", "geo-visibility");

/**
 * Copy the bundled geo-visibility skill pack into a target project directory
 * for Claude Code (.claude/skills) and Codex/Cursor/Antigravity (.agents/skills).
 * @param {string} projectDir
 * @param {{ force?: boolean }} opts
 * @returns {{ installedPaths: string[], skippedPaths: string[] }}
 */
export function installAgentSkills(projectDir, { force = false } = {}) {
  const root = resolve(projectDir);
  if (!existsSync(BUNDLED_SKILL_DIR)) {
    throw new Error(`Bundled skill directory not found: ${BUNDLED_SKILL_DIR}`);
  }

  const targets = [
    join(root, ".claude", "skills", "geo-visibility"),
    join(root, ".agents", "skills", "geo-visibility"),
  ];

  const installedPaths = [];
  const skippedPaths = [];

  for (const dest of targets) {
    if (existsSync(join(dest, "SKILL.md")) && !force) {
      skippedPaths.push(dest);
      continue;
    }
    mkdirSync(dirname(dest), { recursive: true });
    cpSync(BUNDLED_SKILL_DIR, dest, { recursive: true, force: true });
    installedPaths.push(dest);
  }

  return { installedPaths, skippedPaths };
}
