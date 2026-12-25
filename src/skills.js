/**
 * Catalog and installer for the bundled Turkish heritage SEO & GEO Agent Skill Suite.
 */

import { cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const BUNDLED_SKILLS_ROOT = resolve(HERE, "..", "skills");
export const BUNDLED_SKILL_DIR = join(BUNDLED_SKILLS_ROOT, "geo-visibility");

export const SKILL_CATALOG = [
  {
    name: "fatih",
    title: "Fatih — Supreme SEO & AI Ranking Commander",
    trTitle: "Fatih — Üst Sıra SEO & AI Komutanı",
    role: "Orchestration & Ranking Strategy",
    description:
      "Flagship end-to-end commander orchestrating audits, specialist skills, and high-intent pages across Google and AI search.",
    trDescription:
      "En güçlü ana skill: Google ve AI aramalarında üst sıralar için denetim, uzman skill koordinasyonu ve içerik stratejisini yönetir.",
    flagship: true,
  },
  {
    name: "alparslan",
    title: "Alparslan — Crawler Gatekeeper & Technical Breakthrough",
    trTitle: "Alparslan — Bot Erişimi & Teknik Geçit Açıcı",
    role: "robots.txt, WAF & SSR/SSG",
    description:
      "Opens robots.txt for 10 search/AI bots, clears Cloudflare/WAF 403 blocks, converts SPA shells to SSR HTML, and fixes noindex traps.",
    trDescription:
      "10 bot için robots.txt açar, Cloudflare/WAF 403 engellerini kaldırır, boş SPA kabuklarını SSR/SSG HTML'e çevirir.",
    flagship: false,
  },
  {
    name: "bilge",
    title: "Bilge — AI Knowledge, Citability & llms.txt Architect",
    trTitle: "Bilge — AI Bilgi, Alıntılanabilirlik & llms.txt Mimarı",
    role: "llms.txt, agent-card & Schema",
    description:
      "Authors llms.txt, llms-full.txt, agent-card.json, JSON-LD with sameAs, question headings, tables, and image alt text.",
    trDescription:
      "llms.txt, llms-full.txt, agent-card.json, JSON-LD/sameAs, soru başlıkları, tablolar ve alt metin mimarisini kurar.",
    flagship: false,
  },
  {
    name: "piri",
    title: "Piri — Maps, Local Search & Webmaster Cartography",
    trTitle: "Piri — Harita, Yerel Arama & Webmaster Kartografı",
    role: "GSC, Bing, Yandex & Maps NAP",
    description:
      "Guides Google Search Console, Bing Webmaster, Yandex Webmaster, and exact-NAP Google/Bing/Yandex Maps registration.",
    trDescription:
      "Google Search Console, Bing Webmaster, Yandex Webmaster ve birebir NAP ile Google/Bing/Yandex Harita kayıtlarını yönetir.",
    flagship: false,
  },
  {
    name: "ulak",
    title: "Ulak — Instant Indexing & Live Signal Dispatch",
    trTitle: "Ulak — Anında İndeksleme & Sinyal Habercisi",
    role: "IndexNow & CI/CD Gates",
    description:
      "Generates 32-char IndexNow keys, sends instant Bing/Yandex/Copilot URL pings, and wires --min-score CI deploy gates.",
    trDescription:
      "32 karakterli IndexNow anahtarı üretir, Bing/Yandex/Copilot'a anlık ping atar ve --min-score CI kapısını bağlar.",
    flagship: false,
  },
  {
    name: "gozcu",
    title: "Gozcu — Analytics, Citation Monitoring & Recon",
    trTitle: "Gözcü — Analitik, Alıntı Takibi & Keşif",
    role: "GA4, Citations & Regression Checks",
    description:
      "Tracks multi-page geo-check scores, GA4 AI Assistant traffic, Bing AI citations, and weekly buyer-intent prompt tests.",
    trDescription:
      "Çoklu sayfa skorlarını, GA4 AI Assistant trafiğini, Bing AI alıntılarını ve haftalık prompt görünürlüğünü izler.",
    flagship: false,
  },
  {
    name: "geo-visibility",
    title: "GEO Visibility Suite Router",
    trTitle: "GEO Görünürlük Süit Yönlendiricisi",
    role: "Umbrella Router",
    description:
      "Umbrella router connecting fatih, alparslan, bilge, piri, ulak, and gozcu with shared webmaster references.",
    trDescription:
      "fatih, alparslan, bilge, piri, ulak ve gozcu skill'lerini ortak webmaster rehberiyle tek çatı altında yönlendirir.",
    flagship: false,
  },
];

const VALID_SKILL_NAMES = new Set(SKILL_CATALOG.map((s) => s.name));

/**
 * List all bundled skills with resolved source directories and existence flags.
 */
export function listBundledSkills() {
  return SKILL_CATALOG.map((entry) => {
    const sourceDir = join(BUNDLED_SKILLS_ROOT, entry.name);
    return {
      ...entry,
      sourceDir,
      exists: existsSync(join(sourceDir, "SKILL.md")),
    };
  });
}

/**
 * Copy bundled SEO & GEO skills into a target project directory for
 * Claude Code (.claude/skills/) and Codex/Cursor/Antigravity (.agents/skills/).
 * @param {string} projectDir
 * @param {{ force?: boolean, only?: string[] | null }} opts
 * @returns {{ installedPaths: string[], skippedPaths: string[], skillsInstalled: string[] }}
 */
export function installAgentSkills(projectDir, { force = false, only = null } = {}) {
  const root = resolve(projectDir);
  let selectedNames = SKILL_CATALOG.map((s) => s.name);

  if (Array.isArray(only) && only.length > 0) {
    const cleaned = [...new Set(only.map((n) => String(n || "").trim().toLowerCase()).filter(Boolean))];
    const invalid = cleaned.filter((n) => !VALID_SKILL_NAMES.has(n));
    if (invalid.length > 0) {
      throw new Error(
        `Unknown skill(s): ${invalid.join(", ")}. Valid skills: ${SKILL_CATALOG.map((s) => s.name).join(", ")}`
      );
    }
    selectedNames = cleaned;
  }

  const installedPaths = [];
  const skippedPaths = [];
  const skillsInstalledSet = new Set();

  for (const skillName of selectedNames) {
    const src = join(BUNDLED_SKILLS_ROOT, skillName);
    if (!existsSync(join(src, "SKILL.md"))) {
      throw new Error(`Bundled skill missing SKILL.md: ${src}`);
    }

    const targets = [
      join(root, ".claude", "skills", skillName),
      join(root, ".agents", "skills", skillName),
    ];

    for (const dest of targets) {
      if (existsSync(join(dest, "SKILL.md")) && !force) {
        skippedPaths.push(dest);
        continue;
      }
      mkdirSync(dirname(dest), { recursive: true });
      cpSync(src, dest, { recursive: true, force: true });
      installedPaths.push(dest);
      skillsInstalledSet.add(skillName);
    }
  }

  return {
    installedPaths,
    skippedPaths,
    skillsInstalled: [...skillsInstalledSet],
  };
}
