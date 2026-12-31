import { existsSync } from "node:fs";
import { join } from "node:path";
import { MCP_TOOLS } from "../../mcp.js";
import { validateSkillSuite } from "../../skills.js";
import { EVIDENCE_RULES, OFFICIAL_SPECS } from "../../specs.js";
import { RUNTIME_DEPENDENCY_COUNT, VERSION } from "../../version.js";

export function doctor(options) {
  const { lang, asJson } = options;
  const nodeMajor = Number(process.versions.node.split(".")[0]);
  const skillCheck = validateSkillSuite();
  const byokKeys = [
    "PERPLEXITY_API_KEY",
    "OPENAI_API_KEY",
    "GEMINI_API_KEY",
    "GOOGLE_CSE_API_KEY",
    "BRAVE_SEARCH_API_KEY",
  ].reduce((acc, k) => {
    acc[k] = Boolean(process.env[k]);
    return acc;
  }, {});

  const checks = [
    { id: "node-version", ok: nodeMajor >= 18, detail: `Node ${process.versions.node} (requires >=18)` },
    { id: "zero-runtime-deps", ok: RUNTIME_DEPENDENCY_COUNT === 0, detail: `${RUNTIME_DEPENDENCY_COUNT} runtime dependencies` },
    { id: "skills-suite", ok: skillCheck.ok, detail: `${skillCheck.checked} skills checked (${skillCheck.errors.length} errors)` },
    { id: "mcp-tools", ok: MCP_TOOLS.length >= 19, detail: `${MCP_TOOLS.length} native MCP tools registered` },
    { id: "official-specs", ok: OFFICIAL_SPECS.length === 7 && EVIDENCE_RULES.length >= 18, detail: `${OFFICIAL_SPECS.length} specs / ${EVIDENCE_RULES.length} traceable rules` },
  ];
  const ok = checks.every((c) => c.ok);
  const report = {
    ok,
    version: VERSION,
    cwd: process.cwd(),
    hasConfig: existsSync(join(process.cwd(), "geo-check.config.json")),
    checks,
    byokKeys,
    errors: skillCheck.errors,
  };

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    const tr = lang === "tr";
    console.log(`\n=== geo-check v${VERSION} ${tr ? "Sistem Kontrolü (doctor)" : "Self-Check (doctor)"} ===`);
    for (const c of checks) {
      console.log(`  [${c.ok ? "OK" : "FAIL"}] ${c.id}: ${c.detail}`);
    }
    const setKeys = Object.entries(byokKeys).filter(([, v]) => v).map(([k]) => k);
    console.log(`  [INFO] byok-keys: ${setKeys.length ? setKeys.join(", ") : tr ? "yok (anahtarsız mod aktif)" : "none configured (keyless mode active)"}`);
    console.log(`  [INFO] config: ${report.hasConfig ? "geo-check.config.json found" : "not present (defaults used)"}`);
    if (!ok) {
      for (const err of skillCheck.errors) console.error(`  [ERR] ${err}`);
    }
  }
  return ok ? 0 : 1;
}
