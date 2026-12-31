import { runCitationCheck } from "../../cite.js";
import { generateCitationPromptPack } from "../../generators.js";

export function prompts(options) {
  const { positionals, lang, siteUrl, category, asJson } = options;
  const brand = positionals[0] || "";
  if (!brand) {
    console.error("Usage: geo-check prompts <brand> [--site-url <url>] [--category <cat>] [--json] [--lang en|tr]");
    return 1;
  }
  const pack = generateCitationPromptPack({ brand, siteUrl, category, lang });
  if (asJson) {
    console.log(JSON.stringify(pack, null, 2));
  } else {
    const tr = lang === "tr";
    console.log(
      tr
        ? `\n=== ${pack.brand} — AI Alıntı & Görünürlük Prompt Paketi ===`
        : `\n=== ${pack.brand} — AI Citation & Visibility Prompt Pack ===`
    );
    console.log(`${tr ? "Motorlar" : "Engines"}: ${pack.engines.join(", ")}`);
    console.log(`${tr ? "Puanlama" : "Rubric"}: ${pack.rubric}\n`);
    for (const p of pack.prompts) {
      console.log(`- [${p.stage}] ${p.prompt}`);
    }
  }
  return 0;
}

export async function cite(options) {
  const { positionals, getFlagValue, lang, siteUrl, category, asJson, dryRun } = options;
  const brand = positionals[0] || "";
  if (!brand) {
    console.error("Usage: geo-check cite <brand> [--site-url <url>] [--category <cat>] [--provider auto|perplexity|openai] [--dry-run] [--json] [--lang en|tr]");
    return 1;
  }
  const provider = getFlagValue("--provider") || "auto";
  const res = await runCitationCheck({ brand, siteUrl, category, lang, provider, dryRun });
  if (asJson) {
    console.log(JSON.stringify(res, null, 2));
  } else if (res.mode === "dry-run") {
    console.log(`\n=== AI Citation Check (${brand}) — DRY RUN ===`);
    console.log(res.instructions);
    for (const p of res.prompts) console.log(`  - [${p.stage}] ${p.prompt}`);
  } else {
    console.log(`\n=== AI Citation Check (${brand} via ${res.provider}) ===`);
    console.log(`Mention Rate: ${res.mentionRate}% (${res.mentionedCount}/${res.promptsChecked}) | Citation Rate: ${res.citationRate}% (${res.citedCount}/${res.promptsChecked})`);
    for (const r of res.results) {
      console.log(`  [${r.cited ? "CITED" : r.mentioned ? "MENTIONED" : "ABSENT"}] ${r.prompt}`);
    }
  }
  return 0;
}
