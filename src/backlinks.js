/**
 * White-hat Backlink, Directory & Internal Link Graph Architecture — zero external dependencies.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { extractProjectProfile } from "./blog.js";

const IGNORE_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  "dist",
  "build",
  ".astro",
  ".nuxt",
  ".svelte-kit",
  "coverage",
  ".geo-check",
]);

export const DIRECTORY_CATALOG = [
  // Open Source (5)
  { name: "Awesome Lists (PR)", url: "https://github.com/sindresorhus/awesome", category: "open-source", linkType: "dofollow", effort: "medium", note: "Submit focused PRs to niche awesome-* lists matching your stack." },
  { name: "Hacker News (Show HN)", url: "https://news.ycombinator.com/show", category: "open-source", linkType: "citation", effort: "low", note: "Share a real live demo or benchmark, not promotional copy." },
  { name: "OpenAlternative", url: "https://openalternative.co", category: "open-source", linkType: "dofollow", effort: "low", note: "High-authority directory for open-source SaaS alternatives." },
  { name: "AlternativeTo", url: "https://alternativeto.net", category: "open-source", linkType: "citation", effort: "low", note: "List as an alternative to established paid incumbents." },
  { name: "Open Source Index (OSSInsight / Trendshift)", url: "https://trendshift.io", category: "open-source", linkType: "entity", effort: "low", note: "Entity visibility for trending GitHub repositories." },

  // Dev Tools (5)
  { name: "GitHub Actions Marketplace", url: "https://github.com/marketplace?type=actions", category: "dev-tools", linkType: "dofollow", effort: "low", note: "Publish reusable action.yml for instant developer discovery." },
  { name: "npm Registry", url: "https://www.npmjs.com", category: "dev-tools", linkType: "dofollow", effort: "low", note: "Fast npx distribution + high-authority package backlink." },
  { name: "Dev.to", url: "https://dev.to", category: "dev-tools", linkType: "citation", effort: "medium", note: "Publish original benchmark post with canonical_url pointing home." },
  { name: "Hashnode", url: "https://hashnode.com", category: "dev-tools", linkType: "dofollow", effort: "medium", note: "Technical deep-dive articles with custom canonical links." },
  { name: "StackShare", url: "https://stackshare.io", category: "dev-tools", linkType: "entity", effort: "low", note: "Builds brand entity signals cited frequently by LLMs." },

  // MCP & AI Directories (5)
  { name: "awesome-mcp-servers", url: "https://github.com/punkpeye/awesome-mcp-servers", category: "mcp-ai", linkType: "dofollow", effort: "low", note: "Primary discovery list for Claude Desktop, Cursor, and Codex users." },
  { name: "Glama MCP Directory", url: "https://glama.ai/mcp/servers", category: "mcp-ai", linkType: "dofollow", effort: "low", note: "Index stdio MCP server with clear tool schemas." },
  { name: "Smithery", url: "https://smithery.ai", category: "mcp-ai", linkType: "entity", effort: "low", note: "One-command MCP server registry and discovery." },
  { name: "MCP.so", url: "https://mcp.so", category: "mcp-ai", linkType: "dofollow", effort: "low", note: "High-traffic searchable directory of MCP servers." },
  { name: "There's An AI For That", url: "https://theresanaiforthat.com", category: "mcp-ai", linkType: "citation", effort: "low", note: "AI tool catalog widely scraped by answer engines." },
  { name: "Brave Search (Submit URL)", url: "https://search.brave.com/submit-url", category: "mcp-ai", linkType: "entity", effort: "low", note: "Independent web index powering Brave Search and AI search APIs." },

  // SaaS Launch Platforms (5)
  { name: "Product Hunt", url: "https://www.producthunt.com", category: "saas-launch", linkType: "citation", effort: "medium", note: "Flagship launch page generating downstream editorial mentions." },
  { name: "BetaList", url: "https://betalist.com", category: "saas-launch", linkType: "dofollow", effort: "low", note: "Early-adopter SaaS discovery and founder feedback." },
  { name: "SaaSHub", url: "https://www.saashub.com", category: "saas-launch", linkType: "dofollow", effort: "low", note: "Comparison pages heavily cited by Perplexity & ChatGPT." },
  { name: "Indie Hackers", url: "https://www.indiehackers.com", category: "saas-launch", linkType: "citation", effort: "low", note: "Build-in-public product page and milestone write-ups." },
  { name: "Uneed", url: "https://www.uneed.best", category: "saas-launch", linkType: "dofollow", effort: "low", note: "Curated indie product launchpad." },

  // Trust, Reviews & Entities (2)
  { name: "G2", url: "https://www.g2.com", category: "reviews", linkType: "entity", effort: "medium", note: "Major software trust signal for buyer-intent AI answers." },
  { name: "Trustpilot", url: "https://www.trustpilot.com", category: "reviews", linkType: "entity", effort: "low", note: "Verified brand entity profile linked via JSON-LD sameAs." },

  // Local & Maps Citations (3)
  { name: "Google Business Profile", url: "https://business.google.com", category: "local-maps", linkType: "entity", effort: "low", note: "Feeds Google Maps, Search local pack, and Gemini." },
  { name: "Bing Places", url: "https://www.bingplaces.com", category: "local-maps", linkType: "entity", effort: "low", note: "One-click import from Google; feeds Edge & ChatGPT Search." },
  { name: "Yandex Business", url: "https://yandex.com/business", category: "local-maps", linkType: "entity", effort: "low", note: "Exact NAP consistency for Yandex Search and Maps." },
];

/**
 * Scan local pages/docs to map internal link topology and flag orphan routes.
 * @param {string} projectDir
 */
export function analyzeInternalLinkGraph(projectDir) {
  const root = resolve(projectDir);
  const inbound = new Map();
  const outbound = new Map();
  const edges = [];

  const toRoute = (filePath) => {
    const rel = filePath.slice(root.length).replace(/\\/g, "/");
    return (
      rel
        .replace(/^\/(src\/)?(app|pages|routes)/, "")
        .replace(/\/(page|index)\.(tsx|jsx|ts|js|astro|html|svelte|vue)$/, "")
        .replace(/\.(md|mdx|html)$/, "") || "/"
    );
  };

  const walk = (dir, depth = 0) => {
    if (!existsSync(dir) || depth > 4) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || IGNORE_DIRS.has(entry.name)) continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full, depth + 1);
      } else if (/\.(tsx|jsx|ts|js|astro|html|md|mdx)$/i.test(entry.name)) {
        const srcRoute = toRoute(full);
        if (!inbound.has(srcRoute)) inbound.set(srcRoute, 0);
        if (!outbound.has(srcRoute)) outbound.set(srcRoute, 0);

        const content = readFileSync(full, "utf8");
        const targets = new Set();

        for (const m of content.matchAll(/href=["'](\/[^"'#?]*)/g)) {
          if (m[1]) targets.add(m[1].replace(/\/+$/, "") || "/");
        }
        for (const m of content.matchAll(/\]\((\/[^)#?\s]+)/g)) {
          if (m[1]) targets.add(m[1].replace(/\/+$/, "") || "/");
        }

        for (const target of targets) {
          if (target === srcRoute) continue;
          if (/\.(png|jpe?g|svg|webp|css|js|xml|txt|json|ico)$/i.test(target)) continue;
          outbound.set(srcRoute, (outbound.get(srcRoute) || 0) + 1);
          inbound.set(target, (inbound.get(target) || 0) + 1);
          edges.push({ from: srcRoute, to: target });
        }
      }
    }
  };

  walk(root, 0);

  const nodes = [...inbound.keys()].map((route) => ({
    route,
    inbound: inbound.get(route) || 0,
    outbound: outbound.get(route) || 0,
  }));

  const orphanRoutes = nodes
    .filter((n) => n.inbound === 0 && n.route !== "/" && !n.route.includes("/components/"))
    .map((n) => n.route)
    .sort();

  const hubRoutes = nodes
    .slice()
    .sort((a, b) => b.inbound - a.inbound || b.outbound - a.outbound)
    .slice(0, 5);

  return {
    totalNodes: nodes.length,
    totalEdges: edges.length,
    orphanRoutes,
    hubRoutes,
  };
}

/**
 * Generate a complete white-hat backlink, directory, linkable-asset, and outreach architecture.
 * @param {string} projectDir
 * @param {{ siteUrl?: string, lang?: "en" | "tr" }} [opts]
 */
export function generateBacklinkArchitecture(projectDir, opts = {}) {
  const profile = extractProjectProfile(projectDir);
  const linkGraph = analyzeInternalLinkGraph(projectDir);
  const lang = opts.lang === "tr" ? "tr" : "en";
  const tr = lang === "tr";
  const siteUrl = String(opts.siteUrl || "https://example.com").replace(/\/+$/, "");

  const categoryPriority = profile.isOpenSource
    ? ["open-source", "mcp-ai", "dev-tools", "saas-launch", "reviews", "local-maps"]
    : ["saas-launch", "dev-tools", "reviews", "local-maps", "mcp-ai", "open-source"];

  const directories = [...DIRECTORY_CATALOG].sort(
    (a, b) => categoryPriority.indexOf(a.category) - categoryPriority.indexOf(b.category)
  );

  const linkableAssets = tr
    ? [
        {
          title: `Canlı Sektör Benchmark Raporu (${profile.brand})`,
          why: "Gerçek ölçülmüş veriler bloglar, bültenler ve AI motorları tarafından doğal olarak kaynak gösterilir.",
          cta: `Kaynak veriyi ${siteUrl} üzerinden paylaş ve Markdown tablosu ekle.`,
        },
        {
          title: `Gömülebilir SVG Rozet & Araç Widget'ı`,
          why: "Kullanıcıların kendi README veya sitelerine eklediği her rozet organik marka otoritesi üretir.",
          cta: `Tek satırlık embed kodunu dokümantasyonun üstüne koy.`,
        },
        {
          title: `Ücretsiz Açık Kaynak Başlangıç Şablonu`,
          why: "GitHub ve dev dizinlerinden düzenli referans linki toplar.",
          cta: `Şablon README'sinden ${siteUrl} dokümanlarına temiz bağlan.`,
        },
      ]
    : [
        {
          title: `Live Industry Benchmark Study (${profile.brand})`,
          why: "Original measured data earns organic citations from newsletters, devs, and AI answer engines.",
          cta: `Publish clean comparison tables at ${siteUrl} with reproducible methodology.`,
        },
        {
          title: `Embeddable SVG Score Badge / Mini Widget`,
          why: "Every README or site embedding your badge compounds authentic attribution links.",
          cta: `Expose a one-line Markdown embed snippet in your quickstart.`,
        },
        {
          title: `Free Open-Source Starter Template`,
          why: "Attracts recurring links from GitHub awesome-lists, tutorials, and starter indexes.",
          cta: `Link cleanly back to canonical docs at ${siteUrl}.`,
        },
      ];

  const templates = {
    "show-hn.md": `Title: Show HN: ${profile.brand} – ${profile.summary.slice(0, 72)}

Hi HN,

I built ${profile.brand} (${siteUrl}) to solve ${profile.features[0] || "a recurring engineering workflow"} without bloated dependencies or paid SaaS lock-in.

Key details:
- Stack: ${profile.stack}
- Features: ${profile.features.slice(0, 4).join(", ") || "Open-source CLI & toolkit"}
- Try it: ${siteUrl}

Happy to answer any technical questions or feedback on the architecture.
`,
    "awesome-list-pr.md": `## Add ${profile.brand}

- **Link:** ${siteUrl}
- **Description:** ${profile.summary}
- **Why it belongs here:** Zero-bloat, actively maintained, open-source tooling (${profile.features.slice(0, 3).join(", ") || profile.stack}).

Checklist:
- [x] Alphabetical order preserved
- [x] Single concise sentence matching list style
- [x] Working link and active repository
`,
    "directory-listing.md": `# ${profile.brand}

**Tagline:** ${profile.summary.slice(0, 90)}
**Website:** ${siteUrl}
**Category:** ${profile.isOpenSource ? "Open Source / Developer Tools / AI Search" : "SaaS / Developer Tools"}

## Short Description
${profile.summary}

## Key Capabilities
${(profile.features.length ? profile.features : ["Fast setup", "Actionable reports", "Automation ready"]).map((f) => `- ${f}`).join("\n")}
`,
    "partner-integration.md": `Subject: Quick integration idea — ${profile.brand} x [Partner Name]

Hi [Name],

We built ${profile.brand} (${siteUrl}) for teams working on ${profile.features[0] || profile.stack}. Several overlapping users asked how it pairs with [Partner Name].

Would you be open to us adding a short step-by-step integration guide (and cross-linking it in our docs)? No cost or heavy lift on your side.

Best,
[Your Name]
`,
  };

  return {
    brand: profile.brand,
    stack: profile.stack,
    siteUrl,
    lang,
    directoryCount: directories.length,
    directories,
    linkGraph,
    linkableAssets,
    templates,
  };
}

/**
 * Write backlink playbook + 4 outreach/PR templates to outDir.
 * @param {object} plan
 * @param {string} outDir
 */
export function writeBacklinkPack(plan, outDir) {
  const dir = resolve(outDir);
  mkdirSync(dir, { recursive: true });
  const created = [];

  const planPath = join(dir, "BACKLINK-PLAYBOOK.md");
  writeFileSync(planPath, formatBacklinkPlanMarkdown(plan, plan.lang), "utf8");
  created.push(planPath);

  for (const [name, content] of Object.entries(plan.templates)) {
    const dest = join(dir, name);
    writeFileSync(dest, content, "utf8");
    created.push(dest);
  }
  return { outDir: dir, created };
}

/**
 * Format a white-hat backlink architecture plan as Markdown.
 * @param {object} plan
 * @param {"en" | "tr"} [lang]
 */
export function formatBacklinkPlanMarkdown(plan, lang = "en") {
  const tr = lang === "tr";
  const dirRows = plan.directories.map(
    (d) => `| [ ] | [${d.name}](${d.url}) | \`${d.category}\` | \`${d.linkType}\` | ${d.note} |`
  );
  const assetLines = plan.linkableAssets.map(
    (a, i) => `${i + 1}. **${a.title}** — ${a.why} *(${a.cta})*`
  );
  const orphanSection =
    plan.linkGraph.orphanRoutes.length > 0
      ? plan.linkGraph.orphanRoutes.slice(0, 12).map((r) => `- \`${r}\``).join("\n")
      : tr
        ? "- Yetim sayfa tespit edilmedi."
        : "- No orphan routes detected.";

  return [
    tr
      ? `# ${plan.brand} — White-Hat Backlink & Otorite Mimarisi`
      : `# ${plan.brand} — White-Hat Backlink & Authority Architecture`,
    "",
    `- **Stack:** \`${plan.stack}\` | **${tr ? "Dizin Sayısı" : "Directories"}:** ${plan.directoryCount} | **${tr ? "İç Link Düğümü" : "Internal Nodes"}:** ${plan.linkGraph.totalNodes} (${plan.linkGraph.totalEdges} edges)`,
    "",
    tr ? "## 1. Link Mıknatısı Varlıklar (Doğal Backlink)" : "## 1. Linkable Assets (Natural Backlinks)",
    ...assetLines,
    "",
    tr ? "## 2. Öncelikli 25 Ücretsiz Dizin & Otorite Kanalı" : "## 2. Prioritized 25 Free Directory & Authority Channels",
    tr
      ? "| Durum | Kanal | Kategori | Tip | Not |"
      : "| Done | Channel | Category | Type | Note |",
    "| --- | --- | --- | --- | --- |",
    ...dirRows,
    "",
    tr ? "## 3. İç Link Ağı — Yetim (Orphan) Sayfalar" : "## 3. Internal Link Graph — Orphan Routes",
    orphanSection,
  ].join("\n");
}

function extractAnchorLinks(html, baseUrl) {
  const links = [];
  for (const m of String(html || "").matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const attrs = m[1] || "";
    const hrefMatch = attrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    if (!hrefMatch) continue;
    const rawHref = (hrefMatch[1] ?? hrefMatch[2] ?? hrefMatch[3] ?? "").trim();
    if (!rawHref || rawHref.startsWith("#") || /^(?:mailto|tel|javascript|data):/i.test(rawHref)) continue;
    const relMatch = attrs.match(/\brel\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const relRaw = (relMatch ? relMatch[1] ?? relMatch[2] ?? relMatch[3] ?? "" : "").toLowerCase();
    const anchorText = String(m[2] || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    try {
      const resolved = new URL(rawHref, baseUrl);
      if (resolved.protocol !== "http:" && resolved.protocol !== "https:") continue;
      links.push({ url: resolved.href, origin: resolved.origin, rel: relRaw, anchorText });
    } catch {
      // skip invalid href
    }
  }
  return links;
}

async function runBounded(items, concurrency, worker) {
  const results = new Array(items.length);
  let nextIdx = 0;
  const runners = Array.from({ length: Math.min(Math.max(1, concurrency), items.length || 1) }, async () => {
    while (nextIdx < items.length) {
      const i = nextIdx++;
      results[i] = await worker(items[i], i);
    }
  });
  await Promise.all(runners);
  return results;
}

/**
 * Scan a page for broken outbound external links and generate a white-hat outreach draft.
 * @param {string} pageUrl
 * @param {{ concurrency?: number, timeoutMs?: number, maxLinks?: number, fetchImpl?: typeof fetch, lang?: "en" | "tr" }} [opts]
 */
export async function findBrokenOutboundLinks(
  pageUrl,
  { concurrency = 5, timeoutMs = 8000, maxLinks = 40, fetchImpl = fetch, lang = "en" } = {}
) {
  const tr = lang === "tr";
  const pageOrigin = new URL(pageUrl).origin;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let html = "";
  try {
    const res = await fetchImpl(pageUrl, {
      headers: { "user-agent": "geo-check-backlinks/3.2" },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${pageUrl}`);
    html = await res.text();
  } finally {
    clearTimeout(timer);
  }

  const externalUrls = [
    ...new Set(extractAnchorLinks(html, pageUrl).filter((l) => l.origin !== pageOrigin).map((l) => l.url)),
  ].slice(0, maxLinks);

  const probeOne = async (targetUrl) => {
    const probe = async (method) => {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const res = await fetchImpl(targetUrl, {
          method,
          headers: { "user-agent": "geo-check-backlinks/3.2" },
          signal: ctrl.signal,
        });
        return { status: Number(res.status || 0), error: "" };
      } catch (err) {
        return { status: 0, error: err?.message || String(err) };
      } finally {
        clearTimeout(t);
      }
    };

    let res = await probe("HEAD");
    if (res.status === 405 || res.status === 403 || res.status === 0) {
      res = await probe("GET");
    }
    const broken = res.status === 404 || res.status === 410 || res.status >= 500 || res.status === 0;
    return {
      url: targetUrl,
      status: res.status,
      ok: !broken && res.status >= 200 && res.status < 400,
      broken,
      error: res.error,
    };
  };

  const results = await runBounded(externalUrls, concurrency, probeOne);
  const brokenLinks = results.filter((r) => r.broken);
  const brokenList = brokenLinks.map((b) => `- ${b.url} (HTTP ${b.status || "ERR"})`).join("\n");

  const outreachDraft =
    brokenLinks.length === 0
      ? ""
      : tr
        ? `Konu: ${pageUrl} sayfasındaki kırık kaynak linkleri hakkında\n\nMerhaba,\n\nRehberinizi incelerken aşağıdaki dış bağlantıların artık çalışmadığını fark ettim:\n${brokenList}\n\nOkuyucularınızın güncel kaynağa ulaşması için dilerseniz yerine çalışan açık kaynak bir rehber/araç önerebilirim.\n\nTeşekkürler,\n[Adınız]`
        : `Subject: Quick heads-up on broken links on ${pageUrl}\n\nHi there,\n\nWhile reading your page, I noticed a few outbound links appear to be broken:\n${brokenList}\n\nHappy to suggest an actively maintained open-source replacement if helpful for your readers.\n\nBest,\n[Your Name]`;

  return {
    pageUrl,
    checkedCount: results.length,
    brokenCount: brokenLinks.length,
    brokenLinks,
    results,
    outreachDraft,
  };
}

/**
 * Verify whether submitted directory/article URLs link back to targetDomain and classify dofollow vs nofollow.
 * @param {string} targetDomain
 * @param {string[]} sourceUrls
 * @param {{ concurrency?: number, timeoutMs?: number, fetchImpl?: typeof fetch }} [opts]
 */
export async function verifyBacklinkMentions(
  targetDomain,
  sourceUrls,
  { concurrency = 4, timeoutMs = 8000, fetchImpl = fetch } = {}
) {
  const cleanDomain = String(targetDomain || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0];

  const uniqueSources = [...new Set((sourceUrls || []).map((u) => String(u || "").trim()).filter(Boolean))];

  const checkOne = async (sourceUrl) => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetchImpl(sourceUrl, {
        headers: { "user-agent": "geo-check-backlinks/3.2" },
        signal: ctrl.signal,
      });
      const status = Number(res.status || 0);
      if (!res.ok) {
        return { sourceUrl, status, live: false, rel: "none", matchedHref: "", anchorText: "" };
      }
      const html = await res.text();
      const hit = extractAnchorLinks(html, sourceUrl).find((l) => {
        try {
          const h = new URL(l.url).hostname.toLowerCase().replace(/^www\./, "");
          return h === cleanDomain || h.endsWith(`.${cleanDomain}`);
        } catch {
          return false;
        }
      });
      if (!hit) {
        return { sourceUrl, status, live: false, rel: "none", matchedHref: "", anchorText: "" };
      }
      const relTokens = hit.rel.split(/\s+/).filter(Boolean);
      let rel = "dofollow";
      if (relTokens.includes("sponsored")) rel = "sponsored";
      else if (relTokens.includes("ugc")) rel = "ugc";
      else if (relTokens.includes("nofollow")) rel = "nofollow";
      return {
        sourceUrl,
        status,
        live: true,
        rel,
        matchedHref: hit.url,
        anchorText: hit.anchorText,
      };
    } catch {
      return { sourceUrl, status: 0, live: false, rel: "none", matchedHref: "", anchorText: "" };
    } finally {
      clearTimeout(t);
    }
  };

  const results = await runBounded(uniqueSources, concurrency, checkOne);
  const liveCount = results.filter((r) => r.live).length;
  const dofollowCount = results.filter((r) => r.live && r.rel === "dofollow").length;

  return {
    targetDomain: cleanDomain,
    checkedCount: results.length,
    liveCount,
    dofollowCount,
    results,
  };
}
