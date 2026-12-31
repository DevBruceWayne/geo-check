import { isCommand } from "./registry.js";

const VALUE_FLAGS = new Set([
  "--out-dir",
  "--lang",
  "--min-score",
  "--html",
  "--site-url",
  "--crawl",
  "--host",
  "--key",
  "--key-location",
  "--skill",
  "--framework",
  "--category",
  "--file",
  "--concurrency",
  "--out",
  "--label",
  "--policy",
  "--write-drafts",
  "--max-pages",
  "--broken",
  "--verify",
  "--stale-days",
  "--city",
  "--phone",
  "--address",
  "--competitors",
  "--hours",
  "--audit",
  "--name",
  "--provider",
  "--port",
  "--audience",
  "--target",
  "--template",
  "--format",
  "--base-path",
  "--brand",
  "--max-similarity",
  "--type",
  "--money",
  "--gsc",
  "--min-similarity",
  "--url",
]);

/**
 * Parse a single invocation without reading the filesystem or process.argv.
 * Keep repeated values in order, even when flags and targets are interleaved.
 */
export function parseArgs(argv, config = null) {
  const subcommand = isCommand(argv[0]) ? argv[0] : "";
  const args = subcommand ? argv.slice(1) : argv;
  const positionals = [];
  const values = new Map();
  // In badge mode --project selects a local scan. Its target stays positional.
  const takesValue = (flag) => flag === "--project" ? subcommand !== "badge" : VALUE_FLAGS.has(flag);

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (takesValue(arg) && i + 1 < args.length) {
      if (!values.has(arg)) values.set(arg, []);
      values.get(arg).push(args[i + 1]);
    }
    if (!arg.startsWith("-") && !takesValue(args[i - 1])) {
      positionals.push(arg);
    }
  }

  const getAllFlagValues = (flag) => values.get(flag) || [];
  const getFlagValue = (flag) => getAllFlagValues(flag)[0] || "";
  const lang = getFlagValue("--lang") || config?.lang;
  const crawl = getFlagValue("--crawl");
  const minScore = getFlagValue("--min-score");
  const skills = getFlagValue("--skill");

  return {
    subcommand,
    args,
    positionals,
    config,
    getFlagValue,
    getAllFlagValues,
    lang: lang === "tr" ? "tr" : "en",
    siteUrl: getFlagValue("--site-url") || config?.siteUrl || "",
    crawlLimit: crawl ? Math.max(0, Number(crawl)) : Number(config?.crawl || 0),
    minScore: minScore ? Number(minScore) : typeof config?.minScore === "number" ? config.minScore : null,
    skillFilter: skills ? skills.split(",").map((s) => s.trim()).filter(Boolean) : null,
    outDir: getFlagValue("--out-dir"),
    projectFlagDir: getFlagValue("--project"),
    htmlOut: getFlagValue("--html"),
    category: getFlagValue("--category"),
    asJson: args.includes("--json"),
    asMd: args.includes("--md"),
    asSarif: args.includes("--sarif"),
    withApply: args.includes("--apply"),
    withIndexNowKey: args.includes("--with-indexnow-key"),
    withDiff: args.includes("--diff"),
    withSaveHistory: args.includes("--save-history"),
    dryRun: args.includes("--dry-run"),
    force: args.includes("--force"),
  };
}
