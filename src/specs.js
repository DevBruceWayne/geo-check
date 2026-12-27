/**
 * Official Primary-Source SEO & AI Search Rules Engine — zero external dependencies.
 * Grounds every audit finding and AI agent rule file in dated primary documentation
 * rather than outdated 2018 SEO folklore.
 */

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export const OFFICIAL_SPECS = [
  {
    id: "google-search-central",
    name: "Google Search Central",
    url: "https://developers.google.com/search/docs",
    scope: "Crawling, indexing, canonicalization, structured data, and spam policies",
    verifiedDate: "2026",
  },
  {
    id: "bing-webmaster",
    name: "Bing Webmaster Guidelines",
    url: "https://www.bing.com/webmasters/help/webmasters-guidelines-30fba23a",
    scope: "Bing index quality and freshness powering Edge Copilot and ChatGPT Search",
    verifiedDate: "2026",
  },
  {
    id: "schema-org",
    name: "Schema.org",
    url: "https://schema.org",
    scope: "Standardized JSON-LD vocabularies for entities, products, FAQs, and articles",
    verifiedDate: "2026",
  },
  {
    id: "cloudflare-bots",
    name: "Cloudflare AI Crawl Control",
    url: "https://developers.cloudflare.com/bots",
    scope: "Bot management, WAF exceptions, and separating AI training vs search crawlers",
    verifiedDate: "2026",
  },
  {
    id: "llms-txt",
    name: "llmstxt.org Specification",
    url: "https://llmstxt.org",
    scope: "Clean Markdown directory format (/llms.txt and /llms-full.txt) for LLM agents",
    verifiedDate: "2026",
  },
  {
    id: "indexnow",
    name: "IndexNow Protocol",
    url: "https://www.indexnow.org/documentation",
    scope: "Instant URL update notifications to Bing, Yandex, Seznam, and Naver",
    verifiedDate: "2026",
  },
  {
    id: "agent-card",
    name: "A2A Agent Card Specification",
    url: "https://a2a-protocol.org",
    scope: "Machine-readable /.well-known/agent-card.json capability descriptor",
    verifiedDate: "2026",
  },
];

const SPEC_BY_ID = Object.fromEntries(OFFICIAL_SPECS.map((s) => [s.id, s]));

export const EVIDENCE_RULES = [
  {
    id: "GC-ROBOTS-SEARCH-ALLOW",
    specId: "cloudflare-bots",
    sourceName: "Cloudflare AI Crawl Control",
    sourceUrl: "https://developers.cloudflare.com/bots",
    category: "crawlers",
    rule: "Explicitly allow live AI search bots (OAI-SearchBot, PerplexityBot, Claude-SearchBot) in robots.txt and WAF rules if you want search citations.",
    trRule: "Alıntılanmak istiyorsan robots.txt ve WAF kurallarında canlı AI arama botlarına (OAI-SearchBot, PerplexityBot, Claude-SearchBot) açıkça izin ver.",
    replaces2018Myth: "Block all unknown bots globally in WAF or robots.txt.",
    trReplaces2018Myth: "Bilinmeyen tüm botları WAF veya robots.txt ile topluca engelle.",
    matchPattern: /robots\.txt|Allow search crawlers|arama botlarini ac/i,
  },
  {
    id: "CF-WAF-403-SEPARATION",
    specId: "cloudflare-bots",
    sourceName: "Cloudflare AI Crawl Control",
    sourceUrl: "https://developers.cloudflare.com/bots",
    category: "crawlers",
    rule: "Return HTTP 200 (not 403 challenge pages) to verified AI search crawlers; separate model-training bots (GPTBot, ClaudeBot, Google-Extended) from search bots.",
    trRule: "Doğrulanmış AI arama botlarına 403 yerine HTTP 200 dön; eğitim botlarını (GPTBot, ClaudeBot, Google-Extended) arama botlarından ayrı yönet.",
    replaces2018Myth: "Treating all AI bots identically with a blanket block.",
    trReplaces2018Myth: "Tüm AI botlarını tek kuralda aynı sanıp kapatmak.",
    matchPattern: /OAI-SearchBot|PerplexityBot|Claude-SearchBot|Cloudflare|HTTP 403/i,
  },
  {
    id: "GSC-INDEX-NOINDEX",
    specId: "google-search-central",
    sourceName: "Google Search Central",
    sourceUrl: "https://developers.google.com/search/docs",
    category: "readability",
    rule: "Do not confuse robots.txt blocking with noindex; remove accidental meta robots=noindex from pages meant to rank.",
    trRule: "robots.txt engeli ile noindex etiketini karıştırma; dizine girmesi gereken sayfalardan meta robots=noindex etiketini kaldır.",
    replaces2018Myth: "Blocking a URL in robots.txt removes it from search results.",
    trReplaces2018Myth: "robots.txt ile kapatılan sayfanın indeksten silindiğini sanmak.",
    matchPattern: /meta robots=noindex/i,
  },
  {
    id: "GSC-XROBOTS-HEADER",
    specId: "google-search-central",
    sourceName: "Google Search Central",
    sourceUrl: "https://developers.google.com/search/docs",
    category: "readability",
    rule: "Audit HTTP X-Robots-Tag headers on production routes so staging headers never silently block indexing.",
    trRule: "Üretim rotalarında HTTP X-Robots-Tag başlıklarını denetle; staging kaynaklı noindex başlığı dizini sessizce kapatmasın.",
    replaces2018Myth: "Checking only HTML <meta> tags and ignoring HTTP response headers.",
    trReplaces2018Myth: "Yalnızca HTML <meta> etiketlerine bakıp HTTP başlıklarını yok saymak.",
    matchPattern: /X-Robots-Tag/i,
  },
  {
    id: "GSC-SSR-RAW-HTML",
    specId: "google-search-central",
    sourceName: "Google Search Central",
    sourceUrl: "https://developers.google.com/search/docs",
    category: "readability",
    rule: "Serve primary content and metadata in initial server-rendered HTML (SSR/SSG) because many AI crawlers do not execute client-side JavaScript.",
    trRule: "Birincil içeriği ve meta veriyi sunucudan gelen ilk HTML içinde (SSR/SSG) sun; birçok AI botu JavaScript çalıştırmaz.",
    replaces2018Myth: "Assuming every crawler waits for heavy client-side SPA hydration.",
    trReplaces2018Myth: "Her botun ağır SPA JavaScript yüklemesini bekleyeceğini varsaymak.",
    matchPattern: /Raw HTML|Ham HTML|SSR|SPA detected|SPA tespit/i,
  },
  {
    id: "SCHEMA-GRAPH-ENTITY",
    specId: "schema-org",
    sourceName: "Schema.org",
    sourceUrl: "https://schema.org",
    category: "schema",
    rule: "Use valid JSON-LD (prefer @graph connecting Organization, WebSite, SoftwareApplication, Article, or LocalBusiness) matching Schema.org types.",
    trRule: "Schema.org tiplerine uygun geçerli JSON-LD kullan (tercihen Organization, WebSite, Article ve LocalBusiness bağlayan @graph yapısı).",
    replaces2018Myth: "Using deprecated microdata hacks or skipping structured data completely.",
    trReplaces2018Myth: "Eski microdata yöntemleri veya hiç yapısal veri kullanmamak.",
    matchPattern: /JSON-LD schema|structured data/i,
  },
  {
    id: "SCHEMA-SAMEAS-VISIBLE",
    specId: "schema-org",
    sourceName: "Schema.org",
    sourceUrl: "https://schema.org",
    category: "schema",
    rule: "Populate sameAs with verified official profiles (GitHub, X, LinkedIn) and never mark up fake ratings, reviews, or hidden text absent from visible HTML.",
    trRule: "sameAs alanına doğrulanmış resmi profilleri (GitHub, X, LinkedIn) ekle; sayfada görünmeyen sahte puan, yorum veya bilgi işaretleme.",
    replaces2018Myth: "Stuffing fake AggregateRating schema to grab rich snippets.",
    trReplaces2018Myth: "Zengin sonuç almak için sayfada olmayan sahte yıldız/yorum eklemek.",
    matchPattern: /sameAs/i,
  },
  {
    id: "GSC-TITLE-DESC",
    specId: "google-search-central",
    sourceName: "Google Search Central",
    sourceUrl: "https://developers.google.com/search/docs",
    category: "technical",
    rule: "Write unique, descriptive <title> (10–70 chars) and <meta name=\"description\"> (50–170 chars) tags tailored to user intent.",
    trRule: "Kullanıcı niyetine uygun, özgün <title> (10-70 karakter) ve <meta name=\"description\"> (50-170 karakter) etiketleri yaz.",
    replaces2018Myth: "Stuffing keywords into <meta name=\"keywords\"> (ignored for years).",
    trReplaces2018Myth: "Artık kullanılmayan <meta name=\"keywords\"> etiketine kelime doldurmak.",
    matchPattern: /<title>|meta name="description"/i,
  },
  {
    id: "GSC-CANONICAL",
    specId: "google-search-central",
    sourceName: "Google Search Central",
    sourceUrl: "https://developers.google.com/search/docs",
    category: "technical",
    rule: "Declare a self-referencing or authoritative <link rel=\"canonical\"> matching the exact protocol and origin of the preferred URL.",
    trRule: "Tercih edilen URL'in protokol ve alan adıyla birebir eşleşen <link rel=\"canonical\"> etiketi tanımla.",
    replaces2018Myth: "Leaving duplicate query-param URLs to compete without canonical hints.",
    trReplaces2018Myth: "Parametreli kopya URL'leri canonical vermeden kendi haline bırakmak.",
    matchPattern: /canonical/i,
  },
  {
    id: "GSC-SITEMAP-XML",
    specId: "google-search-central",
    sourceName: "Google Search Central",
    sourceUrl: "https://developers.google.com/search/docs",
    category: "technical",
    rule: "Serve valid XML <urlset> or <sitemapindex> (never an SPA HTML soft-404) and declare it via Sitemap: inside robots.txt.",
    trRule: "Geçerli XML <urlset> veya <sitemapindex> sun (asla SPA HTML soft-404 değil) ve robots.txt içinde Sitemap: satırıyla bildir.",
    replaces2018Myth: "Submitting HTML pages or broken URLs in sitemap.xml with HTTP 200 fallbacks.",
    trReplaces2018Myth: "HTTP 200 HTML dönen bozuk sitemap yollarını geçerli sanmak.",
    matchPattern: /sitemap\.xml|sitemapindex/i,
  },
  {
    id: "BING-OG-SIGNALS",
    specId: "bing-webmaster",
    sourceName: "Bing Webmaster Guidelines",
    sourceUrl: "https://www.bing.com/webmasters/help/webmasters-guidelines-30fba23a",
    category: "technical",
    rule: "Provide clean Open Graph metadata (og:title, og:description, og:image) for social cards, Bing previews, and assistant snippets.",
    trRule: "Sosyal kartlar, Bing önizlemeleri ve asistan özetleri için temiz Open Graph (og:title, og:description, og:image) etiketleri ekle.",
    replaces2018Myth: "Ignoring OG metadata because it is not a direct classic ranking factor.",
    trReplaces2018Myth: "Klasik sıralama faktörü değil diye Open Graph etiketlerini boş bırakmak.",
    matchPattern: /Open Graph|og:title|og:image/i,
  },
  {
    id: "LLMSTXT-INDEX",
    specId: "llms-txt",
    sourceName: "llmstxt.org Specification",
    sourceUrl: "https://llmstxt.org",
    category: "aiNative",
    rule: "Publish /llms.txt as clean Markdown starting with an H1 summary and curated links to canonical docs (reject HTML soft-404 responses).",
    trRule: "/llms.txt dosyasını H1 başlığı, kısa özet ve resmi doküman linkleri içeren temiz Markdown olarak yayınla (HTML soft-404 kabul edilmez).",
    replaces2018Myth: "Dumping raw unorganized HTML archives for agents to scrape blindly.",
    trReplaces2018Myth: "Ajanların ham HTML yığınlarını körlemesine taramasını beklemek.",
    matchPattern: /\/llms\.txt/i,
  },
  {
    id: "LLMSTXT-FULL",
    specId: "llms-txt",
    sourceName: "llmstxt.org Specification",
    sourceUrl: "https://llmstxt.org",
    category: "aiNative",
    rule: "Publish /llms-full.txt with expanded factual Markdown context (features, pricing, docs, official links) so assistants answer accurately in one fetch.",
    trRule: "Asistanların tek istekte doğru yanıt vermesi için özellik, fiyat ve resmi linkleri içeren /llms-full.txt dosyasını yayınla.",
    replaces2018Myth: "Relying solely on a marketing hero banner with zero textual context.",
    trReplaces2018Myth: "Metin bağlamı olmayan sadece görsel hero banner'a güvenmek.",
    matchPattern: /\/llms-full\.txt/i,
  },
  {
    id: "A2A-AGENT-CARD",
    specId: "agent-card",
    sourceName: "A2A Agent Card Specification",
    sourceUrl: "https://a2a-protocol.org",
    category: "aiNative",
    rule: "Publish valid JSON at /.well-known/agent-card.json declaring name, url, documentationUrl, and supported skills/capabilities.",
    trRule: "/.well-known/agent-card.json adresinde name, url, documentationUrl ve yetenekleri tanımlayan geçerli JSON yayınla.",
    replaces2018Myth: "Assuming AI agents have no standardized discovery descriptor.",
    trReplaces2018Myth: "AI ajanlarının standart bir keşif dosyası olmadığını varsaymak.",
    matchPattern: /agent-card\.json/i,
  },
  {
    id: "BING-CITABILITY-STRUCTURE",
    specId: "bing-webmaster",
    sourceName: "Bing Webmaster Guidelines",
    sourceUrl: "https://www.bing.com/webmasters/help/webmasters-guidelines-30fba23a",
    category: "citability",
    rule: "Structure high-intent pages with question headings (h2/h3 ?), direct 2-sentence answers, lists, and semantic HTML tables for clean extraction.",
    trRule: "Yüksek niyetli sayfaları soru başlıkları (h2/h3 ?), 2 cümlelik doğrudan yanıtlar, listeler ve semantik tablolarla yapılandır.",
    replaces2018Myth: "Writing 2,000-word fluff intros targeting arbitrary keyword density percentages.",
    trReplaces2018Myth: "Belirli anahtar kelime yüzdesi tutturmak için uzun dolgu girişler yazmak.",
    matchPattern: /question headings|soru basliklari|citability|alintilanabilirlik/i,
  },
  {
    id: "GSC-IMAGE-ALT",
    specId: "google-search-central",
    sourceName: "Google Search Central",
    sourceUrl: "https://developers.google.com/search/docs",
    category: "citability",
    rule: "Write concise descriptive alt attributes for >= 80% of meaningful images; leave decorative images empty alt=\"\".",
    trRule: "Anlamlı görsellerin en az %80'ine açıklayıcı alt metni ekle; salt dekoratif görselleri boş bırak.",
    replaces2018Myth: "Stuffing repeated keywords into every image alt tag.",
    trReplaces2018Myth: "Her görselin alt metnine aynı anahtar kelimeleri doldurmak.",
    matchPattern: /alt text|alt metni|images/i,
  },
  {
    id: "INDEXNOW-INSTANT-PING",
    specId: "indexnow",
    sourceName: "IndexNow Protocol",
    sourceUrl: "https://www.indexnow.org/documentation",
    category: "indexing",
    rule: "Submit newly published or updated canonical URLs immediately via IndexNow so Bing, Edge Copilot, ChatGPT Search, and Yandex stay fresh.",
    trRule: "Yayınlanan veya güncellenen URL'leri IndexNow ile anında bildir ki Bing, Copilot, ChatGPT Search ve Yandex güncel kalsın.",
    replaces2018Myth: "Waiting weeks passively for crawlers to rediscover updated pages.",
    trReplaces2018Myth: "Botların güncel sayfayı haftalar sonra kendiliğinden bulmasını beklemek.",
    matchPattern: /IndexNow/i,
  },
  {
    id: "GSC-NO-KEYWORD-STUFFING",
    specId: "google-search-central",
    sourceName: "Google Search Central",
    sourceUrl: "https://developers.google.com/search/docs",
    category: "hygiene",
    rule: "Skip obsolete <meta name=\"keywords\"> and arbitrary keyword density targets; focus on original data, clear answers, and verifiable sources.",
    trRule: "Güncelliğini yitirmiş <meta name=\"keywords\"> ve yapay yoğunluk hedeflerini bırak; özgün veri, net yanıt ve doğrulanabilir kaynağa odaklan.",
    replaces2018Myth: "Hitting 2.5% keyword density + buying bulk directory backlinks.",
    trReplaces2018Myth: "%2.5 anahtar kelime yoğunluğu ve toplu spam backlink almak.",
    matchPattern: /meta name="keywords"|keyword density/i,
  },
];

/**
 * Attach official primary-source citations to each audit fix string.
 * @param {string[]} fixes
 * @returns {Array<{ fix: string, ruleId: string, sourceName: string, sourceUrl: string }>}
 */
export function attachCitationsToFindings(fixes = []) {
  const fallbackSpec = SPEC_BY_ID["google-search-central"];
  return (Array.isArray(fixes) ? fixes : []).map((fix) => {
    const text = String(fix || "");
    const matched = EVIDENCE_RULES.find((r) => r.matchPattern.test(text));
    if (matched) {
      return {
        fix: text,
        ruleId: matched.id,
        sourceName: matched.sourceName,
        sourceUrl: matched.sourceUrl,
      };
    }
    return {
      fix: text,
      ruleId: "GSC-GENERAL",
      sourceName: fallbackSpec.name,
      sourceUrl: fallbackSpec.url,
    };
  });
}

/**
 * Generate a ready-to-drop agent rules file grounded in all 7 official specs.
 * @param {"markdown" | "claude" | "cursor" | "codex"} [target]
 * @param {{ siteUrl?: string, lang?: "en" | "tr" }} [opts]
 */
export function generateAgentRulesFile(target = "markdown", opts = {}) {
  const mode = String(target || "markdown").toLowerCase();
  const tr = opts.lang === "tr";
  const siteUrl = String(opts.siteUrl || "https://example.com").replace(/\/+$/, "");

  const specLines = OFFICIAL_SPECS.map(
    (s, i) => `${i + 1}. **${s.name}** (${s.url}) — ${s.scope}`
  ).join("\n");

  const ruleRows = EVIDENCE_RULES.map((r) =>
    `| \`${r.id}\` | ${tr ? r.trRule : r.rule} | ~~${tr ? r.trReplaces2018Myth : r.replaces2018Myth}~~ | [${r.sourceName}](${r.sourceUrl}) |`
  ).join("\n");

  const body = `# ${tr ? "Resmi SEO & AI Arama Kuralları (geo-check Kanun)" : "Official Primary-Source SEO & AI Search Rules (geo-check Kanun)"}

> ${tr ? "Bu kurallar 2018 SEO efsaneleri yerine doğrudan resmi kaynaklara dayanır." : "These rules trace directly to official primary specifications — never invent outdated 2018 SEO folklore."}
> ${tr ? "Hedef Site" : "Target Site"}: \`${siteUrl}\`

## ${tr ? "7 Resmi Birincil Kaynak" : "7 Official Primary Sources"}
${specLines}

## ${tr ? "Kanıtlı Kurallar vs 2018 Efsaneleri" : "Traceable Rules vs 2018 Myths"}
| ID | ${tr ? "2026 Resmi Kural" : "Official Rule"} | ${tr ? "Terk Edilen Eski Efsane" : "Replaces Outdated Myth"} | ${tr ? "Kaynak" : "Source"} |
| --- | --- | --- | --- |
${ruleRows}

## ${tr ? "Doğrulama Komutları" : "Verification Commands"}
\`\`\`bash
npx -y github:DevBruceWayne/geo-check audit ${siteUrl} --min-score 90
npx -y github:DevBruceWayne/geo-check project . --sarif
npx -y github:DevBruceWayne/geo-check skills validate
\`\`\`
`;

  if (mode === "cursor") {
    return `---
description: Evidence-based SEO and AI search visibility rules grounded in Google, Bing, Schema.org, Cloudflare, llmstxt.org, IndexNow, and A2A specs.
alwaysApply: true
---

${body}`;
  }

  return body;
}

/**
 * Export official rules files for Claude Code, Cursor, and Codex/AGENTS.md.
 * Never overwrites existing files unless force=true.
 * @param {string} projectDir
 * @param {{ target?: "all" | "claude" | "cursor" | "codex", siteUrl?: string, lang?: "en" | "tr", force?: boolean }} [opts]
 */
export function exportAgentRules(projectDir, opts = {}) {
  const root = resolve(projectDir);
  const target = String(opts.target || "all").toLowerCase();
  const force = Boolean(opts.force);
  const siteUrl = opts.siteUrl || "https://example.com";
  const lang = opts.lang === "tr" ? "tr" : "en";

  const targets = [];
  if (target === "all" || target === "claude") {
    targets.push({
      dest: join(root, ".claude", "rules", "seo-geo-official-specs.md"),
      content: generateAgentRulesFile("claude", { siteUrl, lang }),
    });
  }
  if (target === "all" || target === "cursor") {
    targets.push({
      dest: join(root, ".cursor", "rules", "seo-geo-official-specs.mdc"),
      content: generateAgentRulesFile("cursor", { siteUrl, lang }),
    });
  }
  if (target === "all" || target === "codex" || target === "markdown") {
    targets.push({
      dest: join(root, "SEO-GEO-OFFICIAL-RULES.md"),
      content: generateAgentRulesFile("codex", { siteUrl, lang }),
    });
  }

  const created = [];
  const skipped = [];
  for (const item of targets) {
    if (existsSync(item.dest) && !force) {
      skipped.push(item.dest);
      continue;
    }
    mkdirSync(dirname(item.dest), { recursive: true });
    writeFileSync(item.dest, item.content, "utf8");
    created.push(item.dest);
  }
  return { projectDir: root, created, skipped };
}
