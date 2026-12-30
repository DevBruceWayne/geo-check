/**
 * Catalog and installer for the bundled Turkish heritage SEO & GEO Agent Skill Suite.
 */

import { cpSync, existsSync, mkdirSync, readFileSync } from "node:fs";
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
    name: "kalem",
    title: "Kalem — Content & Blog Architecture Master",
    trTitle: "Kalem — Blog & İçerik Mimarisi Ustası",
    role: "Codebase-First Blog & Citability",
    description:
      "Reads the codebase to plan 12-article 4-cluster blogs, scaffold MDX drafts with @graph JSON-LD, and lint for anti-AI-slop quality.",
    trDescription:
      "Projeyi okuyup 4 kümede 12 içerik planlar, @graph JSON-LD'li MDX taslaklar üretir ve AI-slop denetimi yapar.",
    flagship: false,
  },
  {
    name: "kale",
    title: "Kale — Authority, Backlinks & Internal Link Architect",
    trTitle: "Kale — Backlink, Otorite & İç Link Mimarı",
    role: "White-Hat Directories & Link Graph",
    description:
      "Audits internal link graphs for orphan routes, builds 25-channel white-hat directory plans, linkable assets, and Show HN/PR templates.",
    trDescription:
      "İç link ağındaki yetim sayfaları bulur, 25 ücretsiz otoriteli dizin planı, link mıknatısı ve PR şablonları çıkarır.",
    flagship: false,
  },
  {
    name: "kanun",
    title: "Kanun — Official Primary-Source Rules Guard",
    trTitle: "Kanun — Resmi Kaynak & Standartlar Muhafızı",
    role: "7 Official Specs & Agent Rules Export",
    description:
      "Grounds every SEO/GEO rule in 7 official specs (Google, Bing, Schema.org, Cloudflare, llmstxt.org, IndexNow, A2A) and exports rules to Claude, Cursor & Codex.",
    trDescription:
      "2018 efsaneleri yerine 7 resmi kaynağı (Google, Bing, Schema, Cloudflare, llms.txt, IndexNow, A2A) kural olarak Claude, Cursor ve Codex'e aktarır.",
    flagship: false,
  },
  {
    name: "geo-visibility",
    title: "GEO Visibility Suite Router",
    trTitle: "GEO Görünürlük Süit Yönlendiricisi",
    role: "Umbrella Router",
    description:
      "Umbrella router connecting fatih, alparslan, bilge, piri, ulak, gozcu, kalem, kale, and kanun with shared webmaster references.",
    trDescription:
      "fatih, alparslan, bilge, piri, ulak, gozcu, kalem, kale ve kanun skill'lerini ortak webmaster rehberiyle tek çatı altında yönlendirir.",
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

const REQUIRED_SECTIONS = ["## When to Use", "## Workflow", "## Done Criteria"];
const VALID_SUBCOMMANDS = new Set([
  "init",
  "audit",
  "project",
  "fix",
  "indexnow",
  "skills",
  "compare",
  "mcp",
  "prompts",
  "batch",
  "badge",
  "blog",
  "backlinks",
  "cite",
  "serve",
  "rules",
  "crawl",
  "schema",
  "maps",
  "presence",
  "pseo",
  "doctor",
  "vitals",
  "keywords",
  "links",
]);
const FORBIDDEN_TERMS = [/\befor\b/i, /\be4less\b/i];

/**
 * Mechanically validate a skill suite directory for standalone integrity,
 * frontmatter compliance, required sections, valid CLI commands, and zero leaks.
 * @param {string} skillsRoot
 * @param {Array<{ name: string }>} catalog
 * @returns {{ ok: boolean, checked: number, errors: string[] }}
 */
export function validateSkillSuite(skillsRoot = BUNDLED_SKILLS_ROOT, catalog = SKILL_CATALOG) {
  const root = resolve(skillsRoot);
  const errors = [];

  for (const entry of catalog) {
    const skillDir = join(root, entry.name);
    const skillPath = join(skillDir, "SKILL.md");

    if (!existsSync(skillPath)) {
      errors.push(`[${entry.name}] Missing SKILL.md at ${skillPath}`);
      continue;
    }

    const content = readFileSync(skillPath, "utf8");

    // 1. YAML frontmatter check
    const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fmMatch) {
      errors.push(`[${entry.name}] Missing or malformed YAML frontmatter.`);
    } else {
      const fm = fmMatch[1];
      const nameMatch = fm.match(/^name:\s*(.+)$/m);
      const descMatch = fm.match(/^description:\s*(.+)$/m);
      if (!nameMatch || nameMatch[1].trim() !== entry.name) {
        errors.push(`[${entry.name}] Frontmatter 'name' must match directory name '${entry.name}'.`);
      }
      if (!descMatch || !descMatch[1].trim()) {
        errors.push(`[${entry.name}] Frontmatter 'description' must be non-empty.`);
      } else if (descMatch[1].trim().length > 1024) {
        errors.push(`[${entry.name}] Frontmatter 'description' exceeds 1024 characters.`);
      }
    }

    // 2. Required sections check
    for (const heading of REQUIRED_SECTIONS) {
      if (!content.includes(heading)) {
        errors.push(`[${entry.name}] Missing required section: '${heading}'.`);
      }
    }

    // 3. No cross-skill relative path leaks (../)
    if (/\.\.\//.test(content)) {
      errors.push(`[${entry.name}] Contains cross-skill relative path ('../'); keep each skill self-contained.`);
    }

    // 4. All referenced references/*.md files must exist inside this skill's own folder
    const refMatches = [...content.matchAll(/references\/[a-zA-Z0-9._-]+\.md/g)];
    const uniqueRefs = [...new Set(refMatches.map((m) => m[0]))];
    for (const relRef of uniqueRefs) {
      const fullRef = join(skillDir, relRef);
      if (!existsSync(fullRef)) {
        errors.push(`[${entry.name}] Referenced file missing: ${relRef}`);
      }
    }

    // 5. All `npx -y github:DevBruceWayne/geo-check <subcmd>` or backticked `geo-check <subcmd>` invocations must use valid subcommands
    for (const m of content.matchAll(/(?:npx\s+(?:-y\s+)?(?:github:DevBruceWayne\/)?|`)geo-check\s+([a-z][a-z0-9-]*)/g)) {
      const cmd = m[1];
      if (!VALID_SUBCOMMANDS.has(cmd)) {
        errors.push(`[${entry.name}] Unknown geo-check subcommand referenced: '${cmd}'.`);
      }
    }

    // 6. Privacy leak check across SKILL.md and its local references
    for (const termRe of FORBIDDEN_TERMS) {
      if (termRe.test(content)) {
        errors.push(`[${entry.name}] Forbidden private term matched in SKILL.md: ${termRe}`);
      }
      for (const relRef of uniqueRefs) {
        const fullRef = join(skillDir, relRef);
        if (existsSync(fullRef) && termRe.test(readFileSync(fullRef, "utf8"))) {
          errors.push(`[${entry.name}] Forbidden private term matched in ${relRef}: ${termRe}`);
        }
      }
    }
  }

  return {
    ok: errors.length === 0,
    checked: catalog.length,
    errors,
  };
}
