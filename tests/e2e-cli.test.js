import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { VERSION } from "../src/version.js";

const BIN = resolve("bin/geo-check.js");

function runCli(args, cwd) {
  return spawnSync(process.execPath, [BIN, ...args], {
    cwd: cwd || resolve("."),
    encoding: "utf8",
    timeout: 20000,
  });
}

test("Real-user CLI E2E journey: version, doctor, init, blog, backlinks, rules, maps, pseo, schema, presence, badge", () => {
  const work = mkdtempSync(join(tmpdir(), "geo-e2e-cli-"));
  try {
    // 1. --version & doctor
    const ver = runCli(["--version"], work);
    assert.equal(ver.status, 0, ver.stderr);
    assert.equal(ver.stdout.trim(), VERSION);

    const doc = runCli(["doctor", "--json"], work);
    assert.equal(doc.status, 0, doc.stderr);
    const docJson = JSON.parse(doc.stdout);
    assert.equal(docJson.ok, true);
    assert.equal(docJson.checks.find((c) => c.id === "mcp-tools").ok, true);

    // 2. Fresh project init --apply + project --min-score 80
    const projDir = join(work, "my-app");
    mkdirSync(projDir, { recursive: true });
    writeFileSync(
      join(projDir, "package.json"),
      JSON.stringify({ name: "my-demo-app", version: "1.0.0", description: "Fast developer analytics tool." }, null, 2),
      "utf8"
    );
    writeFileSync(
      join(projDir, "README.md"),
      "# My Demo App\n\nFast developer analytics tool.\n\n## Quick Start\nnpm start\n\n## Features\n- Instant Error Tracking\n- Zero Config Dashboards\n",
      "utf8"
    );
    writeFileSync(
      join(projDir, "index.html"),
      `<!doctype html><html lang="en"><head><meta charset="utf-8" /><title>My Demo App — Fast Developer Analytics</title><meta name="description" content="Fast developer analytics tool with zero config dashboards and instant tracking." /><meta property="og:title" content="My Demo App" /><meta property="og:image" content="https://mydemo.example/og.png" /><script type="application/ld+json">{"@context":"https://schema.org","@type":"SoftwareApplication","name":"My Demo App","url":"https://mydemo.example/"}</script></head><body><h1>My Demo App</h1><p>Track errors, monitor latency across API endpoints, and ship faster with open-source analytics designed for small engineering teams. Deploy in under five minutes using standard HTTP ingestion, lightweight dashboards, and actionable alerts that keep production services healthy without expensive enterprise contracts or heavy browser scripts slowing down your users.</p><p>Built with transparent SQL storage, deterministic exports, and CI quality gates so developers own every metric from local development through production rollout.</p></body></html>`,
      "utf8"
    );

    const init = runCli(["init", projDir, "--site-url", "https://mydemo.example", "--apply"], work);
    assert.equal(init.status, 0, `${init.stdout}\n${init.stderr}`);
    assert.equal(existsSync(join(projDir, "GEO-PLAYBOOK.md")), true);
    assert.equal(existsSync(join(projDir, "geo-audit-report.html")), true);

    const projCheck = runCli(["project", projDir, "--min-score", "80"], work);
    assert.equal(projCheck.status, 0, `${projCheck.stdout}\n${projCheck.stderr}`);

    // 3. Blog workflow: write-drafts, lint, autolink --apply, cannibalize
    const draftsDir = join(projDir, "content", "blog");
    const blogPlan = runCli(["blog", projDir, "--site-url", "https://mydemo.example", "--write-drafts", draftsDir, "--json"], work);
    assert.equal(blogPlan.status, 0, blogPlan.stderr);
    assert.equal(JSON.parse(blogPlan.stdout).totalArticles, 12);

    const blogLint = runCli(["blog", draftsDir, "--lint", "--json"], work);
    assert.equal(blogLint.status, 0, blogLint.stderr);
    assert.ok(JSON.parse(blogLint.stdout).filesChecked >= 4);

    const blogLink = runCli(["blog", draftsDir, "--autolink", "--apply", "--json"], work);
    assert.equal(blogLink.status, 0, blogLink.stderr);

    const blogCann = runCli(["blog", draftsDir, "--cannibalize", "--json"], work);
    assert.equal(blogCann.status, 0, blogCann.stderr);
    assert.ok(JSON.parse(blogCann.stdout).filesScanned >= 4);

    // 4. Backlinks pack: verify show-hn.md does NOT contain boilerplate "Quick Start"
    const blDir = join(work, "backlinks");
    const bl = runCli(["backlinks", projDir, "--site-url", "https://mydemo.example", "--out-dir", blDir], work);
    assert.equal(bl.status, 0, bl.stderr);
    const showHn = readFileSync(join(blDir, "show-hn.md"), "utf8");
    assert.equal(/Quick Start/i.test(showHn), false, `show-hn.md leaked boilerplate heading: ${showHn}`);

    // 5. Rules export --target all
    const rules = runCli(["rules", "export", projDir, "--target", "all"], work);
    assert.equal(rules.status, 0, rules.stderr);
    assert.equal(existsSync(join(projDir, "SEO-GEO-OFFICIAL-RULES.md")), true);

    // 6. Maps 90-day pack (TR)
    const mapsDir = join(work, "maps-pack");
    const maps = runCli(
      ["maps", "Demo Clinic", "--city", "Istanbul", "--category", "Dental Clinic", "--site-url", "https://mydemo.example", "--out-dir", mapsDir, "--lang", "tr"],
      work
    );
    assert.equal(maps.status, 0, maps.stderr);
    assert.ok(existsSync(join(mapsDir, "local-business-schema.html")));
    assert.ok(existsSync(join(mapsDir, "MAPS-90-DAY-PLAYBOOK.md")));

    // 7. pSEO CSV -> out-dir
    const csvPath = join(work, "pseo.csv");
    writeFileSync(
      csvPath,
      [
        "city,service,neighborhood,priceRange,duration,highlight,localNotes,proof",
        'Istanbul,"SEO Audit","Levent","$400-$900","3 days","Full technical crawl, schema validation, and AI search bot readiness for B2B SaaS teams.","On-site workshops available near Levent metro for engineering leads.","62 audits delivered"',
        'Berlin,"AI Search Setup","Mitte","EUR 500-1,100","5 days","llms.txt authoring, agent-card deployment, and Bing/Brave independent index registration.","Remote Slack handoff tailored to Berlin startup engineering stacks.","44 setups shipped"',
      ].join("\n"),
      "utf8"
    );
    const pseoDir = join(work, "pseo-out");
    const pseo = runCli(["pseo", "--file", csvPath, "--site-url", "https://mydemo.example", "--brand", "MyDemo", "--out-dir", pseoDir, "--json"], work);
    assert.equal(pseo.status, 0, pseo.stderr);
    const pseoJson = JSON.parse(pseo.stdout);
    assert.equal(pseoJson.totalPages, 2);
    assert.equal(pseoJson.duplicateWarnings.length, 0);
    assert.equal(existsSync(join(pseoDir, "sitemap-pseo.xml")), true);

    // 8. Schema validator against repo docs/index.html
    const schema = runCli(["schema", resolve("docs/index.html"), "--min-score", "100"], work);
    assert.equal(schema.status, 0, `${schema.stdout}\n${schema.stderr}`);

    // 9. Omni-presence --offline --json
    const pres = runCli(["presence", "https://mydemo.example", "--name", "MyDemo", "--offline", "--json"], work);
    assert.equal(pres.status, 0, pres.stderr);
    assert.ok(JSON.parse(pres.stdout).layers.search.length >= 5);

    // 10. Badge --project --out
    const badgePath = join(work, "badge.svg");
    const badge = runCli(["badge", projDir, "--project", "--out", badgePath], work);
    assert.equal(badge.status, 0, badge.stderr);
    assert.match(readFileSync(badgePath, "utf8"), /<svg/);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});
