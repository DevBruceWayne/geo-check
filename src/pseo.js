/**
 * Zero-dependency duplicate-safe Programmatic SEO (pSEO) generator (`geo-check pseo`).
 * Supports JSON and RFC-4180 quoted CSV datasets, three templates
 * (city-service, comparison, directory), @graph JSON-LD (WebPage + FAQPage + BreadcrumbList),
 * pairwise Jaccard duplicate-content guard, thin-page warning, sitemap-pseo.xml, and hub index.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";

const VALID_TEMPLATES = new Set(["city-service", "comparison", "directory"]);
const VALID_FORMATS = new Set(["html", "mdx"]);

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeXml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function slugify(value) {
  const trMap = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", Ç: "c", Ğ: "g", İ: "i", Ö: "o", Ş: "s", Ü: "u" };
  return String(value ?? "")
    .replace(/[çğıöşüÇĞİÖŞÜ]/g, (ch) => trMap[ch] || ch)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "page";
}

function normalizeSiteUrl(url) {
  const raw = String(url || "https://example.com").trim().replace(/\/+$/, "");
  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://${raw}`;
}

function normalizeBasePath(basePath) {
  const raw = String(basePath || "/guides").trim();
  const withLead = raw.startsWith("/") ? raw : `/${raw}`;
  return withLead.replace(/\/+$/, "") || "/guides";
}

/**
 * RFC-4180 CSV parser supporting quoted fields, embedded commas/newlines, and escaped quotes ("").
 * @param {string} text
 * @returns {Array<Record<string, string>>}
 */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  const src = String(text || "").replace(/^\uFEFF/, "");

  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\r") {
      if (src[i + 1] === "\n") i += 1;
      row.push(field.trim());
      if (row.some((cell) => cell !== "")) rows.push(row);
      row = [];
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      if (row.some((cell) => cell !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell !== "")) rows.push(row);

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((cols) => {
    const obj = {};
    for (let i = 0; i < headers.length; i += 1) {
      const key = headers[i] || `col_${i}`;
      obj[key] = cols[i] ?? "";
    }
    return obj;
  });
}

/**
 * Parse a pSEO dataset from an array of objects, a .json/.csv file path, or raw JSON/CSV text.
 * @param {Array<object>|string} fileOrRows
 * @returns {Array<Record<string, any>>}
 */
export function parsePseoDataset(fileOrRows) {
  if (Array.isArray(fileOrRows)) {
    return fileOrRows.filter((r) => r && typeof r === "object" && !Array.isArray(r));
  }
  if (typeof fileOrRows !== "string" || !fileOrRows.trim()) {
    throw new Error("pSEO dataset must be an array of rows or a path/string containing JSON or CSV.");
  }

  const trimmed = fileOrRows.trim();
  const isPath = !trimmed.includes("\n") && !trimmed.startsWith("[") && !trimmed.startsWith("{") && existsSync(trimmed);
  const raw = isPath ? readFileSync(trimmed, "utf8") : trimmed;
  const ext = isPath ? extname(trimmed).toLowerCase() : "";

  if (ext === ".json" || raw.trimStart().startsWith("[") || raw.trimStart().startsWith("{")) {
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.rows) ? parsed.rows : null;
    if (!list) {
      throw new Error("JSON pSEO dataset must be an array of objects or { rows: [...] }.");
    }
    return list.filter((r) => r && typeof r === "object" && !Array.isArray(r));
  }

  return parseCsv(raw);
}

function getField(row, keys, fallback = "") {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null && String(row[key]).trim() !== "") {
      return String(row[key]).trim();
    }
    const lower = key.toLowerCase();
    for (const rk of Object.keys(row)) {
      if (rk.toLowerCase() === lower && row[rk] !== undefined && row[rk] !== null && String(row[rk]).trim() !== "") {
        return String(row[rk]).trim();
      }
    }
  }
  return fallback;
}

function splitList(value) {
  return String(value || "")
    .split(/[;|]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function tokenizeForSimilarity(text) {
  const words = String(text || "")
    .toLowerCase()
    .replace(/<[^>]+>/g, " ")
    .replace(/[^a-z0-9çğıöşü]+/gi, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 2);
  if (words.length < 3) return new Set(words);
  const shingles = new Set();
  for (let i = 0; i <= words.length - 3; i += 1) {
    shingles.add(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
  }
  return shingles;
}

function jaccardSimilarity(setA, setB) {
  if (setA.size === 0 && setB.size === 0) return 1;
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : Number((intersection / union).toFixed(4));
}

function countWords(text) {
  const clean = String(text || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/---[\s\S]*?---/, " ")
    .replace(/[#>*`|[\]()]/g, " ")
    .trim();
  return clean ? clean.split(/\s+/).filter(Boolean).length : 0;
}

function buildRowContent(row, index, { template, brand, lang }) {
  const tr = lang === "tr";

  if (template === "comparison") {
    const productA = getField(row, ["productA", "primary", "a", "brandA"], brand || "Option A");
    const productB = getField(row, ["productB", "competitor", "b", "alternative"], `Alternative ${index + 1}`);
    const category = getField(row, ["category", "vertical", "topic"], tr ? "Yazılım" : "Software");
    const pricingA = getField(row, ["pricingA", "priceA", "price"], tr ? "Ücretsiz / Açık Kaynak" : "Free / Open Source");
    const pricingB = getField(row, ["pricingB", "priceB"], tr ? "Ücretli plan" : "Paid plan");
    const bestForA = getField(row, ["bestForA", "strengthA", "prosA"], "");
    const bestForB = getField(row, ["bestForB", "strengthB", "prosB"], "");
    const summary = getField(row, ["summary", "description", "notes", "verdict"], "");
    const rawSlug = getField(row, ["slug"], `${productA}-vs-${productB}`);

    const title = tr
      ? `${productA} vs ${productB}: ${category} Karşılaştırması`
      : `${productA} vs ${productB}: ${category} Comparison`;
    const h1 = title;
    const description =
      summary.slice(0, 155) ||
      (tr
        ? `${productA} ve ${productB} araçlarını fiyat, özellik, kurulum ve ${category} kullanım senaryolarına göre karşılaştırın.`
        : `Compare ${productA} and ${productB} on pricing, capabilities, setup effort, and ${category} workflows.`).slice(0, 160);

    const tableRows = [
      [tr ? "Kriter" : "Criterion", productA, productB],
      [tr ? "Kategori" : "Category", category, category],
      [tr ? "Fiyat Modeli" : "Pricing Model", pricingA, pricingB],
      [tr ? "En İyi Kullanım" : "Best For", bestForA || (tr ? "Kontrol ve hız" : "Control and speed"), bestForB || (tr ? "Hazır kurulum" : "Turnkey setup")],
    ];

    const bodyParagraphs = [
      summary || (tr
        ? `${productA} ve ${productB}, ${category} alanında farklı ekiplerin önceliklerine hitap eden iki ayrı yaklaşımdır.`
        : `${productA} and ${productB} represent two distinct approaches in ${category}, suited to different engineering and business constraints.`),
      bestForA ? `${productA}: ${bestForA}` : "",
      bestForB ? `${productB}: ${bestForB}` : "",
      getField(row, ["keyDifference", "differentiator", "details"], ""),
      getField(row, ["migration", "setup", "notes"], ""),
    ].filter(Boolean);

    const faqs = tr
      ? [
          {
            q: `${productA} mı yoksa ${productB} mı tercih edilmeli?`,
            a: bestForA && bestForB
              ? `${bestForA} öncelikliyse ${productA}; ${bestForB} öncelikliyse ${productB} daha uygundur.`
              : `${category} sürecinde ${pricingA} modeliyle başlayan ekipler ${productA}, ${pricingB} kapsamını arayanlar ${productB} tarafını değerlendirmelidir.`,
          },
          {
            q: `${productA} ve ${productB} arasındaki fiyat farkı nedir?`,
            a: `${productA} fiyat modeli ${pricingA}, ${productB} fiyat modeli ise ${pricingB} olarak belirtilmiştir.`,
          },
        ]
      : [
          {
            q: `Should teams pick ${productA} or ${productB}?`,
            a: bestForA && bestForB
              ? `Pick ${productA} when ${bestForA.toLowerCase()}; pick ${productB} when ${bestForB.toLowerCase()}.`
              : `Choose ${productA} (${pricingA}) or ${productB} (${pricingB}) based on your ${category} budget and operational control needs.`,
          },
          {
            q: `How does ${productA} pricing compare to ${productB}?`,
            a: `${productA} uses ${pricingA}, while ${productB} uses ${pricingB}. Verify current plan limits before migrating production workloads.`,
          },
        ];

    return { slug: slugify(rawSlug), title, h1, description, category, entityLabel: `${productA} vs ${productB}`, tableRows, bodyParagraphs, faqs, row };
  }

  if (template === "directory") {
    const name = getField(row, ["name", "title", "tool", "item"], `Entry ${index + 1}`);
    const category = getField(row, ["category", "type", "group"], tr ? "Dizin" : "Directory");
    const region = getField(row, ["region", "city", "country", "location"], "");
    const url = getField(row, ["url", "website", "link"], "");
    const pricing = getField(row, ["pricing", "price", "cost"], "");
    const summary = getField(row, ["summary", "description", "notes", "about"], "");
    const features = splitList(getField(row, ["features", "highlights", "tags"], ""));
    const audience = getField(row, ["audience", "bestFor"], "");
    const rawSlug = getField(row, ["slug"], region ? `${name}-${region}` : name);

    const title = region
      ? `${name} (${region}) — ${category}`
      : `${name} — ${category}`;
    const h1 = title;
    const description = (
      summary ||
      (tr
        ? `${name}: ${category} kategorisinde${region ? ` ${region} odaklı` : ""} özellikler, fiyat ve değerlendirme rehberi.`
        : `${name}: structured ${category} profile${region ? ` for ${region}` : ""} with capabilities, pricing, and evaluation notes.`)
    ).slice(0, 160);

    const tableRows = [
      [tr ? "Alan" : "Field", tr ? "Detay" : "Details"],
      [tr ? "Ad" : "Name", name],
      [tr ? "Kategori" : "Category", category],
      ...(region ? [[tr ? "Bölge" : "Region", region]] : []),
      ...(pricing ? [[tr ? "Fiyat" : "Pricing", pricing]] : []),
      ...(url ? [[tr ? "Kaynak" : "Website", url]] : []),
      ...(audience ? [[tr ? "Hedef Kitle" : "Audience", audience]] : []),
    ];

    const bodyParagraphs = [
      summary || (tr ? `${name}, ${category} dizininde yer alan seçkin bir kayıttır.` : `${name} is listed under ${category} with structured attributes for comparison.`),
      features.length ? (tr ? `Öne çıkan özellikler: ${features.join(", ")}.` : `Key attributes include ${features.join(", ")}.`) : "",
      audience ? (tr ? `Kimler için uygun: ${audience}.` : `Best suited for: ${audience}.`) : "",
      getField(row, ["details", "review", "caveats"], ""),
    ].filter(Boolean);

    const faqs = tr
      ? [
          {
            q: `${name} nedir ve hangi kategoridedir?`,
            a: `${name}, ${category} kategorisinde${region ? ` ${region} odağında` : ""} ${summary || "incelenen bir kayıttır."}`,
          },
          {
            q: `${name} kimler için uygundur?`,
            a: audience || `${category} alanında${pricing ? ` ${pricing} bütçe/modeliyle` : ""} çözüm arayan ekipler için değerlendirilebilir.`,
          },
        ]
      : [
          {
            q: `What is ${name}?`,
            a: `${name} is a ${category} entry${region ? ` serving ${region}` : ""}. ${summary || ""}`.trim(),
          },
          {
            q: `Who should evaluate ${name}?`,
            a: audience || `Teams comparing ${category} options${pricing ? ` with ${pricing} pricing` : ""}.`,
          },
        ];

    return { slug: slugify(rawSlug), title, h1, description, category, entityLabel: name, tableRows, bodyParagraphs, faqs, row };
  }

  // Default: city-service
  const city = getField(row, ["city", "location", "district", "region"], "");
  const service = getField(row, ["service", "topic", "specialty", "product", "title"], `Service ${index + 1}`);
  const neighborhood = getField(row, ["neighborhood", "area", "district", "address"], "");
  const priceRange = getField(row, ["priceRange", "price", "cost"], "");
  const duration = getField(row, ["duration", "turnaround", "timeline"], "");
  const highlight = getField(row, ["highlight", "differentiator", "summary", "description"], "");
  const localNotes = getField(row, ["localNotes", "details", "notes", "tips"], "");
  const proof = getField(row, ["proof", "credentials", "stats", "rating"], "");
  const hours = getField(row, ["hours", "availability"], "");
  const phone = getField(row, ["phone", "contact"], "");
  const rawSlug = getField(row, ["slug"], city ? `${city}-${service}` : service);

  const label = city ? `${city} ${service}` : service;
  const title = brand ? `${label} | ${brand}` : label;
  const h1 = city
    ? tr
      ? `${city} ${service} Rehberi`
      : `${service} in ${city}`
    : service;
  const description = (
    highlight ||
    (tr
      ? `${city ? `${city} bölgesinde ` : ""}${service} için fiyat aralığı, süreç adımları, yerel ipuçları ve sık sorulan sorular.`
      : `Practical guide to ${service}${city ? ` in ${city}` : ""}: local pricing, turnaround, evaluation criteria, and FAQs.`)
  ).slice(0, 160);

  const tableRows = [
    [tr ? "Parametre" : "Attribute", tr ? "Değer" : "Value"],
    [tr ? "Hizmet" : "Service", service],
    ...(city ? [[tr ? "Şehir" : "City", city]] : []),
    ...(neighborhood ? [[tr ? "Semt / Bölge" : "Area", neighborhood]] : []),
    ...(priceRange ? [[tr ? "Fiyat Aralığı" : "Price Range", priceRange]] : []),
    ...(duration ? [[tr ? "Süre / Teslim" : "Timeline", duration]] : []),
    ...(hours ? [[tr ? "Çalışma Saatleri" : "Hours", hours]] : []),
    ...(phone ? [[tr ? "İletişim" : "Contact", phone]] : []),
  ];

  const bodyParagraphs = [
    highlight,
    localNotes,
    proof ? (tr ? `Doğrulanmış notlar ve kanıt: ${proof}.` : `Observed credentials and notes: ${proof}.`) : "",
    neighborhood && city
      ? tr
        ? `${city} içinde özellikle ${neighborhood} çevresinde hizmet arayanlar için randevu öncesi kapsam, yazılı teklif ve teslim takvimi netleştirilmelidir.`
        : `For inquiries around ${neighborhood} in ${city}, confirm written scope, deliverables, and scheduling windows before booking.`
      : "",
    priceRange || duration
      ? tr
        ? `Tipik beklenti: ${[priceRange ? `fiyat ${priceRange}` : "", duration ? `süre ${duration}` : ""].filter(Boolean).join(", ")}.`
        : `Typical expectations: ${[priceRange ? `pricing ${priceRange}` : "", duration ? `timeline ${duration}` : ""].filter(Boolean).join(", ")}.`
      : "",
  ].filter(Boolean);

  const faqs = tr
    ? [
        {
          q: `${city ? `${city} ` : ""}${service} fiyatları neye göre değişir?`,
          a: priceRange
            ? `Bu kapsamda gözlemlenen aralık ${priceRange} civarındadır; kesin tutar kapsam, malzeme ve teslim süresine göre belirlenir.`
            : `${service} maliyeti proje kapsamı, uzmanlık seviyesi ve teslim takvimine göre değişir.`,
        },
        {
          q: `${city ? `${city} ` : ""}${service} süreci ne kadar sürer?`,
          a: duration
            ? `Standart tamamlanma süresi ${duration} olarak planlanır.`
            : `Başlangıç görüşmesinden sonra yazılı takvim ve kilometre taşları paylaşılır.`,
        },
      ]
    : [
        {
          q: `How much does ${service}${city ? ` in ${city}` : ""} cost?`,
          a: priceRange
            ? `Reported range for this scope is ${priceRange}. Final quotes depend on requirements and timeline.`
            : `Pricing varies with scope, technical complexity, and turnaround requirements.`,
        },
        {
          q: `How long does ${service}${city ? ` in ${city}` : ""} take?`,
          a: duration
            ? `Typical turnaround is ${duration}. Confirm capacity before locking launch dates.`
            : `Timelines are confirmed after scoping deliverables and review checkpoints.`,
        },
      ];

  return { slug: slugify(rawSlug), title, h1, description, category: city || service, entityLabel: label, tableRows, bodyParagraphs, faqs, row };
}

function buildJsonLdGraph({ siteUrl, brand, basePath, canonicalUrl, title, description, faqs, lang }) {
  const hubUrl = `${siteUrl}${basePath}/`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: title,
        description,
        inLanguage: lang === "tr" ? "tr-TR" : "en-US",
        isPartOf: { "@id": `${siteUrl}/#website` },
        publisher: {
          "@type": "Organization",
          name: brand || new URL(siteUrl).hostname,
          url: siteUrl,
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${canonicalUrl}#faq`,
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: f.a,
          },
        })),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: brand || "Home", item: `${siteUrl}/` },
          { "@type": "ListItem", position: 2, name: basePath.replace(/^\//, "") || "Guides", item: hubUrl },
          { "@type": "ListItem", position: 3, name: title, item: canonicalUrl },
        ],
      },
    ],
  };
}

function renderTableHtml(tableRows) {
  if (!Array.isArray(tableRows) || tableRows.length === 0) return "";
  const [head, ...body] = tableRows;
  const ths = head.map((c) => `<th>${escapeHtml(c)}</th>`).join("");
  const trs = body
    .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`)
    .join("\n        ");
  return `<table>\n      <thead><tr>${ths}</tr></thead>\n      <tbody>\n        ${trs}\n      </tbody>\n    </table>`;
}

function renderTableMarkdown(tableRows) {
  if (!Array.isArray(tableRows) || tableRows.length === 0) return "";
  const [head, ...body] = tableRows;
  const sep = head.map(() => "---");
  return [
    `| ${head.join(" | ")} |`,
    `| ${sep.join(" | ")} |`,
    ...body.map((r) => `| ${r.join(" | ")} |`),
  ].join("\n");
}

function renderPageHtml({ canonicalUrl, title, h1, description, bodyParagraphs, tableRows, faqs, siblings, jsonLd, basePath, lang }) {
  const tr = lang === "tr";
  const bodyHtml = bodyParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("\n    ");
  const faqHtml = faqs
    .map((f) => `<section class="faq-item"><h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p></section>`)
    .join("\n    ");
  const siblingHtml = siblings.length
    ? `<nav aria-label="${tr ? "İlgili Rehberler" : "Related Guides"}"><h2>${tr ? "İlgili Sayfalar" : "Related Pages"}</h2><ul>${siblings
        .map((s) => `<li><a href="${escapeHtml(basePath)}/${escapeHtml(s.slug)}.html">${escapeHtml(s.entityLabel)}</a></li>`)
        .join("")}</ul></nav>`
    : "";

  return `<!doctype html>
<html lang="${tr ? "tr" : "en"}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body>
  <main>
    <p><a href="${escapeHtml(basePath)}/index.html">${tr ? "Tüm Rehberler" : "All Guides"}</a></p>
    <h1>${escapeHtml(h1)}</h1>
    ${bodyHtml}
    ${renderTableHtml(tableRows)}
    <section id="faq">
      <h2>${tr ? "Sık Sorulan Sorular" : "Frequently Asked Questions"}</h2>
      ${faqHtml}
    </section>
    ${siblingHtml}
  </main>
</body>
</html>
`;
}

function renderPageMdx({ canonicalUrl, title, h1, description, bodyParagraphs, tableRows, faqs, siblings, jsonLd, basePath, lang }) {
  const tr = lang === "tr";
  const fm = [
    "---",
    `title: ${JSON.stringify(title)}`,
    `description: ${JSON.stringify(description)}`,
    `canonical: ${JSON.stringify(canonicalUrl)}`,
    "---",
  ].join("\n");

  const body = bodyParagraphs.join("\n\n");
  const faqMd = faqs.map((f) => `### ${f.q}\n\n${f.a}`).join("\n\n");
  const siblingMd = siblings.length
    ? `## ${tr ? "İlgili Sayfalar" : "Related Pages"}\n\n${siblings
        .map((s) => `- [${s.entityLabel}](${basePath}/${s.slug})`)
        .join("\n")}`
    : "";

  return `${fm}

# ${h1}

${body}

${renderTableMarkdown(tableRows)}

## ${tr ? "Sık Sorulan Sorular" : "Frequently Asked Questions"}

${faqMd}

${siblingMd}

<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
`;
}

/**
 * Generate duplicate-safe Programmatic SEO pages, sitemap XML, and hub index from a dataset.
 * @param {Array<object>|string} dataset
 * @param {{ siteUrl?: string, brand?: string, template?: string, format?: string, maxSimilarity?: number, basePath?: string, lang?: string }} [opts]
 */
export function generatePseoPages(dataset, opts = {}) {
  const rows = parsePseoDataset(dataset);
  if (rows.length === 0) {
    throw new Error("pSEO dataset is empty.");
  }

  const siteUrl = normalizeSiteUrl(opts.siteUrl);
  const basePath = normalizeBasePath(opts.basePath);
  const template = VALID_TEMPLATES.has(opts.template) ? opts.template : "city-service";
  const format = VALID_FORMATS.has(opts.format) ? opts.format : "html";
  const lang = opts.lang === "tr" ? "tr" : "en";
  const brand = String(opts.brand || "").trim();
  const maxSimilarity = typeof opts.maxSimilarity === "number" && opts.maxSimilarity > 0 && opts.maxSimilarity <= 1
    ? opts.maxSimilarity
    : 0.70;

  // Deduplicate slugs deterministically
  const usedSlugs = new Map();
  const drafts = rows.map((row, idx) => {
    const built = buildRowContent(row, idx, { template, brand, lang });
    const count = usedSlugs.get(built.slug) || 0;
    usedSlugs.set(built.slug, count + 1);
    const uniqueSlug = count === 0 ? built.slug : `${built.slug}-${count + 1}`;
    return { ...built, slug: uniqueSlug };
  });

  // Compute unique prose fingerprints (before sibling cross-links so similarity measures actual row content)
  const fingerprints = drafts.map((d) => {
    const uniqueText = [
      d.title,
      d.description,
      ...d.bodyParagraphs,
      ...d.tableRows.flat(),
      ...d.faqs.map((f) => `${f.q} ${f.a}`),
    ].join(" ");
    return tokenizeForSimilarity(uniqueText);
  });

  const duplicateWarnings = [];
  let maxPairSimilarity = 0;
  for (let i = 0; i < drafts.length; i += 1) {
    for (let j = i + 1; j < drafts.length; j += 1) {
      const sim = jaccardSimilarity(fingerprints[i], fingerprints[j]);
      if (sim > maxPairSimilarity) maxPairSimilarity = sim;
      if (sim >= maxSimilarity) {
        duplicateWarnings.push({
          slugA: drafts[i].slug,
          slugB: drafts[j].slug,
          similarity: sim,
          reason: `Jaccard shingle similarity ${(sim * 100).toFixed(1)}% >= threshold ${(maxSimilarity * 100).toFixed(0)}% (risk of doorway/duplicate content).`,
        });
      }
    }
  }

  const ext = format === "mdx" ? "mdx" : "html";
  const thinWarnings = [];
  const pages = drafts.map((d, idx) => {
    const canonicalUrl = `${siteUrl}${basePath}/${d.slug}.${ext}`;
    const siblings = drafts.filter((_, sIdx) => sIdx !== idx).slice(0, 6);
    const jsonLd = buildJsonLdGraph({
      siteUrl,
      brand,
      basePath,
      canonicalUrl,
      title: d.title,
      description: d.description,
      faqs: d.faqs,
      lang,
    });
    const content = format === "mdx"
      ? renderPageMdx({ ...d, canonicalUrl, siblings, jsonLd, basePath, lang })
      : renderPageHtml({ ...d, canonicalUrl, siblings, jsonLd, basePath, lang });

    const proseForWordCount = [
      d.h1,
      ...d.bodyParagraphs,
      ...d.tableRows.flat(),
      ...d.faqs.map((f) => `${f.q} ${f.a}`),
      ...siblings.map((s) => s.entityLabel),
    ].join(" ");
    const wordCount = countWords(proseForWordCount);
    if (wordCount < 120) {
      thinWarnings.push({
        slug: d.slug,
        wordCount,
        reason: `Visible content has ${wordCount} words (< 120 minimum for strong indexability). Add richer row attributes (summary, localNotes, features, proof).`,
      });
    }

    return {
      slug: d.slug,
      fileName: `${d.slug}.${ext}`,
      canonicalUrl,
      title: d.title,
      h1: d.h1,
      description: d.description,
      entityLabel: d.entityLabel,
      wordCount,
      siblingCount: siblings.length,
      jsonLd,
      content,
    };
  });

  const flaggedSlugs = new Set([
    ...thinWarnings.map((w) => w.slug),
    ...duplicateWarnings.flatMap((w) => [w.slugA, w.slugB]),
  ]);

  const hubUrl = `${siteUrl}${basePath}/`;
  const lastmod = new Date().toISOString().slice(0, 10);
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${escapeXml(hubUrl)}</loc>
    <lastmod>${lastmod}</lastmod>
  </url>
${pages
  .map(
    (p) => `  <url>
    <loc>${escapeXml(p.canonicalUrl)}</loc>
    <lastmod>${lastmod}</lastmod>
  </url>`
  )
  .join("\n")}
</urlset>
`;

  const hubTitle = brand ? `${brand} — ${lang === "tr" ? "Rehberler" : "Guides"}` : (lang === "tr" ? "Programatik Rehber Merkezi" : "Guides Index");
  const indexHtml = `<!doctype html>
<html lang="${lang === "tr" ? "tr" : "en"}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(hubTitle)}</title>
  <meta name="description" content="${escapeHtml(`${pages.length} structured ${template} pages generated by geo-check pSEO.`)}" />
  <link rel="canonical" href="${escapeHtml(hubUrl)}" />
</head>
<body>
  <main>
    <h1>${escapeHtml(hubTitle)}</h1>
    <ul>
${pages.map((p) => `      <li><a href="./${escapeHtml(p.fileName)}">${escapeHtml(p.title)}</a> — ${escapeHtml(p.description)}</li>`).join("\n")}
    </ul>
  </main>
</body>
</html>
`;

  const indexMdx = `---
title: ${JSON.stringify(hubTitle)}
description: ${JSON.stringify(`${pages.length} structured ${template} pages generated by geo-check pSEO.`)}
canonical: ${JSON.stringify(hubUrl)}
---

# ${hubTitle}

${pages.map((p) => `- [${p.title}](${basePath}/${p.slug}) — ${p.description}`).join("\n")}
`;

  return {
    brand: brand || new URL(siteUrl).hostname,
    siteUrl,
    basePath,
    template,
    format,
    lang,
    maxSimilarity,
    totalPages: pages.length,
    passCount: pages.filter((p) => !flaggedSlugs.has(p.slug)).length,
    maxPairSimilarity,
    duplicateWarnings,
    thinWarnings,
    pages,
    sitemapXml,
    indexHtml,
    indexMdx,
  };
}

/**
 * Write a generated pSEO pack to disk: individual pages, hub index, sitemap-pseo.xml, and pseo-report.json.
 * @param {ReturnType<typeof generatePseoPages>} plan
 * @param {string} outDir
 */
export function writePseoPack(plan, outDir) {
  const target = resolve(outDir);
  mkdirSync(target, { recursive: true });
  const created = [];

  for (const page of plan.pages) {
    const dest = join(target, page.fileName);
    writeFileSync(dest, page.content, "utf8");
    created.push(dest);
  }

  const hubName = plan.format === "mdx" ? "index.mdx" : "index.html";
  const hubDest = join(target, hubName);
  writeFileSync(hubDest, plan.format === "mdx" ? plan.indexMdx : plan.indexHtml, "utf8");
  created.push(hubDest);

  const sitemapDest = join(target, "sitemap-pseo.xml");
  writeFileSync(sitemapDest, plan.sitemapXml, "utf8");
  created.push(sitemapDest);

  const reportDest = join(target, "pseo-report.json");
  const { pages, sitemapXml, indexHtml, indexMdx, ...summary } = plan;
  writeFileSync(
    reportDest,
    JSON.stringify(
      {
        ...summary,
        pages: pages.map(({ content, jsonLd, ...meta }) => meta),
      },
      null,
      2
    ),
    "utf8"
  );
  created.push(reportDest);

  return { outDir: target, created };
}

/**
 * Format a pSEO plan summary as clean Markdown.
 * @param {ReturnType<typeof generatePseoPages>} plan
 * @param {"en"|"tr"} [lang]
 */
export function formatPseoMarkdown(plan, lang = "en") {
  const tr = lang === "tr";
  const lines = [
    tr
      ? `## Programatik SEO (pSEO) Paketi — ${plan.brand}`
      : `## Programmatic SEO (pSEO) Pack — ${plan.brand}`,
    "",
    `- **${tr ? "Şablon" : "Template"}:** \`${plan.template}\` | **${tr ? "Biçim" : "Format"}:** \`${plan.format}\` | **${tr ? "Toplam Sayfa" : "Total Pages"}:** ${plan.totalPages}`,
    `- **${tr ? "Temiz Geçen" : "Clean Pass"}:** ${plan.passCount}/${plan.totalPages} | **${tr ? "En Yüksek Benzerlik" : "Max Pair Similarity"}:** ${(plan.maxPairSimilarity * 100).toFixed(1)}% (${tr ? "eşik" : "threshold"} ${(plan.maxSimilarity * 100).toFixed(0)}%)`,
    `- **${tr ? "Kopya Uyarısı" : "Duplicate Warnings"}:** ${plan.duplicateWarnings.length} | **${tr ? "Zayıf Sayfa Uyarısı" : "Thin Warnings"}:** ${plan.thinWarnings.length}`,
    "",
    tr ? "| Slug | Kelime | Bağlantı | Başlık |" : "| Slug | Words | Siblings | Title |",
    "| --- | ---: | ---: | --- |",
    ...plan.pages.map((p) => `| \`${p.slug}\` | ${p.wordCount} | ${p.siblingCount} | ${p.title} |`),
  ];

  if (plan.duplicateWarnings.length > 0) {
    lines.push("", tr ? "### Kopya İçerik Uyarıları" : "### Duplicate Content Warnings");
    for (const w of plan.duplicateWarnings) {
      lines.push(`- \`${w.slugA}\` <-> \`${w.slugB}\` (${(w.similarity * 100).toFixed(1)}%): ${w.reason}`);
    }
  }
  if (plan.thinWarnings.length > 0) {
    lines.push("", tr ? "### Zayıf İçerik Uyarıları (<120 kelime)" : "### Thin Content Warnings (<120 words)");
    for (const w of plan.thinWarnings) {
      lines.push(`- \`${w.slug}\` (${w.wordCount}): ${w.reason}`);
    }
  }

  return lines.join("\n");
}
