import { resolve } from "node:path";
import { installAgentSkills, listBundledSkills, validateSkillSuite } from "../../skills.js";
import { EVIDENCE_RULES, OFFICIAL_SPECS, exportAgentRules } from "../../specs.js";

export function skills(options) {
  const { positionals, lang, skillFilter, asJson, force } = options;
  const action = positionals[0] || "list";
  if (action === "list") {
    const skills = listBundledSkills();
    if (asJson) {
      console.log(JSON.stringify(skills, null, 2));
    } else {
      const tr = lang === "tr";
      console.log(
        tr
          ? "\n=== geo-check Turk Toresi SEO & AI Gorunurluk Skill Paketi ===\n"
          : "\n=== geo-check Turkish Heritage SEO & AI Visibility Skill Suite ===\n"
      );
      for (const s of skills) {
        const badge = s.flagship ? (tr ? " [ANA SKILL]" : " [FLAGSHIP]") : "";
        console.log(`- ${s.name}${badge}: ${tr ? s.trTitle : s.title}`);
        console.log(`    ${tr ? s.trDescription : s.description}`);
      }
      console.log(
        tr
          ? "\nKurulum: npx -y github:DevBruceWayne/geo-check skills install . [--skill fatih,piri]"
          : "\nInstall: npx -y github:DevBruceWayne/geo-check skills install . [--skill fatih,piri]"
      );
    }
    return 0;
  }
  if (action === "install") {
    const targetDir = resolve(positionals[1] || ".");
    try {
      const res = installAgentSkills(targetDir, { force, only: skillFilter });
      console.log(
        `Skills installed: ${res.installedPaths.length} created, ${res.skippedPaths.length} existing preserved.`
      );
      for (const p of res.installedPaths) console.log(`  [skill] ${p}`);
      return 0;
    } catch (err) {
      console.error(`Skills error: ${err.message}`);
      return 1;
    }
  }
  if (action === "validate") {
    const result = validateSkillSuite();
    if (asJson) {
      console.log(JSON.stringify(result, null, 2));
    } else if (result.ok) {
      console.log(`OK: All ${result.checked} bundled skills passed structural validation.`);
    } else {
      console.error(`Skill validation failed (${result.errors.length} error(s) across ${result.checked} skills):`);
      for (const err of result.errors) console.error(`  [ERR] ${err}`);
    }
    return result.ok ? 0 : 1;
  }
  console.error(`Unknown skills action: ${action}. Use "list", "install", or "validate".`);
  return 1;
}

export function rules(options) {
  const { positionals, getFlagValue, lang, siteUrl, asJson, force } = options;
  const action = positionals[0] || "list";
  if (action === "list") {
    if (asJson) {
      console.log(
        JSON.stringify(
          {
            specs: OFFICIAL_SPECS,
            ruleCount: EVIDENCE_RULES.length,
            rules: EVIDENCE_RULES.map(({ matchPattern, ...rest }) => rest),
          },
          null,
          2
        )
      );
    } else {
      const tr = lang === "tr";
      console.log(
        tr
          ? "\n=== 7 Resmi Birincil Kaynak & 18 Kanıtlı Kural (geo-check Kanun) ===\n"
          : "\n=== 7 Official Primary Sources & 18 Traceable Rules (geo-check Kanun) ===\n"
      );
      for (const s of OFFICIAL_SPECS) {
        console.log(`- ${s.name}: ${s.url}`);
        console.log(`    ${s.scope}`);
      }
      console.log(tr ? "\nÖrnek Kurallar:" : "\nTraceable Rules:");
      for (const r of EVIDENCE_RULES) {
        console.log(`  [${r.id}] ${tr ? r.trRule : r.rule}`);
        console.log(`      ${tr ? "Kaynak" : "Source"}: ${r.sourceName} (${r.sourceUrl})`);
      }
    }
    return 0;
  }
  if (action === "export") {
    const targetDir = resolve(positionals[1] || ".");
    const target = getFlagValue("--target") || "all";
    const res = exportAgentRules(targetDir, {
      target,
      siteUrl: siteUrl || "https://example.com",
      lang,
      force,
    });
    console.log(
      `Rules exported: ${res.created.length} created, ${res.skipped.length} existing preserved.`
    );
    for (const p of res.created) console.log(`  [rule] ${p}`);
    return 0;
  }
  console.error(`Unknown rules action: ${action}. Use "list" or "export".`);
  return 1;
}
