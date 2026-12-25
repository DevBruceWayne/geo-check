# State of AI Search Visibility (2026) — 18-Site Live Benchmark

Reproducible live audit measured on **2026-12-26** with `geo-check v3.1.0` (zero external dependencies, zero synthetic scores).

- **Live HTML Leaderboard:** [https://devbrucewayne.github.io/geo-check/benchmarks.html](https://devbrucewayne.github.io/geo-check/benchmarks.html)
- **Raw JSON Dataset:** [`benchmarks/latest.json`](benchmarks/latest.json)
- **Site List:** [`benchmarks/sites.txt`](benchmarks/sites.txt)

## Summary Metrics
| Metric | Value |
| --- | --- |
| Sites Audited | **18** (12 global / AI dev platforms + 6 major Turkish brands) |
| Overall Average Score | **77/100** (exact: 77.4) |
| Global 12 Average | **77.3/100** |
| Türkiye 6 Average | **77.8/100** |
| Highest | **96/100** (https://cloudflare.com) |
| Lowest | **30/100** (https://lovable.dev) |
| Valid `/llms.txt` | **12/18** (67%) |
| Valid `/llms-full.txt` | **4/18** (22%) |
| Valid `/.well-known/agent-card.json` | **1/18** (6%) |
| Valid JSON-LD Schema | **11/18** (61%) |
| `Accept: text/markdown` Support | **5/18** (28%) |

## Key Findings
1. **No site hit 100/100 — `agent-card.json` is still greenfield:** **1/18** audited sites publish a valid `/.well-known/agent-card.json`.
2. **Even top AI brands miss `/llms.txt` or JSON-LD:** `openai.com` (70), `anthropic.com` (80), and `figma.com` (75) lack valid `/llms.txt`; `github.com` (76), `shopify.com` (76), `linear.app` (72), and `openai.com` (70) score 0/15 on homepage JSON-LD.
3. **Türkiye Top 6 matches/edges Global 12:** Türkiye average (**77.8**) slightly edges Global 12 (**77.3**), led by `ikas.com` (92) and `enuygun.com` (91).
4. **WAF 403 & SPA soft-404 traps are widespread:** `lovable.dev` (30) and `hepsiburada.com` (66) return HTTP 403 to `OAI-SearchBot`, while `cursor.com` (87) returns HTML (soft-404 HTTP 200) for `/llms-full.txt`.

## Full 18-Site Ranked Table
| Rank | Site | Score | Crawlers | Readability | Schema | Technical | AI-Native | Citability | Top Gap |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | [cloudflare.com](https://cloudflare.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 2 | [ikas.com](https://ikas.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 3 | [supabase.com](https://supabase.com) | **91** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 5/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 4 | [www.enuygun.com](https://www.enuygun.com) | **91** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 5 | [cursor.com](https://cursor.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | /llms-full.txt returned HTML (SPA soft-404 HTTP 200); serve real Markdown content. |
| 6 | [stripe.com](https://stripe.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 7 | [vercel.com](https://vercel.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 8 | [www.obilet.com](https://www.obilet.com) | **85** | 20/20 | 20/20 | 15/15 | 20/20 | 0/15 | 10/10 | Missing /llms.txt for AI agents (generate with geo-check fix). |
| 9 | [anthropic.com](https://anthropic.com) | **80** | 20/20 | 20/20 | 15/15 | 20/20 | 0/15 | 5/10 | Missing /llms.txt for AI agents (generate with geo-check fix). |
| 10 | [github.com](https://github.com) | **76** | 20/20 | 20/20 | 0/15 | 20/20 | 11/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 11 | [shopify.com](https://shopify.com) | **76** | 20/20 | 20/20 | 0/15 | 20/20 | 11/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 12 | [figma.com](https://figma.com) | **75** | 10/20 | 20/20 | 15/15 | 20/20 | 0/15 | 10/10 | Allow search crawlers in robots.txt: OAI-SearchBot, PerplexityBot, Claude-SearchBot |
| 13 | [linear.app](https://linear.app) | **72** | 20/20 | 20/20 | 0/15 | 20/20 | 7/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 14 | [openai.com](https://openai.com) | **70** | 20/20 | 20/20 | 0/15 | 20/20 | 0/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 15 | [www.migros.com.tr](https://www.migros.com.tr) | **67** | 20/20 | 20/20 | 0/15 | 20/20 | 7/15 | 0/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 16 | [www.hepsiburada.com](https://www.hepsiburada.com) | **66** | 10/20 | 20/20 | 15/15 | 16/20 | 0/15 | 5/10 | OAI-SearchBot returned HTTP 403. |
| 17 | [www.iyzico.com](https://www.iyzico.com) | **66** | 20/20 | 20/20 | 0/15 | 16/20 | 0/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 18 | [lovable.dev](https://lovable.dev) | **30** | 10/20 | 0/20 | 0/15 | 8/20 | 7/15 | 5/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |

## Reproduce It Yourself
```bash
npx github:DevBruceWayne/geo-check batch --file benchmarks/sites.txt --html ./benchmarks.html
```

Or audit your own domain against the 7 official primary specs:
```bash
npx skills add DevBruceWayne/geo-check
npx github:DevBruceWayne/geo-check audit https://example.com --html ./geo-report.html
```
