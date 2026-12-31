import { VERSION } from "../version.js";
import { commands } from "./registry.js";

export function printHelp() {
  const listing = Object.entries(commands)
    .map(([name, { usage, description }]) =>
      `  geo-check ${name}${usage ? " " + usage : ""}\n      ${description}`
    )
    .join("\n\n");

  console.log(`geo-check v${VERSION} — Zero-dependency SEO & AI Search Visibility (GEO) Toolkit

Subcommands:
${listing}

Options:
  --version, -v   Print version (${VERSION})
  --help, -h      Show this help message

Config:
  Automatically reads ./geo-check.config.json (siteUrl, urls, minScore, crawl, lang) when present.`);
}
