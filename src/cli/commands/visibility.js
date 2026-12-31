import {
  auditLocalSiteSignals,
  formatMapsPlanMarkdown,
  generateLocalMapsPlan,
  renderHtmlMapsReport,
  writeMapsPack,
} from "../../maps.js";
import { checkOmniPresence, formatPresenceMarkdown, renderHtmlPresenceReport } from "../../presence.js";
import { printScoredReport, writeHtmlReport } from "../output.js";
import { usageError } from "../help.js";

export async function maps(options) {
  const {
    positionals, getFlagValue, lang, siteUrl, minScore, outDir, htmlOut, category, asJson,
  } = options;
  const rawPos = positionals[0] || "";
  const isPosUrl = /^https?:\/\//i.test(rawPos);
  const effectiveSiteUrl = siteUrl || (isPosUrl ? rawPos : "https://example.com");
  let businessName = getFlagValue("--name") || "";
  if (!businessName) {
    if (isPosUrl) {
      try {
        businessName = new URL(rawPos).hostname.replace(/^www\./, "");
      } catch {
        businessName = rawPos;
      }
    } else {
      businessName = rawPos;
    }
  }
  if (!businessName) return usageError(options.subcommand);
  const plan = generateLocalMapsPlan({
    name: businessName,
    city: getFlagValue("--city") || "Istanbul",
    category: category || "Local Business",
    siteUrl: effectiveSiteUrl,
    phone: getFlagValue("--phone") || "+90 212 000 00 00",
    address: getFlagValue("--address") || "Street Address, District",
    competitors: getFlagValue("--competitors") || "",
    hours: getFlagValue("--hours") || "Mo-Sa 09:00-19:00",
    lang,
  });
  const auditTarget = getFlagValue("--audit") || "";
  const localAudit = auditTarget
    ? await auditLocalSiteSignals(auditTarget, {
        name: plan.name,
        city: plan.city,
        phone: plan.nap.phone,
        lang,
      })
    : null;
  if (outDir) {
    const written = writeMapsPack(plan, outDir);
    if (!asJson) {
      console.log(`Maps 90-day pack written (${written.created.length} files) to: ${written.outDir}`);
      for (const p of written.created) console.log(`  [+] ${p}`);
    }
  }
  if (htmlOut) writeHtmlReport(options, renderHtmlMapsReport(plan, lang), "Maps");
  if (asJson) {
    console.log(JSON.stringify({ plan, localAudit }, null, 2));
  } else {
    console.log(formatMapsPlanMarkdown(plan, lang));
    if (localAudit) {
      console.log(`\n=== Local & Maps Site Signal Audit: ${localAudit.target} (${localAudit.score}/100) ===`);
      for (const f of localAudit.findings) console.log(`  [GAP] ${f}`);
    }
  }
  if (localAudit && minScore !== null && localAudit.score < minScore) return 1;
  return 0;
}

export async function presence(options) {
  const { args, positionals, getFlagValue, lang, siteUrl, htmlOut, category } = options;
  const rawTarget = positionals[0] || siteUrl || "";
  const targetName = getFlagValue("--name") || "";
  const entityType = getFlagValue("--type") || "auto";
  if (!rawTarget && !targetName) return usageError(options.subcommand);
  const report = await checkOmniPresence({
    url: rawTarget,
    name: targetName,
    city: getFlagValue("--city") || "",
    category: category || "",
    type: entityType,
    liveExternal: !args.includes("--offline"),
    lang,
  });
  if (htmlOut) writeHtmlReport(options, renderHtmlPresenceReport(report, lang), "Presence");
  return printScoredReport(options, report, formatPresenceMarkdown, report.presenceScore);
}
