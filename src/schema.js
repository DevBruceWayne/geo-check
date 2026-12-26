/**
 * Deep Schema.org & Google Rich Results Validator — zero external dependencies.
 * Checks required and recommended properties across 8 core entity types
 * (Organization, WebSite, SoftwareApplication, Article/BlogPosting, FAQPage,
 * Product, LocalBusiness, BreadcrumbList).
 */

import { existsSync, readFileSync } from "node:fs";

export const SCHEMA_RULES = {
  Organization: {
    required: ["name", "url"],
    recommended: ["logo", "sameAs", "description"],
  },
  WebSite: {
    required: ["name", "url"],
    recommended: ["potentialAction", "description"],
  },
  SoftwareApplication: {
    required: ["name", "applicationCategory"],
    recommended: ["operatingSystem", "offers", "url", "description"],
  },
  Article: {
    required: ["headline", "author", "datePublished"],
    recommended: ["image", "dateModified", "publisher", "description"],
  },
  BlogPosting: {
    required: ["headline", "author", "datePublished"],
    recommended: ["image", "dateModified", "publisher", "description"],
  },
  FAQPage: {
    required: ["mainEntity"],
    recommended: ["name"],
    arrayNonEmpty: ["mainEntity"],
  },
  Product: {
    required: ["name", "offers"],
    recommended: ["image", "description", "brand", "sku"],
  },
  LocalBusiness: {
    required: ["name", "address"],
    recommended: ["telephone", "url", "openingHours", "hasMap"],
  },
  BreadcrumbList: {
    required: ["itemListElement"],
    recommended: ["name"],
    arrayNonEmpty: ["itemListElement"],
  },
  WebApplication: {
    required: ["name", "applicationCategory"],
    recommended: ["url", "operatingSystem", "offers", "description"],
  },
  MobileApplication: {
    required: ["name", "operatingSystem"],
    recommended: ["applicationCategory", "offers", "installUrl", "description"],
  },
  ItemList: {
    required: ["itemListElement"],
    recommended: ["name", "numberOfItems", "url"],
    arrayNonEmpty: ["itemListElement"],
  },
  Course: {
    required: ["name", "description"],
    recommended: ["provider", "offers", "url"],
  },
  EducationalOrganization: {
    required: ["name", "url"],
    recommended: ["logo", "sameAs", "description"],
  },
};

function isPresent(value) {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.keys(value).length > 0;
  return true;
}

function flattenEntities(node, out = []) {
  if (!node) return out;
  if (Array.isArray(node)) {
    for (const item of node) flattenEntities(item, out);
    return out;
  }
  if (typeof node === "object") {
    if (Array.isArray(node["@graph"])) {
      for (const child of node["@graph"]) flattenEntities(child, out);
    }
    if (node["@type"]) {
      out.push(node);
    }
  }
  return out;
}

/**
 * Parse every application/ld+json script block from HTML (or raw JSON-LD) and flatten @graph.
 * @param {string} input
 */
export function extractJsonLdBlocks(input) {
  const raw = String(input || "").trim();
  const entities = [];
  const invalidBlocks = [];

  if (!raw) return { entities, invalidBlocks };

  const scriptBlocks = [
    ...raw.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi),
  ].map((m) => m[1].trim());

  const candidates = scriptBlocks.length > 0 ? scriptBlocks : raw.startsWith("{") || raw.startsWith("[") ? [raw] : [];

  for (let i = 0; i < candidates.length; i += 1) {
    try {
      const parsed = JSON.parse(candidates[i]);
      flattenEntities(parsed, entities);
    } catch (err) {
      invalidBlocks.push({ blockIndex: i, error: err?.message || "Invalid JSON" });
    }
  }

  return { entities, invalidBlocks };
}

/**
 * Validate Schema.org entities from a live URL, local file path, or raw HTML/JSON-LD string.
 * @param {string} target
 * @param {{ fetchImpl?: typeof fetch, timeoutMs?: number, lang?: "en" | "tr" }} [opts]
 */
export async function validateSchemaEntities(
  target,
  { fetchImpl = fetch, timeoutMs = 8000, lang = "en" } = {}
) {
  const tr = lang === "tr";
  let source = String(target || "");

  if (/^https?:\/\//i.test(source.trim())) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl(source.trim(), {
        headers: { "user-agent": "geo-check-schema/3.2" },
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} fetching ${source}`);
      }
      source = await res.text();
    } finally {
      clearTimeout(timer);
    }
  } else if (source.trim().length < 260 && existsSync(source.trim())) {
    source = readFileSync(source.trim(), "utf8");
  }

  const { entities: rawEntities, invalidBlocks } = extractJsonLdBlocks(source);
  const entities = rawEntities.map((entity) => {
    const rawType = Array.isArray(entity["@type"]) ? entity["@type"][0] : entity["@type"];
    const type = String(rawType || "Unknown");
    const rule = SCHEMA_RULES[type];

    if (!rule) {
      return {
        type,
        knownRule: false,
        eligible: true,
        missingRequired: [],
        missingRecommended: [],
        warnings: [
          tr
            ? `Özel şema tipi (${type}) için zorunlu alan kuralı tanımlı değil.`
            : `No built-in Rich Results field rule for custom type (${type}).`,
        ],
      };
    }

    const missingRequired = rule.required.filter((f) => !isPresent(entity[f]));
    const missingRecommended = rule.recommended.filter((f) => !isPresent(entity[f]));
    const warnings = [];

    for (const arrField of rule.arrayNonEmpty || []) {
      if (isPresent(entity[arrField]) && (!Array.isArray(entity[arrField]) || entity[arrField].length === 0)) {
        warnings.push(
          tr
            ? `${type}.${arrField} boş olmayan bir dizi olmalı.`
            : `${type}.${arrField} must be a non-empty array.`
        );
      }
    }

    const eligible = missingRequired.length === 0 && warnings.length === 0;
    return {
      type,
      knownRule: true,
      eligible,
      missingRequired,
      missingRecommended,
      warnings,
    };
  });

  const eligibleCount = entities.filter((e) => e.eligible).length;
  let score = 0;
  if (entities.length > 0) {
    const reqRatio = eligibleCount / entities.length;
    const recPenalty = entities.reduce((sum, e) => sum + e.missingRecommended.length * 4, 0);
    const invPenalty = invalidBlocks.length * 20;
    score = Math.max(0, Math.min(100, Math.round(reqRatio * 100 - Math.min(30, recPenalty) - invPenalty)));
  }

  return {
    target: String(target || ""),
    entityCount: entities.length,
    eligibleCount,
    invalidBlockCount: invalidBlocks.length,
    score,
    entities,
    invalidBlocks,
    summary:
      entities.length === 0
        ? tr
          ? "Geçerli JSON-LD varlığı bulunamadı."
          : "No JSON-LD entities found."
        : tr
          ? `${eligibleCount}/${entities.length} varlık Rich Results zorunlu alanlarını karşılıyor (${invalidBlocks.length} geçersiz blok).`
          : `${eligibleCount}/${entities.length} entities satisfy Rich Results required fields (${invalidBlocks.length} invalid block(s)).`,
  };
}

/**
 * Format Schema validation output as Markdown.
 */
export function formatSchemaMarkdown(report, lang = "en") {
  const tr = lang === "tr";
  const lines = [
    tr ? `# Rich Results Schema Denetimi: ${report.target}` : `# Rich Results Schema Audit: ${report.target}`,
    "",
    `- **${tr ? "Skor" : "Score"}:** ${report.score}/100 | **${tr ? "Varlık" : "Entities"}:** ${report.eligibleCount}/${report.entityCount} eligible | **${tr ? "Geçersiz Blok" : "Invalid Blocks"}:** ${report.invalidBlockCount}`,
    `- ${report.summary}`,
  ];

  if (report.entities.length > 0) {
    lines.push("", "| Type | Eligible | Missing Required | Missing Recommended |", "| --- | --- | --- | --- |");
    for (const e of report.entities) {
      lines.push(
        `| \`${e.type}\` | ${e.eligible ? "YES" : "NO"} | ${e.missingRequired.join(", ") || "none"} | ${e.missingRecommended.join(", ") || "none"} |`
      );
    }
  }
  return lines.join("\n");
}
