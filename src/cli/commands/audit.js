import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { auditSite } from "../../audit.js";
import { generateFrameworkFixes, generateFixes, generateLocalPack } from "../../generators.js";
import { formatSarifReport } from "../../sarif.js";
import { printHelp } from "../help.js";
import { writeHtml, printLiveResults } from "../audit-output.js";

export async function audit(options) {
  const {
    subcommand, args, positionals, config, getFlagValue, lang, siteUrl, crawlLimit, minScore,
    outDir, htmlOut, asJson, asMd, asSarif,
  } = options;
  const targetUrls =
    positionals.length > 0
      ? positionals
      : Array.isArray(config?.urls) && config.urls.length > 0
        ? config.urls
        : siteUrl
          ? [siteUrl]
          : [];

  if (targetUrls.length === 0) {
    printHelp();
    return 1;
  }

  let results = await Promise.all(targetUrls.map((url) => auditSite(url, lang)));

  if (crawlLimit > 0 && results.length > 0) {
    const extraUrls = (results[0].internalUrls || [])
      .filter((u) => !targetUrls.includes(u))
      .slice(0, crawlLimit);
    if (extraUrls.length > 0) {
      const extraResults = await Promise.all(extraUrls.map((url) => auditSite(url, lang)));
      results = [...results, ...extraResults];
    }
  }

  if (htmlOut) writeHtml(htmlOut, results[0], options);

  const withFix = args.includes("--fix");
  const withLocal = args.includes("--local");
  if (subcommand === "fix" || withFix || withLocal) {
    const primary = results[0];
    const doFix = subcommand === "fix" ? !withLocal || withFix : withFix;
    const framework = getFlagValue("--framework");
    const policy = getFlagValue("--policy") === "search-only" ? "search-only" : "open";
    let generated = {};
    try {
      generated = {
        ...(doFix
          ? framework
            ? generateFrameworkFixes(primary, framework, { policy })
            : generateFixes(primary, { policy })
          : {}),
        ...(withLocal ? generateLocalPack(primary) : {}),
      };
    } catch (err) {
      console.error(`Fix generation error: ${err.message}`);
      return 1;
    }
    if (outDir) {
      mkdirSync(outDir, { recursive: true });
      for (const [name, content] of Object.entries(generated)) {
        const dest = join(outDir, name);
        mkdirSync(dirname(dest), { recursive: true });
        writeFileSync(dest, content, "utf8");
      }
      console.log(lang === "tr" ? `Hazir dosyalar yazildi: ${outDir}` : `Generated files written to: ${outDir}`);
    } else {
      console.log(lang === "tr" ? "\n=== Hazir SEO, GEO & Harita Dosyalari ===" : "\n=== Generated SEO, GEO & Maps Files ===");
      for (const [name, content] of Object.entries(generated)) {
        console.log(`\n--- ${name} ---\n${content}`);
      }
    }
    if (!asJson && !asMd && minScore === null) return 0;
  }

  if (asSarif) {
    console.log(JSON.stringify(formatSarifReport(results[0]), null, 2));
    if (minScore !== null && results.some((r) => r.score < minScore)) return 1;
    return 0;
  }

  printLiveResults(results, options);

  if (minScore !== null && results.some((r) => r.score < minScore)) {
    return 1;
  }
  return 0;
}
