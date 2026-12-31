import { loadGeoConfig } from "../config.js";
import { VERSION } from "../version.js";
import { parseArgs } from "./args.js";
import { printHelp } from "./help.js";
import { commands } from "./registry.js";

/** Resolve legacy invocations before loading the selected command's engines. */
export async function runCli(argv) {
  if (argv.includes("--version") || argv.includes("-v")) {
    console.log(VERSION);
    return 0;
  }

  const options = parseArgs(argv, loadGeoConfig());
  const { subcommand, args, projectFlagDir, positionals } = options;
  const help = args.includes("--help") || args.includes("-h");
  if (subcommand !== "mcp" && (help || (!subcommand && !projectFlagDir && !positionals.length))) {
    printHelp();
    return help ? 0 : 1;
  }

  // --project <dir> also worked in URL mode. Other commands (e.g. badge)
  // have their own meaning for --project and must keep control of it.
  let name = subcommand || "audit";
  if (projectFlagDir && (name === "audit" || name === "fix")) name = "project";

  const run = await commands[name].load();
  return (await run(options)) ?? 0;
}
