import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { auditSite } from "../../audit.js";
import { buildBadgeMarkdown, renderScoreBadgeSvg } from "../../badge.js";
import { generateVisibilityPlaybook } from "../../generators.js";
import {
  addAuditScriptToPackageJson,
  applyProjectFixes,
  auditLocalProject,
  discoverMonorepoWebApps,
} from "../../project.js";
import { installAgentSkills } from "../../skills.js";
import { formatSarifReport } from "../../sarif.js";
import { writeHtml, printProjectResult } from "../audit-output.js";

function scanProject(targetDir, lang) {
  const initial = auditLocalProject(targetDir, lang);
  if (!initial.entryFile) {
    const subApps = discoverMonorepoWebApps(targetDir);
    if (subApps.length > 0) {
      return subApps.map((d) => auditLocalProject(d, lang));
    }
  }
  return [initial];
}

export function project(options) {
  const {
    args, positionals, lang, siteUrl, minScore, projectFlagDir, htmlOut, asSarif, withApply,
    withIndexNowKey, force,
  } = options;
  const targetDir = resolve(projectFlagDir || positionals[0] || ".");

  if (withApply) {
    const applied = applyProjectFixes(targetDir, {
      siteUrl: siteUrl || "https://example.com",
      force,
      withIndexNowKey,
    });
    console.log(
      lang === "tr"
        ? `Eksik dosyalar yazildi (${applied.created.length} olusturuldu, ${applied.skipped.length} mevcut dosya korundu):`
        : `Applied fixes (${applied.created.length} created, ${applied.skipped.length} existing preserved):`
    );
    for (const f of applied.created) console.log(`  [+] ${f}`);
  }
  if (args.includes("--init-script")) {
    const ok = addAuditScriptToPackageJson(targetDir);
    console.log(ok ? 'Added "geo:audit" script to package.json' : "No package.json found; skipped --init-script");
  }

  const projList = scanProject(targetDir, lang);
  const primary = projList[0];

  if (args.includes("--playbook")) {
    const playbookPath = join(targetDir, "GEO-PLAYBOOK.md");
    writeFileSync(
      playbookPath,
      generateVisibilityPlaybook({
        name: primary.name,
        siteUrl: siteUrl || "https://your-domain.com",
        stack: primary.stack,
      }),
      "utf8"
    );
    console.log(`Playbook written to: ${playbookPath}`);
  }
  if (htmlOut) writeHtml(htmlOut, primary, options);

  if (asSarif) {
    console.log(JSON.stringify(formatSarifReport(primary), null, 2));
    if (
      minScore !== null &&
      projList.filter((item) => item.seoApplicable !== false && typeof item.score === "number").some((item) => item.score < minScore)
    ) {
      return 1;
    }
    return 0;
  }

  printProjectResult(projList, options);
  if (
    minScore !== null &&
    projList.filter((item) => item.seoApplicable !== false && typeof item.score === "number").some((item) => item.score < minScore)
  ) {
    return 1;
  }
  return 0;
}

export function init(options) {
  const {
    positionals, lang, siteUrl, minScore, skillFilter, htmlOut, withApply, withIndexNowKey,
    force,
  } = options;
  const targetDir = resolve(positionals[0] || ".");
  mkdirSync(targetDir, { recursive: true });

  const skillRes = installAgentSkills(targetDir, { force, only: skillFilter });
  console.log(
    `AI Agent skills installed: ${skillRes.installedPaths.length} created, ${skillRes.skippedPaths.length} existing preserved (${skillRes.skillsInstalled.join(", ") || "already installed"}).`
  );
  for (const p of skillRes.installedPaths) console.log(`  [skill] ${p}`);

  const scriptAdded = addAuditScriptToPackageJson(targetDir);
  if (scriptAdded) {
    console.log('Added "geo:audit" script to package.json');
  }

  if (withApply) {
    const applied = applyProjectFixes(targetDir, {
      siteUrl: siteUrl || "https://your-domain.com",
      force,
      withIndexNowKey,
    });
    console.log(`Applied fixes: ${applied.created.length} created, ${applied.skipped.length} existing preserved.`);
    for (const f of applied.created) console.log(`  [+] ${f}`);
  }

  const projList = scanProject(targetDir, lang);
  const primary = projList[0];

  const playbookPath = join(targetDir, "GEO-PLAYBOOK.md");
  writeFileSync(
    playbookPath,
    generateVisibilityPlaybook({
      name: primary.name,
      siteUrl: siteUrl || "https://your-domain.com",
      stack: primary.stack,
    }),
    "utf8"
  );
  console.log(`Playbook written to: ${playbookPath}`);

  const reportPath = htmlOut || join(targetDir, "geo-audit-report.html");
  writeHtml(reportPath, primary, options);

  printProjectResult(projList, options);
  if (
    minScore !== null &&
    projList.filter((item) => item.seoApplicable !== false && typeof item.score === "number").some((item) => item.score < minScore)
  ) {
    return 1;
  }
  return 0;
}

export async function badge(options) {
  const { args, positionals, getFlagValue, lang, siteUrl } = options;
  const target = positionals[0] || siteUrl || ".";
  const isProjectMode = args.includes("--project");
  const outSvg = getFlagValue("--out");
  const label = getFlagValue("--label") || "GEO Score";

  let score = 0;
  if (isProjectMode) {
    const projList = scanProject(resolve(target), lang);
    score = projList[0]?.score ?? 0;
  } else {
    const res = await auditSite(target, lang);
    score = res.score ?? 0;
  }

  const svg = renderScoreBadgeSvg(score, { label });
  if (outSvg) {
    mkdirSync(dirname(outSvg), { recursive: true });
    writeFileSync(outSvg, svg, "utf8");
    console.log(`SVG badge written to: ${outSvg}`);
    console.log(buildBadgeMarkdown({ score, svgPath: outSvg }));
  } else {
    process.stdout.write(svg);
  }
  return 0;
}
