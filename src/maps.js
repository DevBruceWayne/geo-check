/**
 * Zero-dependency 7-Platform Local & Maps 90-Day SEO Engine.
 * Covers Google Business Profile (Maps), Apple Business Connect, Bing Places,
 * Yandex Business, OpenStreetMap, Foursquare Places, and Waze Places, plus
 * a 0-100 local site signal auditor and a ready Claude/Codex/Grok competitor prompt.
 */

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { extractJsonLdBlocks } from "./schema.js";

export const MAPS_PLATFORMS = [
  {
    id: "google-maps",
    name: "Google Business Profile (Google Maps)",
    url: "https://business.google.com",
    reach: "Google Search local pack, Google Maps, and Gemini local answers",
    trReach: "Google Arama yerel paketi, Google Haritalar ve Gemini yerel yanıtları",
    priority: "critical",
    action: "Verify ownership, lock exact primary + secondary categories, enable Q&A and weekly posts.",
    trAction: "Sahipliği doğrula, ana ve alt kategorileri kilitle, soru-cevap ve haftalık güncellemeleri aç.",
  },
  {
    id: "apple-maps",
    name: "Apple Business Connect (Apple Maps)",
    url: "https://businessconnect.apple.com",
    reach: "Apple Maps, Siri voice search, and iOS Spotlight results",
    trReach: "Apple Haritalar, Siri sesli arama ve iOS Spotlight sonuçları",
    priority: "high",
    action: "Claim place card, add high-res cover/logo, exact hours, and Showcase offer cards.",
    trAction: "Konum kartını sahiplen, yüksek çözünürlüklü kapak/logo, çalışma saati ve Showcase kartı ekle.",
  },
  {
    id: "bing-places",
    name: "Bing Places for Business",
    url: "https://www.bingplaces.com",
    reach: "Bing Maps, Edge sidebar, Copilot, and ChatGPT Search local lookups",
    trReach: "Bing Haritalar, Edge, Copilot ve ChatGPT Search yerel sonuçları",
    priority: "high",
    action: "Import directly from Google Business Profile so NAP stays synchronized automatically.",
    trAction: "Google İşletme Profili üzerinden içe aktararak NAP bilgilerini otomatik eşitle.",
  },
  {
    id: "yandex-maps",
    name: "Yandex Business (Yandex Maps)",
    url: "https://yandex.com/business",
    reach: "Yandex Maps navigation and local discovery across Türkiye & Eurasia",
    trReach: "Türkiye ve Avrasya'da Yandex Haritalar navigasyonu ve yerel aramalar",
    priority: "high",
    action: "Verify phone/address, upload storefront & interior photos, add services/price list.",
    trAction: "Telefon ve adresi doğrula, dış/iç mekan fotoğrafları ile hizmet listesini ekle.",
  },
  {
    id: "openstreetmap",
    name: "OpenStreetMap (OSM)",
    url: "https://www.openstreetmap.org",
    reach: "Open geodata layer consumed by third-party maps, delivery apps, and AI agents",
    trReach: "Üçüncü parti harita uygulamaları ve yapay zeka ajanlarını besleyen açık harita verisi",
    priority: "medium",
    action: "Add or update accurate node tags (`name`, `amenity`/`shop`, `addr:*`, `phone`, `website`, `opening_hours`).",
    trAction: "Doğru etiketlerle (`name`, `addr:*`, `phone`, `website`, `opening_hours`) konum kaydını güncelle.",
  },
  {
    id: "foursquare",
    name: "Foursquare Places",
    url: "https://foursquare.com",
    reach: "Global location graph powering enterprise APIs, Uber, and social check-in tools",
    trReach: "Birçok uygulama ve lokasyon API'sini besleyen küresel konum ağı",
    priority: "medium",
    action: "Claim venue, lock category, and confirm exact coordinates + website URL.",
    trAction: "Mekanı sahiplen, kategoriyi seç ve koordinat ile web sitesi bağlantısını doğrula.",
  },
  {
    id: "waze",
    name: "Waze Places / Local Signals",
    url: "https://www.waze.com",
    reach: "Real-time driving navigation, route stops, and physical visit intent",
    trReach: "Gerçek zamanlı araç navigasyonu ve fiziksel ziyaret sinyalleri",
    priority: "medium",
    action: "Verify parking/entrance pin placement via Waze Map Editor for accurate drop-off routing.",
    trAction: "Waze Harita Düzenleyici ile giriş ve otopark iğnesini doğru noktaya taşı.",
  },
];

const LOCAL_BUSINESS_TYPES = new Set([
  "LocalBusiness",
  "Organization",
  "Store",
  "Restaurant",
  "CafeOrCoffeeShop",
  "Dentist",
  "MedicalClinic",
  "Physician",
  "LegalService",
  "Attorney",
  "AutoRepair",
  "BeautySalon",
  "HairSalon",
  "GymOrExerciseClub",
  "HealthAndBeautyBusiness",
  "RealEstateAgent",
  "ProfessionalService",
  "AccountingService",
  "FinancialService",
  "HomeAndConstructionBusiness",
  "Hotel",
  "LodgingBusiness",
]);

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function normalizePhoneDigits(phone) {
  return String(phone || "").replace(/\D+/g, "");
}

/**
 * Generate a 7-platform, 90-day Local & Maps SEO execution plan with JSON-LD & competitor prompt.
 */
export function generateLocalMapsPlan({
  name = "My Business",
  city = "Istanbul",
  category = "Local Business",
  siteUrl = "https://example.com",
  phone = "+90 212 000 00 00",
  address = "Street Address, District",
  competitors = [],
  hours = "Mo-Sa 09:00-19:00",
  geo = null,
  lang = "en",
} = {}) {
  const tr = lang === "tr";
  const cleanName = String(name || "My Business").trim();
  const cleanCity = String(city || "Istanbul").trim();
  const cleanCategory = String(category || "Local Business").trim();
  const cleanUrl = String(siteUrl || "https://example.com").trim().replace(/\/+$/, "");
  const cleanPhone = String(phone || "+90 212 000 00 00").trim();
  const cleanAddress = String(address || "Street Address, District").trim();
  const cleanCompetitors = (Array.isArray(competitors) ? competitors : String(competitors || "").split(","))
    .map((c) => String(c || "").trim())
    .filter(Boolean);

  const nap = {
    name: cleanName,
    address: `${cleanAddress}, ${cleanCity}`,
    phone: cleanPhone,
    siteUrl: cleanUrl,
    city: cleanCity,
    category: cleanCategory,
    hours,
  };

  const localBusinessJsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: cleanName,
    url: `${cleanUrl}/`,
    telephone: cleanPhone,
    address: {
      "@type": "PostalAddress",
      streetAddress: cleanAddress,
      addressLocality: cleanCity,
      addressCountry: /istanbul|ankara|izmir|bursa|antalya|konya|adana/i.test(cleanCity) ? "TR" : "",
    },
    areaServed: cleanCity,
    openingHours: hours,
    hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${cleanName} ${cleanCity}`)}`,
    sameAs: [],
  };
  if (geo && Number.isFinite(Number(geo.lat)) && Number.isFinite(Number(geo.lng))) {
    localBusinessJsonLd.geo = {
      "@type": "GeoCoordinates",
      latitude: Number(geo.lat),
      longitude: Number(geo.lng),
    };
  }
  if (!localBusinessJsonLd.address.addressCountry) {
    delete localBusinessJsonLd.address.addressCountry;
  }

  const phases = tr
    ? [
        {
          window: "1–30. Gün",
          title: "Temel Kurulum ve Birebir NAP Eşitleme",
          goal: "7 harita ekosisteminin tamamını doğrulayıp sitede makine okunur LocalBusiness şemasını devreye almak.",
          tasks: [
            "Google Business Profile, Apple Business Connect, Bing Places, Yandex Business, OpenStreetMap, Foursquare ve Waze kayıtlarını aç veya sahiplen.",
            `Tüm platformlarda birebir aynı NAP bilgisini gir: "${nap.name}" | "${nap.address}" | "${nap.phone}".`,
            "Ana ve ikincil kategorileri en yüksek ticari niyetli rakiplerle eşleştir.",
            "Sitenin ana sayfasına LocalBusiness + PostalAddress + OpeningHours + hasMap + sameAs JSON-LD kodunu yerleştir.",
            "İlk 10+ gerçek fotoğrafı yükle (dış cephe, tabela, iç mekan, ekip ve gerçek hizmet/ürün kareleri).",
          ],
        },
        {
          window: "31–60. Gün",
          title: "Yorum Hızı, Hizmetler ve İlçe/Semt Sayfaları",
          goal: "Düzenli organik yorum akışı ve yerel arama niyetine özel iniş sayfaları kurmak.",
          tasks: [
            "Her hafta gerçek müşterilerden düzenli yorum iste (toplu/sahte yorum kesinlikle yok).",
            "Her yoruma 48 saat içinde işletme sahibi olarak doğal hizmet ve ilçe adı geçirerek yanıt ver.",
            `Hizmet + şehir/semt odaklı iniş sayfaları yayınla (ör. ${cleanCity} ${cleanCategory}) ve her birine gömülü harita + FAQ şeması ekle.`,
            "Google Business Profile ve Apple Showcase üzerinde haftalık kısa güncelleme/duyuru paylaş.",
          ],
        },
        {
          window: "61–90. Gün",
          title: "Yerel Otorite, Soru-Cevap ve Rakip Farkı Kapatma",
          goal: "Yerel bağlantılar, Q&A içeriği ve kanıtlı rakip kıyasıyla ilk 3 harita paketine girmek.",
          tasks: [
            "Ticaret odası, dernek, yerel basın ve sektörel rehberlerden yerel otorite bağlantıları topla.",
            "Google Maps Soru-Cevap (Q&A) bölümüne müşterilerin en sık sorduğu 8 gerçek soruyu net yanıtlarla ekle.",
            `İlk 3 harita rakibinin kategori, yorum sıklığı ve fotoğraf temposunu aylık karşılaştır.`,
            `90. günde \`geo-check maps "${cleanName}" --audit ${cleanUrl}\` ve \`geo-check audit ${cleanUrl}\` ile skoru yeniden doğrula.`,
          ],
        },
      ]
    : [
        {
          window: "Days 1–30",
          title: "Foundation & Exact-NAP Synchronization",
          goal: "Claim all 7 map ecosystems and ship machine-readable LocalBusiness schema on the canonical website.",
          tasks: [
            "Claim or verify Google Business Profile, Apple Business Connect, Bing Places, Yandex Business, OpenStreetMap, Foursquare, and Waze.",
            `Match NAP character-for-character everywhere: "${nap.name}" | "${nap.address}" | "${nap.phone}".`,
            "Align primary and secondary business categories with the top 3 ranking map competitors.",
            "Embed LocalBusiness + PostalAddress + OpeningHours + hasMap + sameAs JSON-LD on the homepage.",
            "Upload 10+ authentic photos (exterior signage, interior, team, and real service/product results).",
          ],
        },
        {
          window: "Days 31–60",
          title: "Review Velocity, Services & District Landing Pages",
          goal: "Build steady authentic review velocity and dedicated local intent landing pages.",
          tasks: [
            "Request authentic reviews from real customers weekly (zero bought/fake/gated reviews).",
            "Reply to every review within 48 hours referencing the actual service and neighborhood naturally.",
            `Publish service + district landing pages (e.g. ${cleanCategory} in ${cleanCity}) with embedded map & FAQ schema.`,
            "Publish weekly updates on Google Business Profile and Apple Business Connect Showcase.",
          ],
        },
        {
          window: "Days 61–90",
          title: "Local Authority, Q&A & Competitor Gap Closure",
          goal: "Close remaining authority and engagement gaps against the top 3 map pack competitors.",
          tasks: [
            "Earn local citations and backlinks from chambers of commerce, local press, and niche associations.",
            "Seed the 8 most common real customer questions and clear owner answers in GBP Q&A.",
            "Compare competitor primary categories, review velocity, and photo cadence monthly.",
            `Re-verify at Day 90 using \`geo-check maps "${cleanName}" --audit ${cleanUrl}\` and \`geo-check audit ${cleanUrl}\`.`,
          ],
        },
      ];

  const competitorList =
    cleanCompetitors.length > 0
      ? cleanCompetitors.join(", ")
      : tr
        ? "[Top 3 Google/Apple/Yandex Harita Rakibi]"
        : "[Top 3 Google/Apple/Yandex Maps Competitors]";

  const agentCompetitorPrompt = tr
    ? [
        `Aşağıdaki 90 günlük Harita ve Yerel SEO planını kullanarak "${cleanName}" (${cleanCity}, kategori: ${cleanCategory}, site: ${cleanUrl}) işletmemi rakiplerimle (${competitorList}) karşılaştır.`,
        "",
        "İstediklerim (kanıtıyla birlikte):",
        "1. Google Haritalar, Apple Haritalar ve Yandex Haritalar üzerinde rakiplerin neden üstümüzde çıktığını kategori, yorum hızı, fotoğraf temposu, NAP tutarlılığı ve web sitesi LocalBusiness şeması açısından kanıtla.",
        "2. Önümüzdeki 90 gün için hafta hafta en yüksek etkili aksiyon listesini çıkar.",
        "3. Sitemizde eksik olan LocalBusiness JSON-LD, ilçe/hizmet sayfası ve hasMap düzeltmelerini hazır kod olarak ver.",
      ].join("\n")
    : [
        `Use this 90-day Local & Maps SEO playbook to compare "${cleanName}" (${cleanCity}, category: ${cleanCategory}, site: ${cleanUrl}) against my competitors (${competitorList}).`,
        "",
        "Show me the evidence:",
        "1. Explain why those competitors outrank us on Google Maps, Apple Maps, and Yandex Maps across primary/secondary categories, review velocity, photo cadence, NAP consistency, and LocalBusiness schema.",
        "2. Give me an exact week-by-week 90-day execution plan prioritized by impact.",
        "3. Output ready-to-paste LocalBusiness JSON-LD, district/service landing page structure, and hasMap fixes for our website.",
      ].join("\n");

  return {
    lang,
    name: cleanName,
    city: cleanCity,
    category: cleanCategory,
    siteUrl: cleanUrl,
    competitors: cleanCompetitors,
    nap,
    platforms: MAPS_PLATFORMS,
    phases,
    localBusinessJsonLd,
    agentCompetitorPrompt,
  };
}

/**
 * Audit a live URL, local HTML file/directory, or raw HTML string for local/maps SEO signals (0-100).
 */
export async function auditLocalSiteSignals(
  target,
  { name = "", phone = "", city = "", fetchImpl = fetch, timeoutMs = 8000, lang = "en" } = {}
) {
  const tr = lang === "tr";
  let html = String(target || "");
  const trimmed = html.trim();

  if (/^https?:\/\//i.test(trimmed)) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl(trimmed, {
        headers: { "user-agent": "geo-check-maps/3.3" },
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${trimmed}`);
      html = await res.text();
    } finally {
      clearTimeout(timer);
    }
  } else if (trimmed.length < 260 && existsSync(trimmed)) {
    const st = statSync(trimmed);
    if (st.isDirectory()) {
      const candidate = [join(trimmed, "index.html"), join(trimmed, "public", "index.html")].find(existsSync);
      html = candidate ? readFileSync(candidate, "utf8") : "";
    } else {
      html = readFileSync(trimmed, "utf8");
    }
  }

  const { entities } = extractJsonLdBlocks(html);
  const jsonLdTypes = entities
    .map((e) => (Array.isArray(e["@type"]) ? e["@type"][0] : e["@type"]))
    .filter(Boolean)
    .map(String);

  const localEntity = entities.find((e) => {
    const t = Array.isArray(e["@type"]) ? e["@type"] : [e["@type"]];
    return t.some((x) => LOCAL_BUSINESS_TYPES.has(String(x)));
  });

  const hasLocalBusiness = Boolean(localEntity);
  const hasPostalAddress = Boolean(
    localEntity?.address && (typeof localEntity.address === "string" || Object.keys(localEntity.address).length > 0)
  );
  const hasPhone = Boolean(
    localEntity?.telephone ||
      /href=["']tel:[^"']+/i.test(html) ||
      (phone && normalizePhoneDigits(html).includes(normalizePhoneDigits(phone)))
  );
  const hasMapSignal = Boolean(
    localEntity?.hasMap ||
      /maps\.google\.|google\.com\/maps|maps\.apple\.com|yandex\.[a-z.]+\/maps|openstreetmap\.org/i.test(html)
  );
  const hasHours = Boolean(localEntity?.openingHours || localEntity?.openingHoursSpecification);
  const hasSameAs = Boolean(Array.isArray(localEntity?.sameAs) && localEntity.sameAs.length > 0);

  const visibleLower = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .toLowerCase();

  let napMatch = false;
  if (city || phone || name) {
    const cityOk = !city || visibleLower.includes(String(city).toLowerCase());
    const nameOk = !name || visibleLower.includes(String(name).toLowerCase());
    const phoneOk = !phone || normalizePhoneDigits(html).includes(normalizePhoneDigits(phone));
    napMatch = cityOk && nameOk && phoneOk;
  } else {
    napMatch = hasPostalAddress && hasPhone;
  }

  const signals = {
    localBusinessSchema: { ok: hasLocalBusiness, points: hasLocalBusiness ? 25 : 0, max: 25 },
    postalAddress: { ok: hasPostalAddress, points: hasPostalAddress ? 15 : 0, max: 15 },
    phoneSignal: { ok: hasPhone, points: hasPhone ? 15 : 0, max: 15 },
    mapSignal: { ok: hasMapSignal, points: hasMapSignal ? 15 : 0, max: 15 },
    openingHours: { ok: hasHours, points: hasHours ? 10 : 0, max: 10 },
    sameAsProfiles: { ok: hasSameAs, points: hasSameAs ? 10 : 0, max: 10 },
    napMatch: { ok: napMatch, points: napMatch ? 10 : 0, max: 10 },
  };

  const score = Object.values(signals).reduce((s, x) => s + x.points, 0);
  const findings = [];
  if (!hasLocalBusiness)
    findings.push(tr ? "LocalBusiness JSON-LD şeması eksik (25 puan)." : "Missing LocalBusiness JSON-LD schema (25 pts).");
  if (!hasPostalAddress)
    findings.push(tr ? "JSON-LD içinde PostalAddress / address eksik (15 puan)." : "Missing PostalAddress/address in JSON-LD (15 pts).");
  if (!hasPhone)
    findings.push(tr ? "telephone veya tel: telefon bağlantısı bulunamadı (15 puan)." : "Missing telephone field or tel: link (15 pts).");
  if (!hasMapSignal)
    findings.push(tr ? "hasMap veya Google/Apple/Yandex Harita bağlantısı yok (15 puan)." : "Missing hasMap or Google/Apple/Yandex Maps link/embed (15 pts).");
  if (!hasHours)
    findings.push(tr ? "openingHours / çalışma saati bilgisi eksik (10 puan)." : "Missing openingHours / openingHoursSpecification (10 pts).");
  if (!hasSameAs)
    findings.push(tr ? "sameAs doğrulanmış profil bağlantıları eksik (10 puan)." : "Missing verified sameAs links in JSON-LD (10 pts).");
  if (!napMatch)
    findings.push(tr ? "Görünür sayfa metninde birebir NAP eşleşmesi eksik (10 puan)." : "Exact-NAP details not matched in visible page copy (10 pts).");

  return {
    target: String(target || ""),
    score,
    signals,
    findings,
    jsonLdTypes,
  };
}

/**
 * Format the 90-day Local & Maps SEO plan as Markdown.
 */
export function formatMapsPlanMarkdown(plan, lang = "en") {
  const tr = lang === "tr";
  const platformRows = plan.platforms.map(
    (p, i) => `| ${i + 1} | [${p.name}](${p.url}) | \`${p.priority}\` | ${tr ? p.trReach : p.reach} |`
  );
  const phaseBlocks = plan.phases.flatMap((ph) => [
    `### ${ph.window} — ${ph.title}`,
    `*${ph.goal}*`,
    "",
    ...ph.tasks.map((t) => `- [ ] ${t}`),
    "",
  ]);

  return [
    tr
      ? `# ${plan.name} (${plan.city}) — 90 Günlük Harita & Yerel SEO Planı`
      : `# ${plan.name} (${plan.city}) — 90-Day Local & Maps SEO Playbook`,
    "",
    `> **Exact-NAP:** \`${plan.nap.name}\` | \`${plan.nap.address}\` | \`${plan.nap.phone}\` | \`${plan.nap.siteUrl}\``,
    "",
    tr ? "## 1. 7 Harita Ekosistemi" : "## 1. 7 Map Ecosystems",
    tr ? "| # | Platform | Öncelik | Kapsam |" : "| # | Platform | Priority | Reach |",
    "| ---: | --- | --- | --- |",
    ...platformRows,
    "",
    tr ? "## 2. 90 Günlük Aksiyon Planı" : "## 2. 90-Day Execution Plan",
    "",
    ...phaseBlocks,
    tr ? "## 3. Claude / Codex / Grok Rakip Analiz Promptu" : "## 3. Claude / Codex / Grok Competitor Audit Prompt",
    "```text",
    plan.agentCompetitorPrompt,
    "```",
  ].join("\n");
}

/**
 * Render cream editorial HTML report for the 90-day Local & Maps SEO plan.
 */
export function renderHtmlMapsReport(plan, lang = "en") {
  const tr = lang === "tr";
  const pRows = plan.platforms
    .map(
      (p, i) => `<tr><td>${i + 1}</td><td><strong><a href="${escapeHtml(p.url)}" target="_blank" rel="noopener">${escapeHtml(p.name)}</a></strong></td><td><code>${escapeHtml(p.priority)}</code></td><td>${escapeHtml(tr ? p.trAction : p.action)}</td></tr>`
    )
    .join("\n");
  const phaseCards = plan.phases
    .map(
      (ph) => `<section class="card"><h2>${escapeHtml(ph.window)} — ${escapeHtml(ph.title)}</h2><p class="goal">${escapeHtml(ph.goal)}</p><ul>${ph.tasks
        .map((t) => `<li>${escapeHtml(t)}</li>`)
        .join("")}</ul></section>`
    )
    .join("\n");

  return `<!doctype html>
<html lang="${tr ? "tr" : "en"}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>geo-check Maps 90-Day — ${escapeHtml(plan.name)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #F4F0E8; color: #161514; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif; padding: 48px 24px; line-height: 1.5; }
  main { max-width: 1000px; margin: 0 auto; }
  .eyebrow { display: flex; justify-content: space-between; font-family: "SF Mono", Menlo, monospace; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #6B665E; padding-bottom: 12px; border-bottom: 2px solid #161514; margin-bottom: 22px; }
  h1 { font-family: Georgia, serif; font-size: 40px; font-weight: 400; margin-bottom: 10px; }
  .nap { font-family: "SF Mono", Menlo, monospace; font-size: 12.5px; background: #18181B; color: #E4E4E7; padding: 12px 16px; border-radius: 8px; margin-bottom: 24px; }
  table { width: 100%; border-collapse: collapse; background: #FAF8F3; border: 1px solid #D8D1C5; border-radius: 10px; overflow: hidden; margin-bottom: 24px; }
  th, td { padding: 10px 12px; border-bottom: 1px solid #E5DFD3; text-align: left; font-size: 13.5px; }
  th { font-family: "SF Mono", Menlo, monospace; font-size: 11px; text-transform: uppercase; color: #6B665E; background: #EFECE4; }
  a { color: #0F766E; }
  .card { background: #FAF8F3; border: 1px solid #D8D1C5; border-radius: 10px; padding: 20px 22px; margin-bottom: 16px; }
  .card h2 { font-family: Georgia, serif; font-size: 22px; margin-bottom: 4px; }
  .goal { font-size: 14px; color: #57534E; margin-bottom: 10px; }
  ul { padding-left: 20px; font-size: 14px; }
  li { margin-bottom: 6px; }
  pre { background: #18181B; color: #E4E4E7; padding: 14px; border-radius: 8px; font-size: 12.5px; white-space: pre-wrap; margin-top: 10px; }
</style>
</head>
<body>
<main>
  <div class="eyebrow"><span>GEO-CHECK V3.3 · 7-PLATFORM MAPS SEO</span><span>${escapeHtml(plan.city)}</span></div>
  <h1>${escapeHtml(plan.name)} — ${tr ? "90 Günlük Harita Planı" : "90-Day Maps Playbook"}</h1>
  <div class="nap">${escapeHtml(plan.nap.name)} | ${escapeHtml(plan.nap.address)} | ${escapeHtml(plan.nap.phone)} | ${escapeHtml(plan.nap.siteUrl)}</div>
  <table><thead><tr><th>#</th><th>Platform</th><th>${tr ? "Öncelik" : "Priority"}</th><th>${tr ? "İlk Aksiyon" : "Action"}</th></tr></thead><tbody>${pRows}</tbody></table>
  ${phaseCards}
  <section class="card"><h2>${tr ? "Hazır Rakip Analiz Promptu" : "Agent Competitor Prompt"}</h2><pre>${escapeHtml(plan.agentCompetitorPrompt)}</pre></section>
</main>
</body>
</html>`;
}

/**
 * Write complete 90-day maps pack (Playbook MD, JSON-LD snippet, prompt, HTML report) to outDir.
 */
export function writeMapsPack(plan, outDir) {
  const dir = resolve(outDir);
  mkdirSync(dir, { recursive: true });
  const files = {
    "MAPS-90-DAY-PLAYBOOK.md": formatMapsPlanMarkdown(plan, plan.lang),
    "local-business-schema.html": `<script type="application/ld+json">\n${JSON.stringify(plan.localBusinessJsonLd, null, 2)}\n</script>\n`,
    "agent-competitor-prompt.txt": `${plan.agentCompetitorPrompt}\n`,
    "maps-90-day-report.html": renderHtmlMapsReport(plan, plan.lang),
  };
  const created = [];
  for (const [name, content] of Object.entries(files)) {
    const dest = join(dir, name);
    writeFileSync(dest, content, "utf8");
    created.push(dest);
  }
  return { outDir: dir, created };
}
