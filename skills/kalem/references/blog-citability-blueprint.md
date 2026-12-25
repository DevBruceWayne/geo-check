# Blog Citability & Anti-AI-Slop Blueprint (`kalem`)

## 1. The 4-Cluster Content Matrix
- **Pillar (3 articles):** Definitive reference guides owning your category's broad intent.
- **Comparison (3 articles):** `<Brand> vs Alternatives`, paid-vs-open-source, and safe migration guides (highest buyer intent in ChatGPT Search & Perplexity).
- **Tutorial (3 articles):** Concrete stack-specific quickstarts, CI/CD wiring, and MCP/agent integration walkthroughs.
- **FAQ & Glossary (3 articles):** Direct-answer hubs and troubleshooting references that LLMs quote verbatim.

## 2. Direct-Answer Capsule Rule
Place a **40–60 word factual answer** immediately under the H1 and under every question-based `<h2>`/`<h3>`. Answer *what it is, who it serves, and the concrete outcome* before elaborating.

## 3. Anti-AI-Slop Checklist
- Replace vague filler (*"in today's fast-paced digital landscape"*, *"game-changer"*, *"delve into"*) with concrete commands, benchmarks, or trade-offs.
- Avoid excessive em-dashes and repetitive `1. 2. 3.` filler summaries.
- Never fabricate statistics, user counts, reviews, or pricing.
- Always include `datePublished` and `dateModified` in YAML frontmatter.

## 4. Internal Link Discipline
- Link every tutorial and comparison article back to at least 1 pillar guide and 1 product/docs route (`/`, `/docs`, `/pricing`).
- Avoid orphaned articles (`0` inbound links from anywhere else on the site).
