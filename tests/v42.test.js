import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { analyzeHtml, detectPlatform, scoreAudit } from "../src/audit.js";
import { checkOmniPresence, formatPresenceMarkdown } from "../src/presence.js";
import { auditLocalProject, classifyProjectRole, discoverMonorepoWebApps } from "../src/project.js";
import { SCHEMA_RULES, validateSchemaEntities } from "../src/schema.js";
import { generateAgentRulesFile } from "../src/specs.js";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CLI_PATH = join(REPO_ROOT, "bin", "geo-check.js");

test("v4.2: analyzeHtml distinguishes WCAG decorative alt='' from missing alt and extracts sameAs URLs", () => {
  const html = `<!doctype html>
  <html lang="en"><head>
    <title>Acme Learning App</title>
    <meta name="description" content="Complete learning platform with interactive practice and daily study tasks." />
    <link rel="canonical" href="https://acme.example/" />
    <meta property="og:title" content="Acme Learning App" />
    <script type="application/ld+json">
      {"@context":"https://schema.org","@type":"Organization","name":"Acme","url":"https://acme.example","sameAs":["https://x.com/acme","https://apps.apple.com/app/id123"]}
    </script>
  </head><body>
    <h1>Learn faster</h1>
    <p>Acme delivers structured practice sessions, instant explanations, weekly progress reviews, and focused daily tasks designed for learners who want clear, measurable improvement across every core subject without distractions, ads, or bloated dashboards on desktop and mobile web devices every day.</p>
    <ul><li>Practice</li><li>Review</li></ul>
    <img src="/hero.webp" alt="Acme dashboard preview" />
    <img src="/icon-1.webp" alt="" />
    <img src="/mascot.webp" alt="" aria-hidden="true" />
    <img src="/divider.webp" role="presentation" />
    <img src="/_next/image?url=%2Fstar.png" alt="" />
  </body></html>`;

  const parsed = analyzeHtml(html);
  assert.equal(parsed.imgCount, 5);
  assert.equal(parsed.imgsWithAlt, 1);
  assert.equal(parsed.decorativeImgs, 4);
  assert.equal(parsed.missingAltImgs, 0);
  assert.equal(parsed.meaningfulImgCount, 1);
  assert.deepEqual(parsed.sameAs, ["https://x.com/acme", "https://apps.apple.com/app/id123"]);

  const scored = scoreAudit({
    html: parsed,
    robots: { bots: { "OAI-SearchBot": "allowed" } },
    aiFetchStatus: 200,
    sitemap: { valid: true },
    llmsValidation: { valid: true },
    llmsFullValidation: { valid: true },
    agentCardValidation: { valid: true },
  });
  assert.equal(scored.categories.citability.score, 10);
  assert.equal(scored.score, 100);

  // Missing alt attribute on meaningful images still penalizes citability
  const badHtml = `<html><body><ul><li>One</li></ul><img src="/a.png"><img src="/b.png"><img src="/c.png" alt="ok"></body></html>`;
  const badParsed = analyzeHtml(badHtml);
  assert.equal(badParsed.missingAltImgs, 2);
  assert.equal(badParsed.meaningfulImgCount, 3);
  const badScored = scoreAudit({ html: badParsed });
  assert.equal(badScored.categories.citability.score, 5);
});

test("v4.2: detectPlatform detects Next.js App Router without x-powered-by", () => {
  assert.deepEqual(detectPlatform('<img src="/_next/static/media/logo.webp" /><div id="app"></div>', {}), ["Next.js"]);
  assert.deepEqual(detectPlatform('<script>self.__next_f.push([1,"x"])</script>', { "cf-ray": "abc" }), ["Cloudflare", "Next.js"]);
  assert.deepEqual(detectPlatform('<img src="/_next/image?url=%2Fa.png" />', {}), ["Next.js"]);
});

test("v4.2: monorepo role intelligence skips Expo/RN, checks private-portal noindex, and reads Next verification", () => {
  const dir = mkdtempSync(join(tmpdir(), "geo-v42-mono-"));
  try {
    const landing = join(dir, "apps", "web", "landing");
    const admin = join(dir, "apps", "web", "backoffice");
    const portal = join(dir, "apps", "web", "partner-portal");
    const mobile = join(dir, "apps", "mobile");
    const tool = join(dir, "tools", "aso");

    mkdirSync(join(landing, "app"), { recursive: true });
    mkdirSync(join(admin, "app"), { recursive: true });
    mkdirSync(join(portal, "app"), { recursive: true });
    mkdirSync(join(mobile, "app"), { recursive: true });
    mkdirSync(tool, { recursive: true });

    writeFileSync(join(landing, "package.json"), JSON.stringify({ name: "@acme/landing", dependencies: { next: "15.0.0" } }));
    writeFileSync(
      join(landing, "app", "layout.tsx"),
      "export const metadata = { title: 'Acme', verification: { google: 'abc123', yandex: 'yx123' } };"
    );

    writeFileSync(join(admin, "package.json"), JSON.stringify({ name: "@acme/backoffice", dependencies: { next: "15.0.0" } }));
    writeFileSync(join(admin, "app", "layout.tsx"), "export const metadata = { title: 'Admin', robots: { index: false, follow: false } };");

    writeFileSync(join(portal, "package.json"), JSON.stringify({ name: "@acme/partner-portal", dependencies: { next: "15.0.0" } }));
    writeFileSync(join(portal, "app", "layout.tsx"), "export const metadata = { title: 'Portal' };");

    writeFileSync(join(mobile, "package.json"), JSON.stringify({ name: "@acme/mobile", dependencies: { expo: "52.0.0", react: "19.0.0" } }));
    writeFileSync(join(tool, "package.json"), JSON.stringify({ name: "@acme/aso", devDependencies: { vite: "6.0.0" } }));
    writeFileSync(join(tool, "index.html"), "<html></html>");

    const discovered = discoverMonorepoWebApps(dir);
    assert.ok(discovered.includes(landing));
    assert.ok(discovered.includes(admin));
    assert.ok(discovered.includes(portal));
    assert.equal(discovered.includes(mobile), false);
    assert.equal(discovered.includes(tool), false);

    const landingAudit = auditLocalProject(landing, "en");
    assert.equal(landingAudit.appRole, "public-web");
    assert.equal(landingAudit.seoApplicable, true);
    assert.equal(landingAudit.webmaster.google, true);
    assert.equal(landingAudit.webmaster.yandex, true);

    const adminAudit = auditLocalProject(admin, "en");
    assert.equal(adminAudit.appRole, "private-portal");
    assert.equal(adminAudit.seoApplicable, false);
    assert.equal(adminAudit.score, null);
    assert.equal(adminAudit.privacyProtected, true);
    assert.equal(adminAudit.findings.length, 0);

    const portalAudit = auditLocalProject(portal, "en");
    assert.equal(portalAudit.appRole, "private-portal");
    assert.equal(portalAudit.privacyProtected, false);
    assert.equal(portalAudit.findings.length, 1);

    const mobileAudit = auditLocalProject(mobile, "en");
    assert.equal(mobileAudit.appRole, "mobile-native");
    assert.equal(mobileAudit.stack, "Expo / React Native");
    assert.equal(mobileAudit.score, null);

    assert.equal(classifyProjectRole(tool, { name: "@acme/aso" }, "Vite Client-Side SPA"), "internal-tool");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v4.2: checkOmniPresence auto-detects SaaS/OSS profiles and skips physical map penalties", async () => {
  const saasAudit = async (url) => ({
    url,
    pageStatus: 200,
    aiFetchStatus: 200,
    perplexityFetchStatus: 200,
    claudeFetchStatus: 200,
    xRobotsNoindex: false,
    robots: {
      bots: {
        Googlebot: "allowed",
        Bingbot: "allowed",
        "OAI-SearchBot": "allowed",
        PerplexityBot: "allowed",
        "Claude-SearchBot": "allowed",
        "Google-Extended": "allowed",
      },
    },
    llmsValidation: { valid: true },
    html: {
      jsonLdTypes: ["Organization", "WebApplication", "MobileApplication"],
      hasSameAs: true,
      sameAs: ["https://apps.apple.com/app/id123", "https://x.com/acme"],
    },
  });

  const report = await checkOmniPresence({
    url: "https://acme.example",
    name: "Acme",
    liveExternal: false,
    auditImpl: saasAudit,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      headers: { get: () => "text/html" },
      text: async () => "<html><body>Acme</body></html>",
    }),
  });

  assert.equal(report.entityType, "saas");
  assert.equal(report.scores.maps, null);
  assert.ok(report.layers.maps.every((m) => m.status === "SKIPPED_NON_LOCAL"));
  assert.equal(report.layers.ecosystem.find((e) => e.id === "app-stores").status, "PRESENT");
  assert.equal(report.layers.ecosystem.find((e) => e.id === "social-authority").status, "PRESENT");
  assert.equal(report.contrasts.some((c) => /Apple Maps/i.test(c)), false);
  const md = formatPresenceMarkdown(report, "en");
  assert.match(md, /Digital Ecosystem/);
  assert.match(md, /Maps: N\/A/);
});

test("v4.2: schema validator supports WebApplication, MobileApplication, ItemList, Course, EducationalOrganization", async () => {
  for (const t of ["WebApplication", "MobileApplication", "ItemList", "Course", "EducationalOrganization"]) {
    assert.ok(SCHEMA_RULES[t], `Missing rule for ${t}`);
  }
  const sample = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebApplication", name: "Acme", applicationCategory: "EducationalApplication" },
      { "@type": "MobileApplication", name: "Acme Mobile", operatingSystem: "iOS, Android" },
      { "@type": "ItemList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home" }] },
      { "@type": "Course", name: "Intro", description: "Complete intro course" },
      { "@type": "EducationalOrganization", name: "Acme Edu", url: "https://acme.example" },
    ],
  });
  const res = await validateSchemaEntities(sample);
  assert.equal(res.entityCount, 5);
  assert.equal(res.eligibleCount, 5);
  assert.ok(res.entities.every((e) => e.knownRule === true));
});

test("v4.2: specs.js uses scoped npx command and CLI maps accepts positional URL", () => {
  const rulesMd = generateAgentRulesFile("markdown", { siteUrl: "https://acme.example", lang: "en" });
  assert.match(rulesMd, /npx -y github:DevBruceWayne\/geo-check audit https:\/\/acme\.example/);

  const res = spawnSync(process.execPath, [CLI_PATH, "maps", "https://acme.example", "--json"], {
    encoding: "utf8",
  });
  assert.equal(res.status, 0, res.stderr);
  const parsed = JSON.parse(res.stdout);
  assert.equal(parsed.plan.name, "acme.example");
  assert.equal(parsed.plan.siteUrl, "https://acme.example");
});
