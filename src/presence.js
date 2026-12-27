/**
 * Zero-dependency Omni-Presence Visibility Matrix Engine.
 * Checks any website, project, or business across 4 visibility layers:
 *   1. Search Engines (Google, Bing, Brave Search, Yandex, DuckDuckGo)
 *   2. Maps & Local (Google Maps, Apple Maps, Bing Places, Yandex Maps, OpenStreetMap, Foursquare)
 *   3. Knowledge Graph (Wikidata public API + JSON-LD entity/sameAs)
 *   4. AI Answer Engines (ChatGPT Search, Perplexity, Claude Search, Google Gemini)
 *
 * Strictly honest evidence tags:
 *   - "live-api"         -> Verified directly via official BYOK search/AI API
 *   - "public-api"       -> Verified directly via keyless public API (OSM Nominatim, Wikidata, DuckDuckGo)
 *   - "crawl-readiness"  -> Measured via real bot HTTP probe + robots.txt + noindex + sitemap
 *   - "site-signal"      -> Measured via on-page schema, hasMap, embeds, or sameAs links
 * Zero CAPTCHA bypass and zero fake scores.
 */

import { auditSite } from "./audit.js";
import { auditLocalSiteSignals } from "./maps.js";

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function normalizeUrl(rawUrl) {
  const s = String(rawUrl || "").trim();
  if (!s) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    return u.href;
  } catch {
    return "";
  }
}

async function fetchJsonSafe(url, { fetchImpl = fetch, timeoutMs = 8000, headers = {}, method = "GET", body = undefined } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      method,
      headers: {
        "user-agent": "geo-check/3.4 (+https://github.com/DevBruceWayne/geo-check)",
        ...headers,
      },
      body,
      signal: ctrl.signal,
    });
    if (!res.ok) return { ok: false, status: Number(res.status || 0), data: null };
    const data = await res.json();
    return { ok: true, status: Number(res.status || 200), data };
  } catch (err) {
    return { ok: false, status: 0, data: null, error: err?.message || String(err) };
  } finally {
    clearTimeout(timer);
  }
}

function statusToScore(status) {
  switch (status) {
    case "PRESENT":
    case "CITED":
      return 1;
    case "MENTIONED":
    case "READY":
    case "LINKED_ON_SITE":
      return 0.8;
    case "PARTIAL":
      return 0.5;
    case "MISSING_SIGNAL":
    case "ABSENT":
    case "BLOCKED":
      return 0;
    default:
      return 0.3;
  }
}

function botCrawlStatus(audit, botName, httpStatusField) {
  if (!audit) return { status: "UNKNOWN", detail: "No URL provided" };
  const robotsRule = audit.robots?.bots?.[botName] || "unknown";
  const httpStatus = httpStatusField ? audit[httpStatusField] : audit.pageStatus;
  if (audit.xRobotsNoindex || audit.html?.metaNoindex) {
    return { status: "BLOCKED", detail: "noindex directive active" };
  }
  if (robotsRule === "blocked") {
    return { status: "BLOCKED", detail: `Blocked in robots.txt (${botName})` };
  }
  if (httpStatus === 403) {
    return { status: "BLOCKED", detail: `HTTP 403 returned to ${botName}` };
  }
  if (audit.pageStatus >= 400 || audit.pageStatus === 0) {
    return { status: "BLOCKED", detail: `Homepage HTTP ${audit.pageStatus || "ERR"}` };
  }
  if (robotsRule === "allowed" && (httpStatus === 200 || audit.pageStatus === 200)) {
    return { status: "READY", detail: `robots allowed · HTTP ${httpStatus || audit.pageStatus}` };
  }
  return { status: "PARTIAL", detail: `robots: ${robotsRule} · HTTP ${httpStatus || audit.pageStatus}` };
}

function layerScore(rows) {
  if (!rows || rows.length === 0) return 0;
  const active = rows.filter((r) => r.status !== "SKIPPED_NON_LOCAL" && r.status !== "UNKNOWN");
  if (active.length === 0) return 0;
  const total = active.reduce((sum, r) => sum + statusToScore(r.status), 0);
  return Math.round((total / active.length) * 100);
}

/**
 * Run a full cross-platform Omni-Presence check across Search, Maps, Knowledge Graph, and AI Engines.
 */
export async function checkOmniPresence({
  url = "",
  name = "",
  city = "",
  category = "",
  type = "auto",
  fetchImpl = fetch,
  auditImpl = auditSite,
  env = process.env,
  timeoutMs = 8000,
  liveExternal = true,
  lang = "en",
} = {}) {
  const tr = lang === "tr";
  const siteUrl = normalizeUrl(url);
  const host = siteUrl ? new URL(siteUrl).hostname.replace(/^www\./, "") : "";
  const brand = String(name || host || "").trim();
  if (!siteUrl && !brand) {
    throw new Error("Provide at least a website url or a brand/business name.");
  }

  // Layer 1: Live site & local schema audit (if URL provided)
  let siteAudit = null;
  let localAudit = null;
  if (siteUrl) {
    try {
      siteAudit = await auditImpl(siteUrl, lang);
    } catch {
      siteAudit = null;
    }
    try {
      localAudit = await auditLocalSiteSignals(siteUrl, { name: brand, city, fetchImpl, timeoutMs, lang });
    } catch {
      localAudit = null;
    }
  }

  const requestedType = String(type || "auto").trim().toLowerCase();
  const rawJsonLdTypes = Array.isArray(siteAudit?.html?.jsonLdTypes) ? siteAudit.html.jsonLdTypes : [];
  const rawSameAs = Array.isArray(siteAudit?.html?.sameAs) ? siteAudit.html.sameAs : [];
  const hasLocalSchemaFlag = Boolean(localAudit?.signals?.localBusinessSchema?.ok);
  const hasCity = Boolean(String(city || "").trim());

  let entityType = "local";
  if (["saas", "local", "oss"].includes(requestedType)) {
    entityType = requestedType;
  } else if (hasCity || hasLocalSchemaFlag) {
    entityType = "local";
  } else if (rawSameAs.some((u) => /github\.com|npmjs\.com/i.test(String(u))) && !rawJsonLdTypes.includes("LocalBusiness")) {
    entityType = "oss";
  } else if (
    rawJsonLdTypes.some((t) => /^(SoftwareApplication|WebApplication|MobileApplication|APIReference)$/i.test(String(t))) ||
    rawSameAs.some((u) => /apps\.apple\.com|play\.google\.com/i.test(String(u)))
  ) {
    entityType = "saas";
  }

  // Layer 2: Keyless public API checks (OSM Nominatim, Wikidata, DuckDuckGo Instant Answer)
  let osmResult = { checked: false, skippedNonLocal: false, found: false, match: null };
  let wikidataResult = { checked: false, found: false, match: null };
  let ddgResult = { checked: false, found: false, match: null };

  const shouldCheckOsm = entityType === "local" && Boolean(hasCity || hasLocalSchemaFlag);
  if (liveExternal && brand) {
    const qOsm = encodeURIComponent([brand, city].filter(Boolean).join(" "));
    const qWiki = encodeURIComponent(brand);
    const [osmRes, wikiRes, ddgRes] = await Promise.all([
      shouldCheckOsm
        ? fetchJsonSafe(`https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${qOsm}`, {
            fetchImpl,
            timeoutMs,
          })
        : Promise.resolve({ ok: false, skipped: true, data: null }),
      fetchJsonSafe(
        `https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&limit=3&search=${qWiki}`,
        { fetchImpl, timeoutMs }
      ),
      fetchJsonSafe(`https://api.duckduckgo.com/?q=${qWiki}&format=json&no_html=1&skip_disambig=1`, {
        fetchImpl,
        timeoutMs,
      }),
    ]);

    if (!shouldCheckOsm) {
      osmResult = { checked: false, skippedNonLocal: true, found: false, match: null };
    } else if (osmRes.ok && Array.isArray(osmRes.data)) {
      const primaryToken = brand.toLowerCase().split(/[\s\-_]+/).find((t) => t.length >= 3) || brand.toLowerCase();
      const cityLower = String(city || "").trim().toLowerCase();
      const matched = osmRes.data.find((item) => {
        const dn = String(item?.display_name || "").toLowerCase();
        const brandOk = primaryToken ? dn.includes(primaryToken) : false;
        const cityOk = !cityLower || dn.includes(cityLower);
        return brandOk && cityOk;
      });
      osmResult = {
        checked: true,
        skippedNonLocal: false,
        found: Boolean(matched),
        match: matched
          ? {
              osmId: matched.osm_id,
              displayName: matched.display_name,
              lat: matched.lat,
              lon: matched.lon,
            }
          : null,
      };
    }
    if (wikiRes.ok && Array.isArray(wikiRes.data?.search)) {
      wikidataResult = {
        checked: true,
        found: wikiRes.data.search.length > 0,
        match: wikiRes.data.search[0]
          ? {
              id: wikiRes.data.search[0].id,
              label: wikiRes.data.search[0].label,
              description: wikiRes.data.search[0].description || "",
              url: `https://www.wikidata.org/wiki/${wikiRes.data.search[0].id}`,
            }
          : null,
      };
    }
    if (ddgRes.ok && ddgRes.data && typeof ddgRes.data === "object") {
      const hasAnswer = Boolean(String(ddgRes.data.AbstractText || "").trim() || String(ddgRes.data.Heading || "").trim());
      ddgResult = {
        checked: true,
        found: hasAnswer,
        match: hasAnswer
          ? { heading: ddgRes.data.Heading || brand, abstractUrl: ddgRes.data.AbstractURL || "" }
          : null,
      };
    }
  }

  // Layer 3: Search Engines Matrix
  const googleBase = botCrawlStatus(siteAudit, "Googlebot", "pageStatus");
  let googleRow = {
    id: "google-search",
    name: "Google Search",
    status: googleBase.status,
    evidence: siteAudit ? "crawl-readiness" : "manual-check",
    detail: googleBase.detail,
    verifyUrl: host ? `https://www.google.com/search?q=site:${host}` : `https://www.google.com/search?q=${encodeURIComponent(brand)}`,
    actionUrl: "https://search.google.com/search-console",
  };
  if (host && env?.GOOGLE_CSE_API_KEY && env?.GOOGLE_CSE_CX) {
    const r = await fetchJsonSafe(
      `https://www.googleapis.com/customsearch/v1?key=${encodeURIComponent(env.GOOGLE_CSE_API_KEY)}&cx=${encodeURIComponent(env.GOOGLE_CSE_CX)}&q=${encodeURIComponent(`site:${host}`)}`,
      { fetchImpl, timeoutMs }
    );
    if (r.ok && r.data) {
      const total = Number(r.data.searchInformation?.totalResults || 0);
      googleRow = {
        ...googleRow,
        status: total > 0 ? "PRESENT" : "ABSENT",
        evidence: "live-api",
        detail: `${total} indexed result(s) via Google CSE`,
      };
    }
  }

  const bingBase = botCrawlStatus(siteAudit, "Bingbot", "pageStatus");
  let bingRow = {
    id: "bing-search",
    name: "Bing Search",
    status: bingBase.status,
    evidence: siteAudit ? "crawl-readiness" : "manual-check",
    detail: bingBase.detail,
    verifyUrl: host ? `https://www.bing.com/search?q=site:${host}` : `https://www.bing.com/search?q=${encodeURIComponent(brand)}`,
    actionUrl: "https://www.bing.com/webmasters",
  };
  if (host && env?.BING_SEARCH_API_KEY) {
    const r = await fetchJsonSafe(
      `https://api.bing.microsoft.com/v7.0/search?q=${encodeURIComponent(`site:${host}`)}`,
      { fetchImpl, timeoutMs, headers: { "Ocp-Apim-Subscription-Key": env.BING_SEARCH_API_KEY } }
    );
    if (r.ok && r.data) {
      const total = Number(r.data.webPages?.totalEstimatedMatches || 0);
      bingRow = {
        ...bingRow,
        status: total > 0 ? "PRESENT" : "ABSENT",
        evidence: "live-api",
        detail: `${total} estimated match(es) via Bing API`,
      };
    }
  }

  let braveRow = {
    id: "brave-search",
    name: "Brave Search",
    status: googleBase.status,
    evidence: siteAudit ? "crawl-readiness" : "manual-check",
    detail: siteAudit ? `Independent index · ${googleBase.detail}` : "Submit URL to confirm indexing",
    verifyUrl: host ? `https://search.brave.com/search?q=site:${host}` : `https://search.brave.com/search?q=${encodeURIComponent(brand)}`,
    actionUrl: "https://search.brave.com/submit-url",
  };
  if (host && env?.BRAVE_SEARCH_API_KEY) {
    const r = await fetchJsonSafe(
      `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(`site:${host}`)}`,
      { fetchImpl, timeoutMs, headers: { "X-Subscription-Token": env.BRAVE_SEARCH_API_KEY } }
    );
    if (r.ok && r.data) {
      const count = Array.isArray(r.data.web?.results) ? r.data.web.results.length : 0;
      braveRow = {
        ...braveRow,
        status: count > 0 ? "PRESENT" : "ABSENT",
        evidence: "live-api",
        detail: `${count} result(s) via Brave Search API`,
      };
    }
  }

  const yandexRow = {
    id: "yandex-search",
    name: "Yandex Search",
    status: bingBase.status,
    evidence: siteAudit ? "crawl-readiness" : "manual-check",
    detail: siteAudit ? `${bingBase.detail} · check IndexNow` : "Check Yandex Webmaster",
    verifyUrl: host ? `https://yandex.com/search/?text=site:${host}` : `https://yandex.com/search/?text=${encodeURIComponent(brand)}`,
    actionUrl: "https://webmaster.yandex.com",
  };

  const ddgRow = {
    id: "duckduckgo",
    name: "DuckDuckGo",
    status: ddgResult.checked ? (ddgResult.found ? "PRESENT" : "ABSENT") : bingBase.status,
    evidence: ddgResult.checked ? "public-api" : siteAudit ? "crawl-readiness" : "manual-check",
    detail: ddgResult.checked
      ? ddgResult.found
        ? `Instant Answer found: ${ddgResult.match.heading}`
        : "No Instant Answer entity found"
      : bingBase.detail,
    verifyUrl: host ? `https://duckduckgo.com/?q=site:${host}` : `https://duckduckgo.com/?q=${encodeURIComponent(brand)}`,
    actionUrl: "https://www.bing.com/webmasters",
  };

  const search = [googleRow, bingRow, braveRow, yandexRow, ddgRow];

  // Layer 4: Maps & Local Matrix
  const hasSiteMap = Boolean(localAudit?.signals?.mapSignal?.ok);
  const hasLocalSchema = Boolean(localAudit?.signals?.localBusinessSchema?.ok);
  const sameAsList = Array.isArray(siteAudit?.html?.sameAs) ? siteAudit.html.sameAs.join(" ").toLowerCase() : "";

  const maps =
    entityType !== "local"
      ? [
          { id: "google-maps", name: "Google Maps" },
          { id: "apple-maps", name: "Apple Maps" },
          { id: "bing-places", name: "Bing Places" },
          { id: "yandex-maps", name: "Yandex Maps" },
          { id: "openstreetmap", name: "OpenStreetMap" },
          { id: "foursquare", name: "Foursquare Places" },
        ].map((m) => ({
          ...m,
          status: "SKIPPED_NON_LOCAL",
          evidence: "not-applicable",
          detail: tr
            ? "Dijital urun (SaaS/OSS) — fiziksel harita kaydi zorunlu degil (yerel denetim icin --type local)."
            : "Digital/online product — physical map listings not required (pass --type local to audit storefronts).",
          verifyUrl: "",
          actionUrl: "",
        }))
      : [
          {
            id: "google-maps",
            name: "Google Maps",
            status: hasSiteMap || hasLocalSchema ? "LINKED_ON_SITE" : "MISSING_SIGNAL",
            evidence: "site-signal",
            detail: hasSiteMap ? "hasMap / Google Maps link detected" : hasLocalSchema ? "LocalBusiness schema found (add hasMap)" : "No LocalBusiness/hasMap signal on site",
            verifyUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([brand, city].filter(Boolean).join(" "))}`,
            actionUrl: "https://business.google.com",
          },
          {
            id: "apple-maps",
            name: "Apple Maps",
            status: /maps\.apple\.com/.test(sameAsList) ? "LINKED_ON_SITE" : "MISSING_SIGNAL",
            evidence: "site-signal",
            detail: /maps\.apple\.com/.test(sameAsList) ? "Apple Maps linked in sameAs" : "Claim via Apple Business Connect",
            verifyUrl: `https://maps.apple.com/?q=${encodeURIComponent([brand, city].filter(Boolean).join(" "))}`,
            actionUrl: "https://businessconnect.apple.com",
          },
          {
            id: "bing-places",
            name: "Bing Places",
            status: hasLocalSchema ? "READY" : "MISSING_SIGNAL",
            evidence: "site-signal",
            detail: hasLocalSchema ? "Ready to import from Google Business Profile" : "Add LocalBusiness schema & import from GBP",
            verifyUrl: `https://www.bing.com/maps?q=${encodeURIComponent([brand, city].filter(Boolean).join(" "))}`,
            actionUrl: "https://www.bingplaces.com",
          },
          {
            id: "yandex-maps",
            name: "Yandex Maps",
            status: /yandex\.[a-z.]+\/maps/.test(sameAsList) ? "LINKED_ON_SITE" : "MISSING_SIGNAL",
            evidence: "site-signal",
            detail: /yandex\.[a-z.]+\/maps/.test(sameAsList) ? "Yandex Maps linked in sameAs" : "Register business on Yandex Business",
            verifyUrl: `https://yandex.com/maps/?text=${encodeURIComponent([brand, city].filter(Boolean).join(" "))}`,
            actionUrl: "https://yandex.com/business",
          },
          {
            id: "openstreetmap",
            name: "OpenStreetMap",
            status: osmResult.checked
              ? osmResult.found
                ? "PRESENT"
                : "ABSENT"
              : osmResult.skippedNonLocal
                ? "SKIPPED_NON_LOCAL"
                : "UNKNOWN",
            evidence: osmResult.checked ? "public-api" : osmResult.skippedNonLocal ? "not-applicable" : "manual-check",
            detail: osmResult.checked
              ? osmResult.found
                ? `Found: ${osmResult.match.displayName}`
                : "No strict brand+city Nominatim OSM match found"
              : osmResult.skippedNonLocal
                ? "Pass --city <city> to verify physical location on OpenStreetMap"
                : "Offline mode — OSM check skipped",
            verifyUrl: `https://www.openstreetmap.org/search?query=${encodeURIComponent([brand, city].filter(Boolean).join(" "))}`,
            actionUrl: "https://www.openstreetmap.org",
          },
          {
            id: "foursquare",
            name: "Foursquare Places",
            status: /foursquare\.com/.test(sameAsList) ? "LINKED_ON_SITE" : "MISSING_SIGNAL",
            evidence: "site-signal",
            detail: /foursquare\.com/.test(sameAsList) ? "Foursquare linked in sameAs" : "Claim venue to feed location APIs",
            verifyUrl: `https://foursquare.com/explore?q=${encodeURIComponent(brand)}`,
            actionUrl: "https://foursquare.com",
          },
        ];

  const hasAppStoreLink = /apps\.apple\.com|play\.google\.com/i.test(sameAsList);
  const hasAppSchema = rawJsonLdTypes.some((t) => /^(MobileApplication|WebApplication)$/i.test(String(t)));
  const hasGitHubLink = /github\.com/i.test(sameAsList);
  const hasPkgLink = /npmjs\.com|pypi\.org/i.test(sameAsList);
  const hasSocialLink = /(?:x\.com|twitter\.com|linkedin\.com|youtube\.com|instagram\.com)/i.test(sameAsList);

  const ecosystem = [
    {
      id: "app-stores",
      name: "App Store / Google Play",
      status: entityType === "saas" ? (hasAppStoreLink ? "PRESENT" : hasAppSchema ? "READY" : "MISSING_SIGNAL") : "SKIPPED_NON_LOCAL",
      evidence: entityType === "saas" ? "site-signal" : "not-applicable",
      detail:
        entityType === "saas"
          ? hasAppStoreLink
            ? "Store listing URL linked in JSON-LD sameAs"
            : hasAppSchema
              ? "Web/MobileApplication schema found (add store URLs to sameAs)"
              : "Add App Store / Play Store URLs to sameAs if mobile app exists"
          : "Only scored for SaaS/app profiles",
      verifyUrl: hasAppStoreLink ? rawSameAs.find((u) => /apps\.apple\.com|play\.google\.com/i.test(String(u))) || "" : "",
      actionUrl: "https://appstoreconnect.apple.com",
    },
    {
      id: "github-repo",
      name: "GitHub Repository",
      status: entityType === "local" ? "SKIPPED_NON_LOCAL" : hasGitHubLink ? "PRESENT" : "MISSING_SIGNAL",
      evidence: entityType === "local" ? "not-applicable" : "site-signal",
      detail: hasGitHubLink ? "GitHub URL linked in JSON-LD sameAs" : "Link public GitHub repo in sameAs (if applicable)",
      verifyUrl: hasGitHubLink ? rawSameAs.find((u) => /github\.com/i.test(String(u))) || "" : "",
      actionUrl: "https://github.com",
    },
    {
      id: "package-registry",
      name: "Package Registry (npm / PyPI)",
      status: entityType === "oss" ? (hasPkgLink ? "PRESENT" : "MISSING_SIGNAL") : "SKIPPED_NON_LOCAL",
      evidence: entityType === "oss" ? "site-signal" : "not-applicable",
      detail: hasPkgLink ? "Package registry URL linked in sameAs" : "Add npm or PyPI URL in JSON-LD sameAs",
      verifyUrl: hasPkgLink ? rawSameAs.find((u) => /npmjs\.com|pypi\.org/i.test(String(u))) || "" : "",
      actionUrl: "https://www.npmjs.com",
    },
    {
      id: "social-authority",
      name: "Verified Social Profiles (sameAs)",
      status: hasSocialLink ? "PRESENT" : siteAudit?.html?.hasSameAs ? "PARTIAL" : "MISSING_SIGNAL",
      evidence: "site-signal",
      detail: hasSocialLink
        ? "Official social profile(s) linked in sameAs"
        : siteAudit?.html?.hasSameAs
          ? "sameAs present; add X, LinkedIn, or YouTube URLs"
          : "No official social profiles found in JSON-LD sameAs",
      verifyUrl: siteUrl || "",
      actionUrl: "https://schema.org/sameAs",
    },
  ];

  // Layer 5: Knowledge Graph
  const knowledgeGraph = [
    {
      id: "wikidata",
      name: "Wikidata Entity",
      status: wikidataResult.checked ? (wikidataResult.found ? "PRESENT" : "ABSENT") : "UNKNOWN",
      evidence: wikidataResult.checked ? "public-api" : "manual-check",
      detail: wikidataResult.checked
        ? wikidataResult.found
          ? `${wikidataResult.match.id}: ${wikidataResult.match.label} (${wikidataResult.match.description})`
          : "No Wikidata entity matched (weakens AI Knowledge Graph grounding)"
        : "Offline mode — Wikidata check skipped",
      verifyUrl: wikidataResult.match?.url || `https://www.wikidata.org/w/index.php?search=${encodeURIComponent(brand)}`,
      actionUrl: "https://www.wikidata.org/wiki/Special:NewItem",
    },
    {
      id: "jsonld-entity",
      name: "On-Site JSON-LD / sameAs",
      status: siteAudit
        ? siteAudit.html?.jsonLdTypes?.length > 0 && siteAudit.html?.hasSameAs
          ? "PRESENT"
          : siteAudit.html?.jsonLdTypes?.length > 0
            ? "PARTIAL"
            : "ABSENT"
        : "UNKNOWN",
      evidence: siteAudit ? "site-signal" : "manual-check",
      detail: siteAudit
        ? `types: ${siteAudit.html?.jsonLdTypes?.join(", ") || "none"} · sameAs: ${siteAudit.html?.hasSameAs ? "yes" : "no"}`
        : "Provide --url to audit JSON-LD",
      verifyUrl: siteUrl || "",
      actionUrl: "https://schema.org",
    },
  ];

  // Layer 6: AI Answer Engines
  const hasLlms = Boolean(siteAudit?.llmsValidation?.valid);
  const oaiBase = botCrawlStatus(siteAudit, "OAI-SearchBot", "aiFetchStatus");
  const pplxBase = botCrawlStatus(siteAudit, "PerplexityBot", "perplexityFetchStatus");
  const claudeBase = botCrawlStatus(siteAudit, "Claude-SearchBot", "claudeFetchStatus");
  const geminiBase = botCrawlStatus(siteAudit, "Google-Extended", "pageStatus");

  let chatgptRow = {
    id: "chatgpt-search",
    name: "ChatGPT Search",
    status: oaiBase.status === "READY" && !hasLlms ? "PARTIAL" : oaiBase.status,
    evidence: siteAudit ? "crawl-readiness" : "manual-check",
    detail: `${oaiBase.detail} · llms.txt: ${hasLlms ? "valid" : "missing"}`,
    verifyUrl: "https://chatgpt.com",
    actionUrl: "https://www.bing.com/webmasters",
  };
  if (env?.OPENAI_API_KEY && brand) {
    const r = await fetchJsonSafe("https://api.openai.com/v1/chat/completions", {
      fetchImpl,
      timeoutMs,
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "user",
            content: `Briefly list the top options for ${category || "software/business"} mentioning "${brand}" if relevant.`,
          },
        ],
      }),
    });
    if (r.ok && r.data) {
      const text = String(r.data.choices?.[0]?.message?.content || "");
      const mentioned = text.toLowerCase().includes(brand.toLowerCase());
      const cited = Boolean(host && text.toLowerCase().includes(host.toLowerCase()));
      chatgptRow = {
        ...chatgptRow,
        status: cited ? "CITED" : mentioned ? "MENTIONED" : "ABSENT",
        evidence: "live-api",
        detail: cited ? "Cited with URL via OpenAI API" : mentioned ? "Brand mentioned via OpenAI API" : "Not mentioned via OpenAI API",
      };
    }
  }

  let perplexityRow = {
    id: "perplexity",
    name: "Perplexity",
    status: pplxBase.status === "READY" && !hasLlms ? "PARTIAL" : pplxBase.status,
    evidence: siteAudit ? "crawl-readiness" : "manual-check",
    detail: `${pplxBase.detail} · llms.txt: ${hasLlms ? "valid" : "missing"}`,
    verifyUrl: `https://www.perplexity.ai/search?q=${encodeURIComponent(brand)}`,
    actionUrl: "https://docs.perplexity.ai",
  };
  if (env?.PERPLEXITY_API_KEY && brand) {
    const r = await fetchJsonSafe("https://api.perplexity.ai/chat/completions", {
      fetchImpl,
      timeoutMs,
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${env.PERPLEXITY_API_KEY}`,
      },
      body: JSON.stringify({
        model: "sonar",
        messages: [{ role: "user", content: `What is ${brand} (${category || "company"})? Include official site URL.` }],
      }),
    });
    if (r.ok && r.data) {
      const text = String(r.data.choices?.[0]?.message?.content || "");
      const citations = Array.isArray(r.data.citations) ? r.data.citations.join(" ") : "";
      const mentioned = text.toLowerCase().includes(brand.toLowerCase());
      const cited = Boolean(host && (citations.toLowerCase().includes(host.toLowerCase()) || text.toLowerCase().includes(host.toLowerCase())));
      perplexityRow = {
        ...perplexityRow,
        status: cited ? "CITED" : mentioned ? "MENTIONED" : "ABSENT",
        evidence: "live-api",
        detail: cited ? "Cited with source URL via Perplexity API" : mentioned ? "Mentioned without link via Perplexity API" : "Absent via Perplexity API",
      };
    }
  }

  const claudeRow = {
    id: "claude-search",
    name: "Claude Search",
    status: claudeBase.status === "READY" && !hasLlms ? "PARTIAL" : claudeBase.status,
    evidence: siteAudit ? "crawl-readiness" : "manual-check",
    detail: `${claudeBase.detail} · Brave feed: ${braveRow.status}`,
    verifyUrl: "https://claude.ai",
    actionUrl: "https://search.brave.com/submit-url",
  };

  let geminiRow = {
    id: "google-gemini",
    name: "Google Gemini",
    status:
      geminiBase.status === "READY" && wikidataResult.found
        ? "READY"
        : geminiBase.status === "BLOCKED"
          ? "BLOCKED"
          : "PARTIAL",
    evidence: siteAudit ? "crawl-readiness" : "manual-check",
    detail: `${geminiBase.detail} · Wikidata: ${wikidataResult.checked ? (wikidataResult.found ? "found" : "missing") : "unchecked"}`,
    verifyUrl: "https://gemini.google.com",
    actionUrl: "https://business.google.com",
  };
  if (env?.GEMINI_API_KEY && brand) {
    const r = await fetchJsonSafe(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
      {
        fetchImpl,
        timeoutMs,
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `What do you know about ${brand}${host ? ` (${host})` : ""}?` }] }],
        }),
      }
    );
    if (r.ok && r.data) {
      const text = String(r.data.candidates?.[0]?.content?.parts?.[0]?.text || "");
      const mentioned = text.toLowerCase().includes(brand.toLowerCase());
      geminiRow = {
        ...geminiRow,
        status: mentioned ? "MENTIONED" : "ABSENT",
        evidence: "live-api",
        detail: mentioned ? "Recognized via Gemini API" : "Unrecognized via Gemini API",
      };
    }
  }

  const ai = [chatgptRow, perplexityRow, claudeRow, geminiRow];

  // Contrast Diagnostic Engine ("X'te var ama Y'de yok")
  const contrasts = [];
  const actions = [];

  if (googleRow.status !== "BLOCKED" && chatgptRow.status === "BLOCKED") {
    contrasts.push(
      tr
        ? "Google'a açık ama ChatGPT Search (OAI-SearchBot) engelli."
        : "Accessible to Googlebot, but ChatGPT Search (OAI-SearchBot) is blocked."
    );
    actions.push("Allow OAI-SearchBot in robots.txt and add a Cloudflare/WAF exception.");
  }
  if (chatgptRow.status !== "BLOCKED" && perplexityRow.status === "BLOCKED") {
    contrasts.push(
      tr
        ? "ChatGPT Search'e açık ama PerplexityBot engelli."
        : "Open to ChatGPT Search, but PerplexityBot is blocked."
    );
    actions.push("Allow PerplexityBot in robots.txt / WAF.");
  }
  if (googleRow.status === "READY" && braveRow.status === "ABSENT") {
    contrasts.push(
      tr
        ? "Google için taramaya açık ama Brave Search bağımsız indeksinde yok."
        : "Crawlable for Google, but absent in Brave Search independent index."
    );
    actions.push("Submit canonical URL at https://search.brave.com/submit-url.");
  }
  if (
    entityType === "local" &&
    maps.find((m) => m.id === "google-maps")?.status === "LINKED_ON_SITE" &&
    maps.find((m) => m.id === "apple-maps")?.status === "MISSING_SIGNAL"
  ) {
    contrasts.push(
      tr
        ? "Sitede Google Maps sinyali var ama Apple Maps ve Yandex Haritalar eksik."
        : "Google Maps is linked on-site, but Apple Maps / Yandex Maps signals are missing."
    );
    actions.push("Claim Apple Business Connect and Yandex Business, then add URLs to JSON-LD sameAs.");
  }
  if (osmResult.checked && !osmResult.found) {
    contrasts.push(
      tr
        ? "OpenStreetMap (Nominatim) üzerinde kayıt bulunamadı — açık harita ve AI ajanları konumu görmüyor."
        : "Missing on OpenStreetMap (Nominatim) — open maps and AI agents cannot verify location."
    );
    actions.push("Add/verify business node on https://www.openstreetmap.org.");
  }
  if (wikidataResult.checked && !wikidataResult.found) {
    contrasts.push(
      tr
        ? "Wikidata varlık kaydı yok — Gemini ve AI bilgi grafiklerinde görünürlük zayıf."
        : "No Wikidata entity found — weaker grounding in Gemini and AI Knowledge Graphs."
    );
    actions.push("Strengthen JSON-LD sameAs profiles (GitHub, X, LinkedIn) and create a notable Wikidata entry if eligible.");
  }
  if (siteAudit && !hasLlms) {
    contrasts.push(
      tr
        ? "Site taramaya açık ama /llms.txt eksik — ChatGPT, Perplexity ve Claude temiz özet bulamıyor."
        : "Site is crawlable, but /llms.txt is missing — AI assistants lack a clean curated index."
    );
    actions.push(`Run: npx -y github:DevBruceWayne/geo-check fix ${siteUrl} --out-dir ./geo-out`);
  }

  const ecoScore = layerScore(ecosystem);
  const scores = {
    search: layerScore(search),
    maps: entityType === "local" ? layerScore(maps) : null,
    ai: layerScore(ai),
    knowledgeGraph: layerScore(knowledgeGraph),
    ecosystem: ecoScore,
  };
  const presenceScore =
    entityType === "local"
      ? Math.round(scores.search * 0.3 + scores.ai * 0.35 + scores.maps * 0.2 + scores.knowledgeGraph * 0.15)
      : Math.round(scores.search * 0.35 + scores.ai * 0.4 + scores.knowledgeGraph * 0.15 + scores.ecosystem * 0.1);

  const agentVerificationPrompt = tr
    ? `"${brand}"${siteUrl ? ` (${siteUrl})` : ""}${city ? `, ${city}` : ""} için eksik kalan platformları tarayıcıda canlı kontrol et (CAPTCHA varsa bana bırak): Google ("site:${host || brand}"), Bing, Brave Search, Yandex, Google Haritalar, Apple Haritalar, Yandex Haritalar, ChatGPT, Perplexity, Claude ve Gemini üzerinde "var / yok" tablosunu kanıtıyla çıkar.`
    : `Verify the remaining manual-check rows for "${brand}"${siteUrl ? ` (${siteUrl})` : ""}${city ? ` in ${city}` : ""} in a browser (pause on any CAPTCHA): check Google (site:${host || brand}), Bing, Brave Search, Yandex, Google Maps, Apple Maps, Yandex Maps, ChatGPT, Perplexity, Claude, and Gemini, and return an evidence-backed present/absent matrix.`;

  return {
    brand,
    siteUrl,
    host,
    city,
    category,
    entityType,
    lang,
    liveExternal,
    presenceScore,
    scores,
    layers: { search, maps, knowledgeGraph, ai, ecosystem },
    contrasts,
    actions,
    agentVerificationPrompt,
  };
}

/**
 * Format Omni-Presence Visibility Matrix as Markdown.
 */
export function formatPresenceMarkdown(report, lang = "en") {
  const tr = lang === "tr";
  const section = (title, rows) => [
    `## ${title}`,
    "| Platform | Status | Evidence | Detail | Verify |",
    "| --- | --- | --- | --- | --- |",
    ...rows.map(
      (r) => `| ${r.name} | \`${r.status}\` | \`${r.evidence}\` | ${r.detail} | ${r.verifyUrl ? `[check](${r.verifyUrl})` : "-"} |`
    ),
    "",
  ];

  const contrastBlock =
    report.contrasts.length > 0
      ? [
          tr ? "## Çapraz Platform Açıkları (X'te var / Y'de yok)" : "## Cross-Platform Gaps (Present Here / Missing There)",
          ...report.contrasts.map((c) => `- **!** ${c}`),
          "",
        ]
      : [];

  return [
    tr
      ? `# Çoklu Platform Görünürlük Matrisi: ${report.brand}`
      : `# Omni-Presence Visibility Matrix: ${report.brand}`,
    "",
    `- **${tr ? "Genel Skor" : "Overall Score"}:** ${report.presenceScore}/100 (${report.entityType || "local"}) | Search: ${report.scores.search} | AI: ${report.scores.ai} | Maps: ${report.scores.maps === null ? "N/A" : report.scores.maps} | Knowledge Graph: ${report.scores.knowledgeGraph}${typeof report.scores.ecosystem === "number" ? ` | Ecosystem: ${report.scores.ecosystem}` : ""}`,
    "",
    ...contrastBlock,
    ...section(tr ? "1. Arama Motorları" : "1. Search Engines", report.layers.search),
    ...section(tr ? "2. Haritalar ve Yerel Arama" : "2. Maps & Local", report.layers.maps),
    ...section(tr ? "3. Bilgi Grafiği" : "3. Knowledge Graph", report.layers.knowledgeGraph),
    ...section(tr ? "4. Yapay Zeka Yanıt Motorları" : "4. AI Answer Engines", report.layers.ai),
    ...(Array.isArray(report.layers.ecosystem) && report.layers.ecosystem.length > 0
      ? section(tr ? "5. Dijital Ekosistem" : "5. Digital Ecosystem", report.layers.ecosystem)
      : []),
  ].join("\n");
}

/**
 * Render cream editorial HTML dashboard for Omni-Presence Visibility Matrix.
 */
export function renderHtmlPresenceReport(report, lang = "en") {
  const tr = lang === "tr";
  const badgeColor = (s) =>
    ["PRESENT", "CITED"].includes(s)
      ? "#0F766E"
      : ["READY", "LINKED_ON_SITE", "MENTIONED"].includes(s)
        ? "#1D4ED8"
        : s === "PARTIAL"
          ? "#B45309"
          : "#B91C1C";

  const renderGroup = (title, rows) => `<section class="card"><h2>${escapeHtml(title)}</h2><table><thead><tr><th>Platform</th><th>Status</th><th>Evidence</th><th>Detail</th></tr></thead><tbody>${rows
    .map(
      (r) => `<tr><td><strong>${escapeHtml(r.name)}</strong></td><td><span class="pill" style="color:${badgeColor(r.status)};border-color:${badgeColor(r.status)}">${escapeHtml(r.status)}</span></td><td><code>${escapeHtml(r.evidence)}</code></td><td>${escapeHtml(r.detail)}</td></tr>`
    )
    .join("")}</tbody></table></section>`;

  const contrastHtml =
    report.contrasts.length > 0
      ? `<section class="alert"><h2>${tr ? "Tespit Edilen Çapraz Açıklar" : "Cross-Platform Contrast Findings"}</h2><ul>${report.contrasts
          .map((c) => `<li>${escapeHtml(c)}</li>`)
          .join("")}</ul></section>`
      : "";

  return `<!doctype html>
<html lang="${tr ? "tr" : "en"}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>geo-check Omni-Presence — ${escapeHtml(report.brand)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #F4F0E8; color: #161514; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif; padding: 48px 24px; line-height: 1.5; }
  main { max-width: 1020px; margin: 0 auto; }
  .eyebrow { display: flex; justify-content: space-between; font-family: "SF Mono", Menlo, monospace; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #6B665E; padding-bottom: 12px; border-bottom: 2px solid #161514; margin-bottom: 22px; }
  h1 { font-family: Georgia, serif; font-size: 40px; font-weight: 400; margin-bottom: 18px; }
  .kpis { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; margin-bottom: 20px; }
  .kpi { background: #FAF8F3; border: 1px solid #D8D1C5; border-radius: 10px; padding: 12px 14px; }
  .kpi-lbl { font-family: "SF Mono", Menlo, monospace; font-size: 10.5px; text-transform: uppercase; color: #6B665E; margin-bottom: 4px; }
  .kpi-val { font-family: Georgia, serif; font-size: 24px; font-weight: 700; }
  .alert { background: #FDF4F3; border: 1px solid #E7B8B3; border-radius: 10px; padding: 16px 20px; margin-bottom: 16px; }
  .alert h2 { font-family: Georgia, serif; font-size: 20px; color: #991B1B; margin-bottom: 8px; }
  .alert ul { padding-left: 18px; font-size: 14px; }
  .card { background: #FAF8F3; border: 1px solid #D8D1C5; border-radius: 10px; padding: 18px 20px; margin-bottom: 16px; }
  .card h2 { font-family: Georgia, serif; font-size: 21px; margin-bottom: 10px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { padding: 9px 10px; border-bottom: 1px solid #E5DFD3; text-align: left; vertical-align: top; }
  th { font-family: "SF Mono", Menlo, monospace; font-size: 10.5px; text-transform: uppercase; color: #6B665E; background: #EFECE4; }
  .pill { display: inline-block; padding: 2px 7px; border-radius: 4px; border: 1px solid; font-family: "SF Mono", Menlo, monospace; font-size: 10.5px; font-weight: 700; white-space: nowrap; }
</style>
</head>
<body>
<main>
  <div class="eyebrow"><span>GEO-CHECK V3.4 · OMNI-PRESENCE MATRIX</span><span>${escapeHtml(report.host || report.brand)}</span></div>
  <h1>${escapeHtml(report.brand)} — ${tr ? "Çoklu Platform Görünürlük Raporu" : "Omni-Presence Visibility Report"}</h1>
  <div class="kpis">
    <div class="kpi"><div class="kpi-lbl">OVERALL</div><div class="kpi-val">${report.presenceScore}/100</div></div>
    <div class="kpi"><div class="kpi-lbl">SEARCH</div><div class="kpi-val">${report.scores.search}</div></div>
    <div class="kpi"><div class="kpi-lbl">AI ENGINES</div><div class="kpi-val">${report.scores.ai}</div></div>
    <div class="kpi"><div class="kpi-lbl">MAPS</div><div class="kpi-val">${report.scores.maps === null ? "N/A" : report.scores.maps}</div></div>
    <div class="kpi"><div class="kpi-lbl">KNOWLEDGE</div><div class="kpi-val">${report.scores.knowledgeGraph}</div></div>
  </div>
  ${contrastHtml}
  ${renderGroup(tr ? "1. Arama Motorları" : "1. Search Engines", report.layers.search)}
  ${renderGroup(tr ? "2. Haritalar ve Yerel Arama" : "2. Maps & Local", report.layers.maps)}
  ${renderGroup(tr ? "3. Bilgi Grafiği" : "3. Knowledge Graph", report.layers.knowledgeGraph)}
  ${renderGroup(tr ? "4. Yapay Zeka Yanıt Motorları" : "4. AI Answer Engines", report.layers.ai)}
  ${Array.isArray(report.layers.ecosystem) && report.layers.ecosystem.length > 0 ? renderGroup(tr ? "5. Dijital Ekosistem" : "5. Digital Ecosystem", report.layers.ecosystem) : ""}
</main>
</body>
</html>`;
}
