/**
 * Codebase-first Blog & Content Architecture Engine — zero external dependencies.
 * Reads package.json, README.md, llms.txt, and routes to generate a 12-article
 * 4-cluster blueprint, ready-to-publish MDX drafts with @graph JSON-LD, and
 * an anti-AI-slop SEO/GEO content linter.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";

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

function readIfExists(filePath) {
  return existsSync(filePath) ? readFileSync(filePath, "utf8") : "";
}

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64) || "guide";
}

function collectRoutesAndContent(root) {
  const routes = new Set(["/"]);
  const existingBlogFiles = [];

  const scan = (dir, baseRel, depth, maxDepth = 4) => {
    if (!existsSync(dir) || depth > maxDepth) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || IGNORE_DIRS.has(entry.name)) continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        const cleanSeg = entry.name.startsWith("(") && entry.name.endsWith(")") ? "" : entry.name;
        const nextBase = cleanSeg ? `${baseRel}/${cleanSeg}` : baseRel;
        scan(full, nextBase, depth + 1, maxDepth);
      } else if (/^(page|index)\.(tsx|jsx|ts|js|astro|html|svelte|vue)$/.test(entry.name)) {
        const route = baseRel || "/";
        if (!route.includes("[")) routes.add(route);
      } else if (/\.(md|mdx)$/i.test(entry.name)) {
        existingBlogFiles.push(full);
      }
    }
  };

  scan(join(root, "app"), "", 0);
  scan(join(root, "src", "app"), "", 0);
  scan(join(root, "pages"), "", 0);
  scan(join(root, "src", "pages"), "", 0);
  scan(join(root, "src", "routes"), "", 0);
  scan(join(root, "content"), "/blog", 0);
  scan(join(root, "docs"), "/docs", 0, 2);

  return { routes: [...routes].sort(), existingBlogFiles };
}

/**
 * Inspect a local repository and extract brand, stack, features, routes, and keywords.
 * @param {string} projectDir
 */
export function extractProjectProfile(projectDir) {
  const root = resolve(projectDir);
  const pkgRaw = readIfExists(join(root, "package.json"));
  let pkg = {};
  if (pkgRaw) {
    try {
      pkg = JSON.parse(pkgRaw);
    } catch {
      pkg = {};
    }
  }

  const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  let stack = "Static / General";
  if (deps.next) stack = "Next.js";
  else if (deps.astro) stack = "Astro";
  else if (deps.nuxt) stack = "Nuxt";
  else if (deps["@sveltejs/kit"]) stack = "SvelteKit";
  else if (deps.vite && (deps.react || deps.vue)) stack = "Vite SPA";
  else if (deps.react) stack = "React";
  else if (existsSync(join(root, "wp-config.php")) || existsSync(join(root, "style.css"))) stack = "WordPress";
  else if (pkg.bin) stack = "Node.js CLI";

  const readme = readIfExists(join(root, "README.md"));
  const llms = readIfExists(join(root, "public", "llms.txt")) || readIfExists(join(root, "llms.txt"));

  const readmeTitleMatch = readme.match(/^#\s+([^\n]+)/m);
  const brand = String(pkg.name || readmeTitleMatch?.[1] || basename(root)).trim();

  const readmeHeadings = [...readme.matchAll(/^##\s+([^\n#]+)/gm)]
    .map((m) => m[1].trim())
    .filter(
      (h) =>
        !/^(quick start|getting started|installation|install|usage|subcommands|commands|options|development|verification|testing|tests|license|contributing|table of contents|toc|changelog|security|credits|acknowledgments|faq|support)$/i.test(
          h
        )
    )
    .slice(0, 8);

  const llmsFeatures = [...llms.matchAll(/^-\s+\[([^\]]+)\]/gm)].map((m) => m[1].trim()).slice(0, 6);
  const features = [...new Set([...readmeHeadings, ...llmsFeatures])].slice(0, 8);

  let summary = String(pkg.description || "").trim();
  if (!summary && readme) {
    const firstPara = readme
      .split(/\r?\n\r?\n/)
      .map((p) => p.replace(/[#>*_`\[\]]/g, "").replace(/\s+/g, " ").trim())
      .find((p) => p.length > 35 && !p.startsWith("!["));
    summary = firstPara || `${brand} official project.`;
  }
  if (!summary) summary = `${brand} official project.`;

  const { routes, existingBlogFiles } = collectRoutesAndContent(root);
  const keywords = [
    ...new Set(
      [
        ...(Array.isArray(pkg.keywords) ? pkg.keywords : []),
        ...features.flatMap((f) =>
          f
            .toLowerCase()
            .split(/[^a-z0-9-]+/)
            .filter((w) => w.length >= 4)
        ),
      ].slice(0, 12)
    ),
  ];

  return {
    projectDir: root,
    brand,
    stack,
    summary,
    features,
    routes,
    existingBlogFiles,
    keywords,
    hasReadme: Boolean(readme),
    isOpenSource: Boolean(existsSync(join(root, "LICENSE")) || pkg.license),
  };
}

/**
 * Generate a 12-article 4-cluster Blog & Content Architecture grounded in the codebase.
 * @param {string} projectDir
 * @param {{ siteUrl?: string, lang?: "en" | "tr", audience?: string }} [opts]
 */
export function generateBlogArchitecture(projectDir, opts = {}) {
  const profile = extractProjectProfile(projectDir);
  const lang = opts.lang === "tr" ? "tr" : "en";
  const tr = lang === "tr";
  const siteUrl = String(opts.siteUrl || "https://example.com").replace(/\/+$/, "");
  const audience =
    String(opts.audience || "").trim() ||
    (tr ? "geliştiriciler ve ürün kurucuları" : "developers and founders");
  const primaryFeature = profile.features[0] || (tr ? "temel mimari" : "core workflow");
  const secondaryFeature = profile.features[1] || (tr ? "otomasyon ve kurulum" : "automation setup");
  const tertiaryFeature = profile.features[2] || (tr ? "ölçüm ve raporlama" : "auditing and reporting");
  const coreLinks = profile.routes.slice(0, 3);

  const schemaTypes = ["Article", "FAQPage", "BreadcrumbList"];

  const rawItems = tr
    ? [
        // Pillar (3)
        {
          cluster: "pillar",
          title: `${profile.brand} Kapsamlı Rehber: ${primaryFeature}`,
          description: `${audience} için ${profile.brand} ile ${primaryFeature} sürecini uçtan uca anlatan ana kaynak.`,
          targetIntent: "informational",
          primaryQuestion: `${profile.brand} nedir ve ${primaryFeature} sorununu nasıl çözer?`,
          h2Outline: [
            `${profile.brand} nedir?`,
            `${primaryFeature} neden kritik?`,
            `Adım adım kurulum ve örnek çıktı`,
            `Sık sorulan sorular?`,
          ],
        },
        {
          cluster: "pillar",
          title: `${profile.stack} İçin ${secondaryFeature} Kontrol Listesi`,
          description: `${profile.stack} projelerinde sıfır hatayla ${secondaryFeature} kurmanın pratik yolu.`,
          targetIntent: "informational",
          primaryQuestion: `${profile.stack} projesinde ${secondaryFeature} nasıl kurulur?`,
          h2Outline: [
            `Hazırlık ve temel gereksinimler`,
            `Önerilen dosya yapısı`,
            `Doğrulama ve CI testi`,
            `En sık yapılan hatalar nelerdir?`,
          ],
        },
        {
          cluster: "pillar",
          title: `${audience} İçin ${tertiaryFeature} Strateji Kılavuzu`,
          description: `Ölçülebilir metriklerle ${tertiaryFeature} performansını düzenli takip etme rehberi.`,
          targetIntent: "informational",
          primaryQuestion: `${tertiaryFeature} başarısı hangi metriklerle ölçülür?`,
          h2Outline: [
            `Takip edilmesi gereken 5 temel metrik`,
            `Haftalık kontrol ritmi`,
            `Raporlama şablonu`,
            `Sonraki adımlar`,
          ],
        },
        // Comparison (3)
        {
          cluster: "comparison",
          title: `${profile.brand} ve Geleneksel Yöntemler Karşılaştırması`,
          description: `${profile.brand} ile ücretli/manuel çözümleri hız, maliyet ve şeffaflık açısından kıyaslar.`,
          targetIntent: "commercial",
          primaryQuestion: `${profile.brand} ile klasik araçlar arasındaki farklar nelerdir?`,
          h2Outline: [
            `Özet karşılaştırma tablosu`,
            `Hangi durumda ${profile.brand} tercih edilmeli?`,
            `Maliyet ve bakım analizi`,
            `Geçiş kontrol listesi`,
          ],
        },
        {
          cluster: "comparison",
          title: `En İyi ${profile.brand} Alternatifleri ve Seçim Rehberi`,
          description: `${audience} için öne çıkan seçenekleri artı/eksi ve kullanım senaryolarıyla inceler.`,
          targetIntent: "commercial",
          primaryQuestion: `${profile.brand} için en güvenilir alternatifler hangileri?`,
          h2Outline: [
            `Değerlendirme kriterleri`,
            `Seçeneklerin özellik tablosu`,
            `Ekip büyüklüğüne göre öneri`,
            `Hangi araç size uygun?`,
          ],
        },
        {
          cluster: "comparison",
          title: `Manuel Süreçten ${profile.brand} Otomasyonuna Geçiş`,
          description: `Mevcut projenizi bozmadan ${profile.brand} yapısına 15 dakikada geçiş planı.`,
          targetIntent: "transactional",
          primaryQuestion: `Mevcut projeye ${profile.brand} nasıl entegre edilir?`,
          h2Outline: [
            `Ön kontrol ve yedekleme`,
            `Adım adım kurulum`,
            `Öncesi ve sonrası ölçüm`,
            `Doğrulama testleri`,
          ],
        },
        // Tutorial (3)
        {
          cluster: "tutorial",
          title: `5 Dakikada ${profile.brand} Kurulumu ve İlk Test`,
          description: `İlk denetim, rapor ve doğrulama çıktısını 5 dakikada alma rehberi.`,
          targetIntent: "transactional",
          primaryQuestion: `${profile.brand} ilk kez nasıl çalıştırılır?`,
          h2Outline: [
            `Gereksinimler`,
            `Hızlı başlangıç komutu`,
            `Çıktıyı okuma ve yorumlama`,
            `Sık karşılaşılan hatalar`,
          ],
        },
        {
          cluster: "tutorial",
          title: `${profile.brand} ile CI/CD Kalite Kapısı Kurma`,
          description: `Her pull request sonrası otomatik doğrulama ve özet raporu bağlama.`,
          targetIntent: "informational",
          primaryQuestion: `${profile.brand} GitHub Actions içinde nasıl çalışır?`,
          h2Outline: [
            `Workflow dosyası örneği`,
            `Eşik puan (min-score) belirleme`,
            `Rapor çıktısını saklama`,
            `Sorun giderme`,
          ],
        },
        {
          cluster: "tutorial",
          title: `AI Kodlama Ajanlarıyla ${profile.brand} Kullanımı`,
          description: `Claude Code, Cursor ve Codex üzerinden ${profile.brand} iş akışlarını otomatikleştirme.`,
          targetIntent: "informational",
          primaryQuestion: `MCP ve skill'lerle ${profile.brand} nasıl otomatikleştirilir?`,
          h2Outline: [
            `MCP kurulum ayarı`,
            `Örnek ajan komutları`,
            `Güvenli çalışma kuralları`,
            `Takım içi paylaşım`,
          ],
        },
        // FAQ & Glossary (3)
        {
          cluster: "faq-glossary",
          title: `${profile.brand} Sık Sorulan Sorular (SSS)`,
          description: `Kurulum, güvenlik, lisans ve performans hakkında doğrudan yanıtlar.`,
          targetIntent: "informational",
          primaryQuestion: `${profile.brand} ücretsiz mi ve üretimde güvenli mi?`,
          h2Outline: [
            `Ücretsiz ve açık kaynak mı?`,
            `Mevcut dosyalarımı ezer mi?`,
            `Hangi teknolojilerle çalışır?`,
            `Destek ve katkı süreci nasıl işler?`,
          ],
        },
        {
          cluster: "faq-glossary",
          title: `${primaryFeature} Sözlüğü: Bilmeniz Gereken 15 Terim`,
          description: `Teknik ekipleri ve pazarlama ekiplerini aynı dilde buluşturan net kavram sözlüğü.`,
          targetIntent: "informational",
          primaryQuestion: `${primaryFeature} alanında en önemli teknik terimler nelerdir?`,
          h2Outline: [
            `Temel mimari kavramlar`,
            `Ölçüm ve indeksleme terimleri`,
            `AI arama ve ajan kavramları`,
            `Hızlı başvuru tablosu`,
          ],
        },
        {
          cluster: "faq-glossary",
          title: `Gerçek Hatalar ve Çözümleri: ${profile.brand} Sorun Giderme`,
          description: `En sık görülen teknik uyarıları kök neden ve tek satırlık çözümlerle özetler.`,
          targetIntent: "informational",
          primaryQuestion: `${profile.brand} denetiminde çıkan uyarılar nasıl düzeltilir?`,
          h2Outline: [
            `Erişim ve yapılandırma hataları`,
            `Eksik meta ve yapısal veri`,
            `Performans ve tarama uyarıları`,
            `Son kontrol listesi`,
          ],
        },
      ]
    : [
        // Pillar (3)
        {
          cluster: "pillar",
          title: `The Complete ${profile.brand} Guide: ${primaryFeature} Architecture`,
          description: `End-to-end reference for ${audience} building reliable ${primaryFeature} workflows with ${profile.brand}.`,
          targetIntent: "informational",
          primaryQuestion: `What is ${profile.brand} and how does it solve ${primaryFeature}?`,
          h2Outline: [
            `What is ${profile.brand}?`,
            `Why does ${primaryFeature} matter right now?`,
            `Architecture and step-by-step workflow`,
            `Frequently asked questions?`,
          ],
        },
        {
          cluster: "pillar",
          title: `${profile.stack} Checklist for ${secondaryFeature}`,
          description: `Practical engineering checklist to ship clean ${secondaryFeature} in ${profile.stack} projects.`,
          targetIntent: "informational",
          primaryQuestion: `How do you implement ${secondaryFeature} in ${profile.stack}?`,
          h2Outline: [
            `Prerequisites and baseline audit`,
            `Recommended file layout`,
            `Automated CI verification`,
            `Common pitfalls to avoid?`,
          ],
        },
        {
          cluster: "pillar",
          title: `${tertiaryFeature} Playbook for ${audience}`,
          description: `Measure, prioritize, and iterate on ${tertiaryFeature} using repeatable metrics.`,
          targetIntent: "informational",
          primaryQuestion: `Which metrics matter most for ${tertiaryFeature}?`,
          h2Outline: [
            `Five core metrics to track`,
            `Weekly operating cadence`,
            `Scorecard and reporting template`,
            `Next sprint priorities`,
          ],
        },
        // Comparison (3)
        {
          cluster: "comparison",
          title: `${profile.brand} vs Traditional Manual Workflows`,
          description: `Side-by-side comparison of ${profile.brand} against paid tools and manual spreadsheets.`,
          targetIntent: "commercial",
          primaryQuestion: `How does ${profile.brand} compare to paid or manual workflows?`,
          h2Outline: [
            `Summary comparison table`,
            `When to pick ${profile.brand}`,
            `Total cost and maintenance breakdown`,
            `Migration checklist`,
          ],
        },
        {
          cluster: "comparison",
          title: `Top ${profile.brand} Alternatives Compared`,
          description: `Objective breakdown of alternatives for ${audience} covering speed, setup, and trade-offs.`,
          targetIntent: "commercial",
          primaryQuestion: `What are the best alternatives to ${profile.brand}?`,
          h2Outline: [
            `Evaluation criteria`,
            `Feature-by-feature table`,
            `Recommendations by team size`,
            `How to choose?`,
          ],
        },
        {
          cluster: "comparison",
          title: `Migrating to ${profile.brand} Without Breaking Production`,
          description: `Zero-downtime 15-minute migration guide for adopting ${profile.brand} inside an existing repo.`,
          targetIntent: "transactional",
          primaryQuestion: `How do you adopt ${profile.brand} in an existing codebase?`,
          h2Outline: [
            `Baseline snapshot before changes`,
            `Safe additive setup`,
            `Before-and-after verification`,
            `CI gate rollout`,
          ],
        },
        // Tutorial (3)
        {
          cluster: "tutorial",
          title: `${profile.brand} Quickstart: First Audit in 5 Minutes`,
          description: `Run your first audit, interpret every category score, and ship quick wins in 5 minutes.`,
          targetIntent: "transactional",
          primaryQuestion: `How do you run ${profile.brand} for the first time?`,
          h2Outline: [
            `Requirements`,
            `One-command quickstart`,
            `Reading the output report`,
            `Fixing the top 3 issues`,
          ],
        },
        {
          cluster: "tutorial",
          title: `Wiring ${profile.brand} Into GitHub Actions CI/CD`,
          description: `Block regressions on every pull request with automated score gates and Job Summaries.`,
          targetIntent: "informational",
          primaryQuestion: `How do you enforce ${profile.brand} checks in GitHub Actions?`,
          h2Outline: [
            `Sample workflow YAML`,
            `Setting score thresholds`,
            `Uploading audit artifacts`,
            `Troubleshooting CI runs`,
          ],
        },
        {
          cluster: "tutorial",
          title: `Using ${profile.brand} With AI Coding Agents (MCP & Skills)`,
          description: `Connect ${profile.brand} directly to Claude Code, Cursor, and Codex via MCP tools and skills.`,
          targetIntent: "informational",
          primaryQuestion: `How do AI coding agents use ${profile.brand} via MCP?`,
          h2Outline: [
            `MCP server configuration`,
            `Example agent prompts`,
            `Safety defaults and review gates`,
            `Team rollout`,
          ],
        },
        // FAQ & Glossary (3)
        {
          cluster: "faq-glossary",
          title: `${profile.brand} FAQ: Pricing, Security & Compatibility`,
          description: `Direct answers about setup, safety guarantees, licensing, and supported stacks.`,
          targetIntent: "informational",
          primaryQuestion: `Is ${profile.brand} free, open source, and safe for production?`,
          h2Outline: [
            `Is it free and open source?`,
            `Does it overwrite existing files?`,
            `Which frameworks are supported?`,
            `How to contribute?`,
          ],
        },
        {
          cluster: "faq-glossary",
          title: `${primaryFeature} Glossary: 15 Essential Terms`,
          description: `Clear definitions aligning engineering and growth teams on ${primaryFeature} fundamentals.`,
          targetIntent: "informational",
          primaryQuestion: `What are the key terms in ${primaryFeature}?`,
          h2Outline: [
            `Core technical terms`,
            `Crawling and indexing concepts`,
            `AI search and agent discovery`,
            `Quick reference table`,
          ],
        },
        {
          cluster: "faq-glossary",
          title: `Troubleshooting Common ${profile.brand} Findings`,
          description: `Root-cause guide resolving the most frequent audit warnings and configuration traps.`,
          targetIntent: "informational",
          primaryQuestion: `How do you fix common warnings reported by ${profile.brand}?`,
          h2Outline: [
            `Access and crawler issues`,
            `Schema and metadata fixes`,
            `Performance and soft-404 traps`,
            `Final verification checklist`,
          ],
        },
      ];

  const articles = rawItems.map((item, idx) => {
    const slug = slugify(item.title);
    return {
      id: idx + 1,
      slug,
      urlPath: `/blog/${slug}`,
      cluster: item.cluster,
      title: item.title,
      description: item.description.slice(0, 165),
      targetIntent: item.targetIntent,
      primaryQuestion: item.primaryQuestion,
      h2Outline: item.h2Outline,
      internalLinks: [...new Set([...coreLinks, `/blog/${slug}`])].slice(0, 4),
      schemaTypes,
    };
  });

  return {
    brand: profile.brand,
    stack: profile.stack,
    siteUrl,
    lang,
    audience,
    profile,
    clusters: ["pillar", "comparison", "tutorial", "faq-glossary"],
    totalArticles: articles.length,
    articles,
  };
}

/**
 * Render a ready-to-publish Markdown/MDX starter draft with YAML frontmatter,
 * direct-answer capsule, question headings, table template, and @graph JSON-LD.
 * @param {object} article
 * @param {object} profile
 * @param {{ siteUrl?: string, lang?: "en" | "tr" }} [opts]
 */
export function renderBlogDraftMdx(article, profile, opts = {}) {
  const tr = opts.lang === "tr";
  const siteUrl = String(opts.siteUrl || "https://example.com").replace(/\/+$/, "");
  const today = new Date().toISOString().slice(0, 10);
  const canonicalUrl = `${siteUrl}${article.urlPath}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: article.title,
        description: article.description,
        url: canonicalUrl,
        datePublished: today,
        dateModified: today,
        author: { "@type": "Organization", name: profile.brand },
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: article.primaryQuestion,
            acceptedAnswer: {
              "@type": "Answer",
              text: `${profile.summary} ${article.description}`,
            },
          },
        ],
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${siteUrl}/blog` },
          { "@type": "ListItem", position: 3, name: article.title, item: canonicalUrl },
        ],
      },
    ],
  };

  const sectionBlocks = article.h2Outline
    .map((h2) =>
      tr
        ? `## ${h2}\n\nKısa ve doğrudan yanıtı ilk 2 cümlede ver. Ardından somut bir komut, örnek veya ölçüm sonucu ekle.\n`
        : `## ${h2}\n\nProvide a concise direct answer in the first 2 sentences. Follow with a concrete command, code sample, or measured example.\n`
    )
    .join("\n");

  const links = article.internalLinks
    .map((href) => `- [${href === "/" ? profile.brand : href}](${href})`)
    .join("\n");

  return `---
title: "${article.title.replace(/"/g, "'")}"
description: "${article.description.replace(/"/g, "'")}"
datePublished: "${today}"
dateModified: "${today}"
cluster: "${article.cluster}"
canonical: "${canonicalUrl}"
---

# ${article.title}

**${article.primaryQuestion}** ${profile.summary} ${article.description}

${sectionBlocks}
## ${tr ? "Hızlı Karşılaştırma Tablosu" : "Quick Comparison Table"}

| ${tr ? "Kriter" : "Criteria"} | ${profile.brand} | ${tr ? "Manuel Yaklaşım" : "Manual Approach"} |
| --- | --- | --- |
| ${tr ? "Kurulum Süresi" : "Setup Time"} | ${tr ? "Dakikalar" : "Minutes"} | ${tr ? "Saatler / Günler" : "Hours / Days"} |
| ${tr ? "Otomasyon" : "Automation"} | ${tr ? "CLI + CI + MCP" : "CLI + CI + MCP"} | ${tr ? "Manuel kontrol" : "Manual checks"} |
| ${tr ? "Şeffaflık" : "Transparency"} | ${tr ? "Açık kaynak / denetlenebilir" : "Auditable / reproducible"} | ${tr ? "Tutarsız" : "Inconsistent"} |

## ${tr ? "İlgili İç Sayfalar" : "Related Internal Pages"}
${links}

<script type="application/ld+json">
${JSON.stringify(jsonLd, null, 2)}
</script>
`;
}

/**
 * Write starter MDX draft files into outDir without overwriting existing files.
 * @param {object} plan
 * @param {string} outDir
 * @param {{ siteUrl?: string, lang?: "en" | "tr", limit?: number, force?: boolean }} [opts]
 */
export function writeBlogScaffolds(plan, outDir, opts = {}) {
  const dir = resolve(outDir);
  mkdirSync(dir, { recursive: true });
  const limit = Math.max(1, Math.min(plan.articles.length, Number(opts.limit || 4)));
  const created = [];
  const skipped = [];

  for (const article of plan.articles.slice(0, limit)) {
    const dest = join(dir, `${article.slug}.mdx`);
    if (existsSync(dest) && !opts.force) {
      skipped.push(dest);
      continue;
    }
    writeFileSync(
      dest,
      renderBlogDraftMdx(article, plan.profile, {
        siteUrl: opts.siteUrl || plan.siteUrl,
        lang: opts.lang || plan.lang,
      }),
      "utf8"
    );
    created.push(dest);
  }
  return { outDir: dir, created, skipped };
}

/**
 * Format a 12-article Blog & Content Architecture plan as Markdown.
 * @param {object} plan
 * @param {"en" | "tr"} [lang]
 */
export function formatBlogPlanMarkdown(plan, lang = "en") {
  const tr = lang === "tr";
  const rows = plan.articles.map(
    (a) =>
      `| ${a.id} | \`${a.cluster}\` | ${a.title} | \`${a.targetIntent}\` | \`${a.urlPath}\` |`
  );
  return [
    tr
      ? `# ${plan.brand} — Koddan Üretilen Blog & İçerik Mimarisi`
      : `# ${plan.brand} — Codebase-First Blog & Content Architecture`,
    "",
    `- **Stack:** \`${plan.stack}\` | **${tr ? "Makale Sayısı" : "Articles"}:** ${plan.totalArticles} | **${tr ? "Hedef Kitle" : "Audience"}:** ${plan.audience}`,
    `- **${tr ? "Tespit Edilen Özellikler" : "Detected Features"}:** ${plan.profile.features.join(", ") || "-"}`,
    `- **${tr ? "Mevcut Rotalar" : "Detected Routes"}:** ${plan.profile.routes.slice(0, 6).join(", ")}`,
    "",
    tr
      ? "| # | Küme | Başlık | Niyet | Hedef URL |"
      : "| # | Cluster | Title | Intent | Target URL |",
    "| ---: | --- | --- | --- | --- |",
    ...rows,
  ].join("\n");
}

const SLOP_PATTERNS = [
  /in today'?s fast-paced digital landscape/i,
  /\bdelve into\b/i,
  /\bgame-changer\b/i,
  /\brevolutionize\b/i,
  /\bunlock the power of\b/i,
  /\btapestry of\b/i,
  /\bhype yok\b/i,
];

function scoreSingleMarkdownFile(filePath, tr) {
  const raw = readFileSync(filePath, "utf8");
  const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const fm = fmMatch ? fmMatch[1] : "";
  const body = fmMatch ? raw.slice(fmMatch[0].length) : raw;

  const titleMatch = fm.match(/^title:\s*["']?([^"'\n]+)["']?/m);
  const descMatch = fm.match(/^description:\s*["']?([^"'\n]+)["']?/m);
  const hasDate = /^date(?:Published|Modified):/m.test(fm);
  const titleLen = titleMatch ? titleMatch[1].trim().length : 0;
  const descLen = descMatch ? descMatch[1].trim().length : 0;

  const issues = [];
  const warnings = [];
  let score = 0;

  // 1. Frontmatter title & description (20 pts)
  if (titleLen >= 10 && titleLen <= 75) score += 10;
  else issues.push(tr ? `title uzunluğu uygun değil (${titleLen} kr, hedef: 10-75).` : `Frontmatter title length out of range (${titleLen} chars, target: 10-75).`);
  if (descLen >= 50 && descLen <= 175) score += 10;
  else issues.push(tr ? `description uzunluğu uygun değil (${descLen} kr, hedef: 50-175).` : `Frontmatter description length out of range (${descLen} chars, target: 50-175).`);

  // 2. Depth & opening direct-answer (20 pts)
  const cleanWords = body
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*_`\[\]()|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const wordCount = cleanWords ? cleanWords.split(" ").length : 0;
  if (wordCount >= 300) score += 15;
  else if (wordCount >= 120) {
    score += 10;
    warnings.push(tr ? `Kelime sayısı ${wordCount} (önerilen: >= 300).` : `Word count is ${wordCount} (recommended: >= 300).`);
  } else {
    issues.push(tr ? `İçerik çok kısa (${wordCount} kelime, hedef: >= 300).` : `Article is too thin (${wordCount} words, target: >= 300).`);
  }
  const hasOpening = body.trim().length > 80;
  if (hasOpening) score += 5;

  // 3. Question headings & structured formatting (20 pts)
  const qHeadings = [...body.matchAll(/^#{2,3}\s+[^\n]*\?/gm)].length;
  const hasListOrTable = /(^[-*]\s+\S|^\|.+\|$)/m.test(body);
  if (qHeadings >= 1) score += 10;
  else issues.push(tr ? "AI alıntısı için en az 1 soru başlığı (## ... ?) ekle." : "Add at least one question heading (## ... ?) for AI citation.");
  if (hasListOrTable) score += 10;
  else issues.push(tr ? "Okunabilirlik için madde listesi veya Markdown tablosu ekle." : "Add a bullet list or Markdown table for structured extraction.");

  // 4. Internal links & image alt coverage (20 pts)
  const internalLinks = (body.match(/\]\(\/[^)]*\)/g) || []).length;
  if (internalLinks >= 2) score += 10;
  else warnings.push(tr ? `Yalnız ${internalLinks} iç link var (hedef: >= 2).` : `Only ${internalLinks} internal link(s) found (target: >= 2).`);

  const imgs = [...body.matchAll(/!\[([^\]]*)\]\([^)]+\)/g)];
  const imgsOk = imgs.length === 0 || imgs.filter((m) => m[1].trim().length > 0).length / imgs.length >= 0.8;
  if (imgsOk) score += 10;
  else issues.push(tr ? "Görsellerin en az %80'inde açıklayıcı alt metni olmalı." : "At least 80% of images should have descriptive alt text.");

  // 5. Anti-AI-slop hygiene & freshness date (20 pts)
  const slopHits = SLOP_PATTERNS.filter((re) => re.test(body));
  const emDashCount = (body.match(/—/g) || []).length;
  if (slopHits.length === 0 && emDashCount <= 2) {
    score += 10;
  } else {
    issues.push(
      tr
        ? `AI kalıp/slop ifadesi tespit edildi (${slopHits.length} kalıp, ${emDashCount} uzun tire).`
        : `AI-slop phrasing detected (${slopHits.length} cliché match(es), ${emDashCount} em-dash(es)).`
    );
  }
  if (hasDate) score += 10;
  else warnings.push(tr ? "Frontmatter içine datePublished / dateModified ekle." : "Add datePublished / dateModified in YAML frontmatter.");

  return { file: filePath, wordCount, score, issues, warnings };
}

/**
 * Lint one Markdown/MDX file or a directory of blog drafts for SEO & AI citation quality.
 * @param {string} targetPath
 * @param {"en" | "tr"} [lang]
 */
export function lintBlogContent(targetPath, lang = "en") {
  const tr = lang === "tr";
  const resolved = resolve(targetPath);
  const filesToCheck = [];

  if (!existsSync(resolved)) {
    return { filesChecked: 0, averageScore: 0, files: [] };
  }

  const st = statSync(resolved);
  if (st.isFile()) {
    filesToCheck.push(resolved);
  } else {
    const walk = (dir, depth = 0) => {
      if (depth > 4) return;
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.name.startsWith(".") || IGNORE_DIRS.has(entry.name)) continue;
        const full = join(dir, entry.name);
        if (entry.isDirectory()) walk(full, depth + 1);
        else if (/\.(md|mdx)$/i.test(entry.name)) filesToCheck.push(full);
      }
    };
    walk(resolved);
  }

  const results = filesToCheck.map((f) => scoreSingleMarkdownFile(f, tr));
  const averageScore =
    results.length > 0
      ? Math.round(results.reduce((s, r) => s + r.score, 0) / results.length)
      : 0;

  return {
    filesChecked: results.length,
    averageScore,
    files: results,
  };
}

const BLOG_STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "your", "how", "what", "why",
  "into", "over", "best", "guide", "using", "use", "complete", "ultimate",
  "ve", "ile", "icin", "gibi", "nasil", "nedir", "olan", "bir", "rehber", "rehberi",
]);

function extractArticleMeta(filePath) {
  const raw = readFileSync(filePath, "utf8");
  const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const fm = fmMatch ? fmMatch[1] : "";
  const body = fmMatch ? raw.slice(fmMatch[0].length) : raw;
  const getFm = (key) => {
    const m = fm.match(new RegExp(`^${key}:\\s*["']?([^"'\\r\\n]+)["']?`, "mi"));
    return m ? m[1].trim() : "";
  };
  const h1Match = body.match(/^#\s+([^\n]+)/m);
  const title = getFm("title") || (h1Match ? h1Match[1].trim() : basename(filePath).replace(/\.(md|mdx)$/i, ""));
  const slug = getFm("slug") || slugify(basename(filePath).replace(/\.(md|mdx)$/i, ""));
  const datePublished = getFm("datePublished") || getFm("date");
  const dateModified = getFm("dateModified") || getFm("updated");

  const tokens = new Set(
    slugify(`${title} ${slug}`)
      .split("-")
      .filter((t) => t.length >= 3 && !BLOG_STOPWORDS.has(t))
  );

  return { file: filePath, raw, body, title, slug, route: `/blog/${slug}`, datePublished, dateModified, tokens };
}

function collectMarkdownFiles(targetPath) {
  const resolved = resolve(targetPath);
  if (!existsSync(resolved)) return [];
  const st = statSync(resolved);
  if (st.isFile()) return [resolved];
  const out = [];
  const walk = (dir, depth = 0) => {
    if (depth > 4) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || IGNORE_DIRS.has(entry.name)) continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full, depth + 1);
      else if (/\.(md|mdx)$/i.test(entry.name)) out.push(full);
    }
  };
  walk(resolved);
  return out;
}

/**
 * Detect keyword/intent cannibalization (Jaccard similarity >= 0.45) and stale articles.
 * @param {string} targetPath
 * @param {{ staleDays?: number, now?: Date, lang?: "en" | "tr" }} [opts]
 */
export function detectBlogCannibalization(targetPath, { staleDays = 180, now = new Date(), lang = "en" } = {}) {
  const articles = collectMarkdownFiles(targetPath).map(extractArticleMeta);
  const conflicts = [];
  const staleArticles = [];

  for (let i = 0; i < articles.length; i += 1) {
    for (let j = i + 1; j < articles.length; j += 1) {
      const a = articles[i];
      const b = articles[j];
      const shared = [...a.tokens].filter((t) => b.tokens.has(t));
      const unionSize = new Set([...a.tokens, ...b.tokens]).size;
      const similarity = unionSize > 0 ? shared.length / unionSize : 0;
      if (similarity >= 0.45 && shared.length >= 2) {
        conflicts.push({
          fileA: a.file,
          fileB: b.file,
          titleA: a.title,
          titleB: b.title,
          similarity: Math.round(similarity * 100) / 100,
          sharedTerms: shared,
        });
      }
    }
  }

  for (const art of articles) {
    const lastDate = art.dateModified || art.datePublished;
    if (!lastDate) continue;
    const parsed = Date.parse(lastDate);
    if (!Number.isFinite(parsed)) continue;
    const ageDays = Math.floor((now.getTime() - parsed) / 86400000);
    if (ageDays > staleDays) {
      staleArticles.push({ file: art.file, title: art.title, lastDate, ageDays });
    }
  }

  return {
    lang,
    filesScanned: articles.length,
    conflictCount: conflicts.length,
    staleCount: staleArticles.length,
    conflicts,
    staleArticles,
  };
}

/**
 * Find orphan/unlinked blog articles and suggest (or apply) contextual Related Guides links.
 * @param {string} targetPath
 * @param {{ apply?: boolean, maxSuggestionsPerFile?: number, lang?: "en" | "tr" }} [opts]
 */
export function suggestInternalLinks(
  targetPath,
  { apply = false, maxSuggestionsPerFile = 3, lang = "en" } = {}
) {
  const tr = lang === "tr";
  const articles = collectMarkdownFiles(targetPath).map(extractArticleMeta);
  const inbound = new Map(articles.map((a) => [a.route, 0]));

  for (const src of articles) {
    for (const target of articles) {
      if (src.file === target.file) continue;
      if (src.body.includes(`](${target.route})`) || src.body.includes(`href="${target.route}"`)) {
        inbound.set(target.route, (inbound.get(target.route) || 0) + 1);
      }
    }
  }

  const orphanFiles = articles.filter((a) => (inbound.get(a.route) || 0) === 0).map((a) => a.file);
  const suggestions = [];
  const appliedFiles = [];

  for (const src of articles) {
    const candidates = articles
      .filter((t) => t.file !== src.file)
      .filter((t) => !src.raw.includes(`](${t.route})`))
      .map((t) => {
        const shared = [...src.tokens].filter((tok) => t.tokens.has(tok));
        const isOrphan = (inbound.get(t.route) || 0) === 0;
        const score = shared.length * 2 + (isOrphan ? 1 : 0);
        return { target: t, shared, isOrphan, score };
      })
      .filter((c) => c.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, maxSuggestionsPerFile);

    if (candidates.length === 0) continue;

    for (const c of candidates) {
      suggestions.push({
        sourceFile: src.file,
        targetFile: c.target.file,
        targetRoute: c.target.route,
        targetTitle: c.target.title,
        anchorText: c.target.title,
        reason:
          c.shared.length > 0
            ? `${c.shared.length} shared term(s): ${c.shared.slice(0, 3).join(", ")}`
            : "Links orphan article",
      });
    }

    if (apply) {
      const heading = tr ? "## İlgili Rehberler" : "## Related Guides";
      const lines = candidates.map((c) => `- [${c.target.title}](${c.target.route})`);
      const block = `\n\n${heading}\n${lines.join("\n")}\n`;
      writeFileSync(src.file, `${src.raw.trimEnd()}${block}`, "utf8");
      appliedFiles.push(src.file);
    }
  }

  return {
    filesScanned: articles.length,
    orphanFiles,
    suggestionCount: suggestions.length,
    appliedFiles,
    suggestions,
  };
}
