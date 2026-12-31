# Contributing to `geo-check`

Thank you for helping improve open-source SEO & AI search visibility.

## Core Principles
1. **Zero external runtime dependencies** — use built-in Node.js >= 18 modules only.
2. **Self-contained agent skills** — every folder under `skills/<name>/` must keep its own `references/*.md` with zero `../` cross-skill links.
3. **No fabricated data or private leaks** — never commit API keys, credentials, or private project data.

## Local Development

Run commands from the repository root with Node.js 18 or newer. No install or build step is needed.
Try an offline audit with the bundled example first.

```bash
node ./bin/geo-check.js --help
node ./bin/geo-check.js project ./examples/nextjs-app-router --min-score 100
node ./bin/geo-check.js skills validate
node --test
```

## Where to make a change

| Goal | Start here |
| --- | --- |
| Change an audit or report | The feature module in [src/](src/), such as [vitals.js](src/vitals.js). Both CLI and MCP use the same engine. |
| Add a command or flag | [CLI registry](src/cli/registry.js), [argument parser](src/cli/args.js) and [command modules](src/cli/commands/). |
| Add an MCP tool | [Tool definitions](src/mcp/tools/) and the [ordered registry](src/mcp/registry.js). |
| Change an integration | [Local Studio](src/server.js), [GitHub Action](action.yml) or [live audit Worker](workers/live-audit/). The Worker has its own runtime. |
| Expose a JavaScript API | [src/index.js](src/index.js) is the public package entry point. |
| Update an agent skill | Its own folder under [skills/](skills/) and the [skill catalog](src/skills.js). |
| Update the website | [docs/](docs/) is the GitHub Pages site. [examples/](examples/) contains local audit fixtures. |

### Follow a request

For a local page, run `node ./bin/geo-check.js vitals ./docs/index.html --json`.
[The launcher](bin/geo-check.js) passes arguments to [runCli](src/cli/run.js), which resolves the
command and loads [the analysis handlers](src/cli/commands/analysis.js). The `vitals` handler
calls `auditPageVitals` and formats the report. The launcher sets the process exit code so
piped output can finish writing.

The MCP tool [geo_page_vitals](src/mcp/tools/analysis.js) calls the same function.
[The transport](src/mcp.js) handles JSON-RPC, including notifications and errors.
To inspect the public tool schemas locally, send one JSON object per line.

```bash
printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | node ./bin/geo-check.js mcp
```

### Add a CLI command

1. Implement the behavior in a feature module. Keep argument parsing, terminal output and exit codes in the CLI.
2. Export a handler from the appropriate command module. Accept parsed options and return a numeric exit code. Use `usageError(options.subcommand)` for a missing target.
3. Add one entry with `load`, `usage` and `description` to the CLI registry. The lazy import keeps skill validation independent of command execution. Add value-taking flags to `VALUE_FLAGS` in the parser so their values stay out of positional targets.
4. Update the command table in the README. Test the output and exit status, including any score threshold, in [the CLI contract tests](tests/cli-contract.test.js).

### Add an MCP tool

1. Place `name`, `description`, `inputSchema` and `run` together in the appropriate tool module. Return plain data from `run(input, { lang, deps })` and keep stdout reserved for the transport.
2. Validate arguments before calling the engine. Throw `InvalidToolArguments` for invalid input (`-32602`). Other exceptions become tool results with `isError: true`. Use `deps` to substitute network calls in tests.
3. Append the tool to the registry. Both `tools/list` and `tools/call` use that registration. Update the README tool list and any count checks in CI, manifests and tests.
4. Cover valid and invalid calls in [the MCP contract tests](tests/mcp-contract.test.js). Run the offline package check to verify installed imports, the executable and the stdio handshake.

```bash
node --test tests/cli-contract.test.js tests/mcp-contract.test.js tests/docs-sync.test.js
node --test tests/pack-e2e.test.js
```

## Pull Request Checklist
- [ ] Unit tests added or updated under `tests/`.
- [ ] `node --test` passes with zero failures.
- [ ] `node ./bin/geo-check.js skills validate` passes (if touching `skills/`).
- [ ] Zero external dependencies added to `package.json`.
