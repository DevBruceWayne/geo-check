/**
 * Zero-dependency local web dashboard server (`geo-check serve`) using node:http.
 * Binds strictly to 127.0.0.1.
 */

import { createServer } from "node:http";
import { auditSite } from "./audit.js";
import {
  formatBacklinkPlanMarkdown,
  generateBacklinkArchitecture,
} from "./backlinks.js";
import {
  formatBlogPlanMarkdown,
  generateBlogArchitecture,
} from "./blog.js";
import { compareAudits, formatCompareMarkdown } from "./compare.js";
import { crawlSite, formatCrawlMarkdown } from "./crawl.js";
import { generateFrameworkFixes } from "./generators.js";
import {
  auditLocalSiteSignals,
  formatMapsPlanMarkdown,
  generateLocalMapsPlan,
} from "./maps.js";
import {
  checkOmniPresence,
  formatPresenceMarkdown,
} from "./presence.js";
import { auditLocalProject } from "./project.js";
import { formatSchemaMarkdown, validateSchemaEntities } from "./schema.js";
import { auditPageVitals, formatVitalsMarkdown } from "./vitals.js";
import { auditPageKeywords, formatKeywordsMarkdown } from "./keywords.js";
import { analyzeTieredLinks, formatTieredLinksMarkdown } from "./links.js";
import { EVIDENCE_RULES, OFFICIAL_SPECS, generateAgentRulesFile } from "./specs.js";
import { VERSION } from "./version.js";

function sendJson(res, status, data) {
  const body = JSON.stringify(data, null, 2);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let bytes = 0;
    req.on("data", (chunk) => {
      bytes += chunk.length;
      if (bytes > 1024 * 1024) {
        reject(new Error("Request body too large."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON body."));
      }
    });
    req.on("error", reject);
  });
}

function renderDashboardHtml(defaultDir) {
  const escapedDir = defaultDir.replace(/"/g, "&quot;");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>geo-check v${VERSION} — Local Studio</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #F4F0E8; color: #161514; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif; padding: 36px 20px; line-height: 1.5; }
  main { max-width: 1020px; margin: 0 auto; }
  .eyebrow { display: flex; justify-content: space-between; font-family: "SF Mono", Menlo, monospace; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #6B665E; padding-bottom: 12px; border-bottom: 2px solid #161514; margin-bottom: 22px; gap: 12px; flex-wrap: wrap; }
  h1 { font-family: Georgia, serif; font-size: 38px; font-weight: 400; margin-bottom: 18px; }
  h1 em { font-style: italic; font-weight: 700; }
  .tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 20px; }
  .tab { font-family: "SF Mono", Menlo, monospace; font-size: 12px; padding: 8px 13px; border: 1px solid #D8D1C5; background: #FAF8F3; border-radius: 8px; cursor: pointer; color: #44403C; }
  .tab.active { background: #161514; color: #F4F0E8; border-color: #161514; }
  .panel { background: #FAF8F3; border: 1px solid #D8D1C5; border-radius: 12px; padding: 20px; margin-bottom: 18px; }
  .row { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 12px; }
  .row:last-child { margin-bottom: 0; }
  input, select { padding: 10px 12px; border: 1px solid #D8D1C5; border-radius: 8px; background: #FFFFFF; font-size: 14px; flex: 1; min-width: 170px; color: #161514; }
  label.chk { display: flex; align-items: center; gap: 6px; font-size: 13px; color: #44403C; padding: 0 4px; }
  label.chk input { min-width: auto; flex: none; }
  button.primary { padding: 10px 18px; border: none; border-radius: 8px; background: #0F766E; color: #FFFFFF; font-weight: 600; cursor: pointer; }
  button.primary:hover { background: #0D5F59; }
  pre { background: #18181B; color: #E4E4E7; padding: 16px; border-radius: 10px; overflow-x: auto; font-family: "SF Mono", Menlo, monospace; font-size: 12.5px; line-height: 1.5; max-height: 540px; white-space: pre-wrap; }
  .status { font-family: "SF Mono", Menlo, monospace; font-size: 12px; color: #57534E; margin-bottom: 10px; }
  footer { margin-top: 28px; padding-top: 14px; border-top: 1px solid #D8D1C5; font-family: "SF Mono", Menlo, monospace; font-size: 12px; color: #6B665E; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
</style>
</head>
<body>
  <main>
    <div class="eyebrow">
      <span>GEO-CHECK V${VERSION} · LOCAL STUDIO</span>
      <span>127.0.0.1 · 12 TABS · ZERO DEPENDENCIES</span>
    </div>
    <h1>seo, geo, <em>omni-presence &amp; maps</em> studio</h1>
    <div class="tabs">
      <button class="tab active" onclick="setTab('audit', this)">Live Audit</button>
      <button class="tab" onclick="setTab('vitals', this)">Vitals</button>
      <button class="tab" onclick="setTab('keywords', this)">Keywords</button>
      <button class="tab" onclick="setTab('presence', this)">Omni-Presence</button>
      <button class="tab" onclick="setTab('crawl', this)">Full Crawl</button>
      <button class="tab" onclick="setTab('schema', this)">Schema</button>
      <button class="tab" onclick="setTab('maps', this)">Maps 90-Day</button>
      <button class="tab" onclick="setTab('compare', this)">Compare</button>
      <button class="tab" onclick="setTab('fix', this)">Fix</button>
      <button class="tab" onclick="setTab('blog', this)">Blog</button>
      <button class="tab" onclick="setTab('backlinks', this)">Backlinks</button>
      <button class="tab" onclick="setTab('links', this)">Tiered Links</button>
    </div>

    <div class="panel" id="panel-audit">
      <div class="row">
        <input id="audit-url" value="https://example.com" placeholder="https://example.com" />
        <button class="primary" onclick="runApi('/api/audit', { url: val('audit-url') })">Run Audit</button>
      </div>
    </div>

    <div class="panel" id="panel-vitals" style="display:none">
      <div class="row">
        <input id="vitals-target" value="https://example.com" placeholder="URL, local HTML file, or raw HTML" />
        <select id="vitals-lang" style="max-width:110px"><option value="en">EN</option><option value="tr">TR</option></select>
        <button class="primary" onclick="runApi('/api/vitals', { target: val('vitals-target'), lang: val('vitals-lang') })">Run Vitals</button>
      </div>
    </div>

    <div class="panel" id="panel-keywords" style="display:none">
      <div class="row">
        <input id="kw-target" value="https://example.com" placeholder="URL, local HTML file, or raw HTML" />
        <select id="kw-lang" style="max-width:110px"><option value="en">EN</option><option value="tr">TR</option></select>
        <button class="primary" onclick="runApi('/api/keywords', { target: val('kw-target'), lang: val('kw-lang') })">Find Gaps</button>
      </div>
    </div>

    <div class="panel" id="panel-presence" style="display:none">
      <div class="row">
        <input id="pres-url" value="https://example.com" placeholder="https://example.com (optional)" />
        <input id="pres-name" placeholder="Brand or business name" />
        <input id="pres-city" placeholder="City (optional for Maps)" />
      </div>
      <div class="row">
        <label class="chk"><input id="pres-live" type="checkbox" checked /> Query public APIs (OSM / Wikidata / DDG)</label>
        <button class="primary" onclick="runApi('/api/presence', { url: val('pres-url'), name: val('pres-name'), city: val('pres-city'), liveExternal: document.getElementById('pres-live').checked })">Check Presence</button>
      </div>
    </div>

    <div class="panel" id="panel-crawl" style="display:none">
      <div class="row">
        <input id="crawl-url" value="https://example.com" placeholder="https://example.com" />
        <input id="crawl-max" type="number" value="25" min="1" max="100" style="max-width:120px" />
        <button class="primary" onclick="runApi('/api/crawl', { url: val('crawl-url'), maxPages: Number(val('crawl-max')) || 25 })">Crawl Site</button>
      </div>
    </div>

    <div class="panel" id="panel-schema" style="display:none">
      <div class="row">
        <input id="schema-target" value="https://example.com" placeholder="URL, local file path, or raw HTML/JSON-LD" />
        <button class="primary" onclick="runApi('/api/schema', { target: val('schema-target') })">Validate Schema</button>
      </div>
    </div>

    <div class="panel" id="panel-maps" style="display:none">
      <div class="row">
        <input id="maps-name" placeholder="Business name" />
        <input id="maps-city" value="Istanbul" placeholder="City" />
        <input id="maps-cat" placeholder="Category (e.g. Dental Clinic)" />
      </div>
      <div class="row">
        <input id="maps-url" placeholder="Website URL" />
        <input id="maps-phone" placeholder="Phone (+90 ...)" />
        <input id="maps-audit" placeholder="Audit target URL/file (optional)" />
        <button class="primary" onclick="runApi('/api/maps', { name: val('maps-name'), city: val('maps-city'), category: val('maps-cat'), siteUrl: val('maps-url'), phone: val('maps-phone'), auditTarget: val('maps-audit') })">Build Maps Plan</button>
      </div>
    </div>

    <div class="panel" id="panel-compare" style="display:none">
      <div class="row">
        <input id="cmp-a" value="https://devbrucewayne.github.io/geo-check/" placeholder="Primary URL" />
        <input id="cmp-b" value="https://example.com" placeholder="Competitor URL" />
        <button class="primary" onclick="runApi('/api/compare', { primaryUrl: val('cmp-a'), competitorUrl: val('cmp-b') })">Compare</button>
      </div>
    </div>

    <div class="panel" id="panel-fix" style="display:none">
      <div class="row">
        <input id="fix-url" value="https://example.com" placeholder="https://example.com" />
        <select id="fix-fw">
          <option value="static">Static HTML</option>
          <option value="next">Next.js App Router</option>
          <option value="astro">Astro</option>
          <option value="nuxt">Nuxt</option>
          <option value="sveltekit">SvelteKit</option>
          <option value="wordpress">WordPress</option>
        </select>
        <select id="fix-policy">
          <option value="open">Policy: Open</option>
          <option value="search-only">Policy: Search-Only</option>
        </select>
        <button class="primary" onclick="runApi('/api/fix', { url: val('fix-url'), framework: val('fix-fw'), policy: val('fix-policy') })">Generate</button>
        <button class="tab" onclick="runApi('/api/rules', { target: 'markdown', siteUrl: val('fix-url') })">Official Rules</button>
      </div>
    </div>

    <div class="panel" id="panel-blog" style="display:none">
      <div class="row">
        <input id="blog-dir" value="${escapedDir}" placeholder="Project directory" />
        <input id="blog-url" value="https://example.com" placeholder="Canonical site URL" />
        <button class="primary" onclick="runApi('/api/blog', { projectDir: val('blog-dir'), siteUrl: val('blog-url') })">Build Blog Plan</button>
      </div>
    </div>

    <div class="panel" id="panel-backlinks" style="display:none">
      <div class="row">
        <input id="bl-dir" value="${escapedDir}" placeholder="Project directory" />
        <input id="bl-url" value="https://example.com" placeholder="Canonical site URL" />
        <button class="primary" onclick="runApi('/api/backlinks', { projectDir: val('bl-dir'), siteUrl: val('bl-url') })">Build Backlink Plan</button>
      </div>
    </div>

    <div class="panel" id="panel-links" style="display:none">
      <div class="row">
        <input id="links-target" value="${escapedDir}" placeholder="Live URL or local project directory" />
        <input id="links-money" placeholder="Money paths (e.g. /pricing,/demo)" />
        <select id="links-lang" style="max-width:110px"><option value="en">EN</option><option value="tr">TR</option></select>
        <button class="primary" onclick="runApi('/api/links', { target: val('links-target'), moneyPaths: val('links-money'), lang: val('links-lang') })">Map Tiers</button>
      </div>
    </div>

    <div class="status" id="status">Ready.</div>
    <pre id="out">{ "hint": "Pick a tab and run an action." }</pre>

    <footer>
      <span>github.com/DevBruceWayne/geo-check</span>
      <span>@DevBruceWayne</span>
    </footer>
  </main>
  <script>
    const val = (id) => document.getElementById(id).value.trim();
    const TABS = ['audit','vitals','keywords','presence','crawl','schema','maps','compare','fix','blog','backlinks','links'];
    function setTab(name, btn) {
      document.querySelectorAll('.tab').forEach(t => { if (t.getAttribute('onclick')?.startsWith('setTab')) t.classList.remove('active'); });
      btn.classList.add('active');
      TABS.forEach(k => {
        document.getElementById('panel-' + k).style.display = k === name ? 'block' : 'none';
      });
    }
    async function runApi(path, body) {
      document.getElementById('status').textContent = 'Running ' + path + '...';
      try {
        const res = await fetch(path, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        document.getElementById('status').textContent = res.ok ? 'Done (' + res.status + ')' : 'Error (' + res.status + ')';
        document.getElementById('out').textContent = typeof data.markdown === 'string'
          ? data.markdown + '\\n\\n' + JSON.stringify(data, null, 2).slice(0, 1200)
          : JSON.stringify(data, null, 2);
      } catch (err) {
        document.getElementById('status').textContent = 'Request failed';
        document.getElementById('out').textContent = String(err);
      }
    }
  </script>
</body>
</html>`;
}

/**
 * Create a local HTTP dashboard server bound strictly to 127.0.0.1.
 * @param {object} [opts]
 */
export function createDashboardServer(opts = {}) {
  const defaultDir = opts.defaultDir || process.cwd();
  const auditImpl = opts.auditImpl || auditSite;
  const crawlImpl = opts.crawlImpl || crawlSite;
  const schemaImpl = opts.schemaImpl || validateSchemaEntities;
  const mapsAuditImpl = opts.mapsAuditImpl || auditLocalSiteSignals;
  const presenceImpl = opts.presenceImpl || checkOmniPresence;
  const vitalsImpl = opts.vitalsImpl || auditPageVitals;
  const keywordsImpl = opts.keywordsImpl || auditPageKeywords;
  const linksImpl = opts.linksImpl || analyzeTieredLinks;

  return createServer(async (req, res) => {
    const urlPath = (req.url || "/").split("?")[0];

    if (req.method === "GET" && urlPath === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(renderDashboardHtml(defaultDir));
      return;
    }
    if (req.method === "GET" && urlPath === "/api/health") {
      sendJson(res, 200, { ok: true, name: "geo-check", version: VERSION, tabs: 12 });
      return;
    }
    if (req.method !== "POST") {
      sendJson(res, 404, { error: "Not found" });
      return;
    }

    try {
      const body = await readJsonBody(req);
      const lang = body.lang === "tr" ? "tr" : "en";

      if (urlPath === "/api/audit") {
        if (!body.url) return sendJson(res, 400, { error: "url is required" });
        const report = await auditImpl(body.url, lang);
        return sendJson(res, 200, report);
      }
      if (urlPath === "/api/vitals") {
        if (!body.target) return sendJson(res, 400, { error: "target is required" });
        const report = await vitalsImpl(body.target, { lang });
        return sendJson(res, 200, { report, markdown: formatVitalsMarkdown(report, lang) });
      }
      if (urlPath === "/api/keywords") {
        if (!body.target) return sendJson(res, 400, { error: "target is required" });
        const report = await keywordsImpl(body.target, { lang });
        return sendJson(res, 200, { report, markdown: formatKeywordsMarkdown(report, lang) });
      }
      if (urlPath === "/api/links") {
        if (!body.target) return sendJson(res, 400, { error: "target is required" });
        const report = await linksImpl(body.target, {
          moneyPaths: body.moneyPaths || "",
          gscCsv: body.gscCsv || "",
          maxPages: body.maxPages,
          lang,
        });
        return sendJson(res, 200, { report, markdown: formatTieredLinksMarkdown(report, lang) });
      }
      if (urlPath === "/api/presence") {
        if (!body.url && !body.name) {
          return sendJson(res, 400, { error: "url or name is required" });
        }
        const report = await presenceImpl({
          url: body.url || "",
          name: body.name || "",
          city: body.city || "",
          category: body.category || "",
          liveExternal: body.liveExternal === undefined ? true : Boolean(body.liveExternal),
          lang,
        });
        return sendJson(res, 200, { report, markdown: formatPresenceMarkdown(report, lang) });
      }
      if (urlPath === "/api/crawl") {
        if (!body.url) return sendJson(res, 400, { error: "url is required" });
        const report = await crawlImpl(body.url, {
          maxPages: body.maxPages,
          concurrency: body.concurrency,
          lang,
        });
        return sendJson(res, 200, { report, markdown: formatCrawlMarkdown(report, lang) });
      }
      if (urlPath === "/api/schema") {
        if (!body.target) return sendJson(res, 400, { error: "target is required" });
        const report = await schemaImpl(body.target, { lang });
        return sendJson(res, 200, { report, markdown: formatSchemaMarkdown(report, lang) });
      }
      if (urlPath === "/api/maps") {
        if (!body.name) return sendJson(res, 400, { error: "name is required" });
        const plan = generateLocalMapsPlan({
          name: body.name,
          city: body.city,
          category: body.category,
          siteUrl: body.siteUrl,
          phone: body.phone,
          address: body.address,
          competitors: body.competitors,
          hours: body.hours,
          lang,
        });
        const localAudit = body.auditTarget
          ? await mapsAuditImpl(body.auditTarget, {
              name: plan.name,
              city: plan.city,
              phone: plan.nap.phone,
              lang,
            })
          : null;
        return sendJson(res, 200, { plan, localAudit, markdown: formatMapsPlanMarkdown(plan, lang) });
      }
      if (urlPath === "/api/rules") {
        const target = body.target || "markdown";
        const content = generateAgentRulesFile(target, {
          siteUrl: body.siteUrl || "https://example.com",
          lang,
        });
        return sendJson(res, 200, {
          target,
          specCount: OFFICIAL_SPECS.length,
          ruleCount: EVIDENCE_RULES.length,
          specs: OFFICIAL_SPECS,
          content,
          markdown: content,
        });
      }
      if (urlPath === "/api/compare") {
        if (!body.primaryUrl || !body.competitorUrl) {
          return sendJson(res, 400, { error: "primaryUrl and competitorUrl are required" });
        }
        const [a, b] = await Promise.all([auditImpl(body.primaryUrl, lang), auditImpl(body.competitorUrl, lang)]);
        const comparison = compareAudits(a, b, lang);
        return sendJson(res, 200, { comparison, markdown: formatCompareMarkdown(comparison, lang) });
      }
      if (urlPath === "/api/project") {
        const proj = auditLocalProject(body.projectDir || defaultDir, lang);
        return sendJson(res, 200, proj);
      }
      if (urlPath === "/api/fix") {
        if (!body.url) return sendJson(res, 400, { error: "url is required" });
        const files = generateFrameworkFixes({ url: body.url, html: { title: body.title || "" } }, body.framework || "static", {
          policy: body.policy || "open",
        });
        return sendJson(res, 200, { framework: body.framework || "static", policy: body.policy || "open", files });
      }
      if (urlPath === "/api/blog") {
        const plan = generateBlogArchitecture(body.projectDir || defaultDir, {
          siteUrl: body.siteUrl,
          lang,
          audience: body.audience,
        });
        return sendJson(res, 200, { plan, markdown: formatBlogPlanMarkdown(plan, lang) });
      }
      if (urlPath === "/api/backlinks") {
        const plan = generateBacklinkArchitecture(body.projectDir || defaultDir, {
          siteUrl: body.siteUrl,
          lang,
        });
        return sendJson(res, 200, { plan, markdown: formatBacklinkPlanMarkdown(plan, lang) });
      }
      sendJson(res, 404, { error: "Unknown API endpoint" });
    } catch (err) {
      sendJson(res, 400, { error: err?.message || String(err) });
    }
  });
}

/**
 * Start the local dashboard server on 127.0.0.1:<port>.
 * @param {{ port?: number, defaultDir?: string }} [opts]
 */
export function startDashboardServer(opts = {}) {
  const port = Number(opts.port || 4321);
  const server = createDashboardServer({ defaultDir: opts.defaultDir || process.cwd() });
  return new Promise((resolve) => {
    server.listen(port, "127.0.0.1", () => {
      console.log(`geo-check v${VERSION} local studio running at http://127.0.0.1:${port}`);
      resolve(server);
    });
  });
}
