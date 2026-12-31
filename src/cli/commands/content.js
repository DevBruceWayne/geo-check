import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  findBrokenOutboundLinks,
  formatBacklinkPlanMarkdown,
  generateBacklinkArchitecture,
  verifyBacklinkMentions,
  writeBacklinkPack,
} from "../../backlinks.js";
import {
  detectBlogCannibalization,
  formatBlogPlanMarkdown,
  generateBlogArchitecture,
  lintBlogContent,
  suggestInternalLinks,
  writeBlogScaffolds,
} from "../../blog.js";
import { formatPseoMarkdown, generatePseoPages, writePseoPack } from "../../pseo.js";

export function blog(options) {
  const { args, positionals, getFlagValue, lang, siteUrl, asJson, withApply } = options;
  const targetDir = resolve(positionals[0] || ".");
  if (args.includes("--cannibalize")) {
    const staleDays = Number(getFlagValue("--stale-days") || 180);
    const res = detectBlogCannibalization(targetDir, { staleDays, lang });
    if (asJson) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      console.log(`\n=== Blog Cannibalization & Freshness (${res.filesScanned} file(s), ${res.conflictCount} conflict(s), ${res.staleCount} stale) ===`);
      for (const c of res.conflicts) {
        console.log(`  [CONFLICT ${Math.round(c.similarity * 100)}%] "${c.titleA}" <-> "${c.titleB}" (${c.sharedTerms.join(", ")})`);
      }
      for (const s of res.staleArticles) {
        console.log(`  [STALE ${s.ageDays}d] ${s.title} (last: ${s.lastDate})`);
      }
    }
    return 0;
  }
  if (args.includes("--autolink")) {
    const res = suggestInternalLinks(targetDir, { apply: withApply, lang });
    if (asJson) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      console.log(`\n=== Blog Internal Links (${res.filesScanned} file(s), ${res.orphanFiles.length} orphan(s), ${res.suggestionCount} suggestion(s), ${res.appliedFiles.length} applied) ===`);
      for (const s of res.suggestions.slice(0, 20)) {
        console.log(`  [+] ${s.sourceFile} -> [${s.targetTitle}](${s.targetRoute}) (${s.reason})`);
      }
    }
    return 0;
  }
  if (args.includes("--lint")) {
    const lintRes = lintBlogContent(targetDir, lang);
    if (asJson) {
      console.log(JSON.stringify(lintRes, null, 2));
    } else {
      console.log(`\n=== Blog Content Lint (${lintRes.filesChecked} file(s), avg ${lintRes.averageScore}/100) ===`);
      for (const f of lintRes.files) {
        console.log(`  ${f.score}/100  ${f.file} (${f.wordCount} words)`);
        for (const i of f.issues) console.log(`    [ISSUE] ${i}`);
        for (const w of f.warnings) console.log(`    [WARN]  ${w}`);
      }
    }
    return 0;
  }
  const plan = generateBlogArchitecture(targetDir, { siteUrl: siteUrl || "https://example.com", lang, audience: getFlagValue("--audience") });
  const draftsDir = getFlagValue("--write-drafts");
  if (draftsDir) {
    const written = writeBlogScaffolds(plan, draftsDir, { siteUrl: plan.siteUrl, lang });
    if (!asJson) {
      console.log(`MDX drafts: ${written.created.length} created, ${written.skipped.length} preserved in ${written.outDir}`);
      for (const p of written.created) console.log(`  [+] ${p}`);
    }
  }
  if (asJson) {
    console.log(JSON.stringify(plan, null, 2));
  } else {
    console.log(formatBlogPlanMarkdown(plan, lang));
  }
  return 0;
}

export async function backlinks(options) {
  const { positionals, getFlagValue, getAllFlagValues, lang, siteUrl, outDir, asJson } = options;
  const brokenTarget = getFlagValue("--broken");
  if (brokenTarget) {
    const concurrency = Number(getFlagValue("--concurrency") || 5);
    const res = await findBrokenOutboundLinks(brokenTarget, { concurrency, lang });
    if (asJson) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      console.log(`\n=== Broken Outbound Links: ${res.pageUrl} (${res.brokenCount}/${res.checkedCount} broken) ===`);
      for (const b of res.brokenLinks) console.log(`  [${b.status || "ERR"}] ${b.url}`);
      if (res.outreachDraft) console.log(`\n--- Outreach Draft ---\n${res.outreachDraft}`);
    }
    return 0;
  }
  const verifyDomain = getFlagValue("--verify");
  if (verifyDomain) {
    const filePath = getFlagValue("--file");
    let sources = getAllFlagValues("--url").filter(Boolean);
    if (filePath && existsSync(filePath)) {
      sources = [
        ...sources,
        ...readFileSync(filePath, "utf8")
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l && !l.startsWith("#")),
      ];
    }
    const res = await verifyBacklinkMentions(verifyDomain, sources);
    if (asJson) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      console.log(`\n=== Backlink Verification for ${res.targetDomain} (${res.liveCount}/${res.checkedCount} live, ${res.dofollowCount} dofollow) ===`);
      for (const r of res.results) {
        console.log(`  [${r.live ? r.rel.toUpperCase() : "MISSING"}] ${r.sourceUrl} (HTTP ${r.status || "ERR"})`);
      }
    }
    return 0;
  }
  const targetDir = resolve(positionals[0] || ".");
  const plan = generateBacklinkArchitecture(targetDir, { siteUrl: siteUrl || "https://example.com", lang });
  if (outDir) {
    const written = writeBacklinkPack(plan, outDir);
    if (!asJson) {
      console.log(`Backlink pack written (${written.created.length} files) to: ${written.outDir}`);
      for (const p of written.created) console.log(`  [+] ${p}`);
    }
  }
  if (asJson) {
    console.log(JSON.stringify(plan, null, 2));
  } else {
    console.log(formatBacklinkPlanMarkdown(plan, lang));
  }
  return 0;
}

export function pseo(options) {
  const { positionals, getFlagValue, lang, siteUrl, outDir, asJson } = options;
  const filePath = getFlagValue("--file") || positionals[0] || "";
  if (!filePath) {
    console.error("Usage: geo-check pseo --file <data.csv|json> [--site-url <url>] [--brand <name>] [--template city-service|comparison|directory] [--format html|mdx] [--base-path </guides>] [--max-similarity <0-1>] [--out-dir <dir>] [--md] [--json] [--lang en|tr]");
    return 1;
  }
  const maxSimRaw = getFlagValue("--max-similarity");
  const plan = generatePseoPages(filePath, {
    siteUrl: siteUrl || "https://example.com",
    brand: getFlagValue("--brand") || "",
    template: getFlagValue("--template") || "city-service",
    format: getFlagValue("--format") || "html",
    basePath: getFlagValue("--base-path") || "/guides",
    maxSimilarity: maxSimRaw ? Number(maxSimRaw) : 0.70,
    lang,
  });
  if (outDir) {
    const written = writePseoPack(plan, outDir);
    if (!asJson) {
      console.log(`pSEO pack written (${written.created.length} files) to: ${written.outDir}`);
      for (const p of written.created) console.log(`  [+] ${p}`);
    }
  }
  if (asJson) {
    console.log(
      JSON.stringify(
        {
          ...plan,
          pages: plan.pages.map(({ content, jsonLd, ...meta }) => meta),
        },
        null,
        2
      )
    );
  } else {
    console.log(formatPseoMarkdown(plan, lang));
  }
  return 0;
}
