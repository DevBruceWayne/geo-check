# Live E-E-A-T & WebMCP Readiness Benchmark (2027) — 20 Sites

Reproducible live audit measured on **2027-01-01** with `geo-check v4.6.0 eeat` (zero external dependencies, zero synthetic scores).

- **Raw JSON Dataset:** [`benchmarks/eeat-latest.json`](eeat-latest.json)

## Summary Metrics
| Metric | Value |
| --- | --- |
| Sites Audited | **20** (18 HTTP 200 measured, 2 blocked/unreachable) |
| Average Score (measured) | **59/100** |
| Highest | **80/100 (cloudflare.com)** |
| Lowest (measured) | **4/100 (perplexity.ai)** |
| WebMCP API Detected (`navigator.modelContext` / `form toolname`) | **1/18** |
| `/.well-known/mcp.json` or `agent-card.json` Discovery | **3/18** |
| Live `/llms.txt` Probe (HTTP 200 non-HTML) | **13/18** |
| Author Provenance Signal | **7/18** |

## Ranked Results
| Rank | Site | Score | Provenance | Transparency | Evidence | WebMCP | Readability | WebMCP API | Discovery | Top Gap |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: | --- |
| 1 | [cloudflare.com](https://www.cloudflare.com) | **80** | 12/20 | 10/20 | 20/20 | 25/25 | 13/15 | YES | YES | Missing author provenance (meta author, rel=author, JSON-LD author, or visible byline). |
| 2 | [cursor.com](https://cursor.com) | **79** | 20/20 | 20/20 | 20/20 | 4/25 | 15/15 | NO | NO | No WebMCP API signal found (navigator.modelContext, registerTool, or form toolname/tooldescription). |
| 3 | [fly.io](https://fly.io) | **78** | 20/20 | 10/20 | 20/20 | 13/25 | 15/15 | NO | YES | Missing freshness signal (datePublished, dateModified, or <time datetime>). |
| 4 | [resend.com](https://resend.com) | **72** | 20/20 | 10/20 | 14/20 | 13/25 | 15/15 | NO | YES | Missing freshness signal (datePublished, dateModified, or <time datetime>). |
| 5 | [turkcell.com.tr](https://www.turkcell.com.tr) | **71** | 20/20 | 10/20 | 20/20 | 8/25 | 13/15 | NO | NO | Missing freshness signal (datePublished, dateModified, or <time datetime>). |
| 6 | [posthog.com](https://posthog.com) | **69** | 20/20 | 10/20 | 20/20 | 4/25 | 15/15 | NO | NO | Missing freshness signal (datePublished, dateModified, or <time datetime>). |
| 7 | [supabase.com](https://supabase.com) | **69** | 20/20 | 10/20 | 20/20 | 4/25 | 15/15 | NO | NO | Missing freshness signal (datePublished, dateModified, or <time datetime>). |
| 8 | [ikas.com](https://ikas.com) | **68** | 12/20 | 20/20 | 17/20 | 4/25 | 15/15 | NO | NO | Missing author provenance (meta author, rel=author, JSON-LD author, or visible byline). |
| 9 | [stripe.com](https://stripe.com) | **67** | 20/20 | 10/20 | 20/20 | 4/25 | 13/15 | NO | NO | Missing freshness signal (datePublished, dateModified, or <time datetime>). |
| 10 | [vercel.com](https://vercel.com) | **61** | 12/20 | 10/20 | 20/20 | 4/25 | 15/15 | NO | NO | Missing author provenance (meta author, rel=author, JSON-LD author, or visible byline). |
| 11 | [github.com](https://github.com) | **59** | 0/20 | 20/20 | 20/20 | 4/25 | 15/15 | NO | NO | Missing author provenance (meta author, rel=author, JSON-LD author, or visible byline). |
| 12 | [figma.com](https://www.figma.com) | **57** | 12/20 | 10/20 | 20/20 | 0/25 | 15/15 | NO | NO | Missing author provenance (meta author, rel=author, JSON-LD author, or visible byline). |
| 13 | [anthropic.com](https://www.anthropic.com) | **52** | 12/20 | 5/20 | 20/20 | 0/25 | 15/15 | NO | NO | Missing author provenance (meta author, rel=author, JSON-LD author, or visible byline). |
| 14 | [openai.com](https://openai.com) | **52** | 0/20 | 20/20 | 20/20 | 0/25 | 12/15 | NO | NO | Missing author provenance (meta author, rel=author, JSON-LD author, or visible byline). |
| 15 | [hepsiburada.com](https://www.hepsiburada.com) | **51** | 12/20 | 10/20 | 17/20 | 4/25 | 8/15 | NO | NO | Missing author provenance (meta author, rel=author, JSON-LD author, or visible byline). |
| 16 | [shopify.com](https://www.shopify.com) | **49** | 0/20 | 10/20 | 20/20 | 4/25 | 15/15 | NO | NO | Missing author provenance (meta author, rel=author, JSON-LD author, or visible byline). |
| 17 | [migros.com.tr](https://www.migros.com.tr) | **30** | 0/20 | 5/20 | 11/20 | 4/25 | 10/15 | NO | NO | Missing author provenance (meta author, rel=author, JSON-LD author, or visible byline). |
| 18 | [perplexity.ai](https://www.perplexity.ai) | **4** | 0/20 | 0/20 | 0/20 | 0/25 | 4/15 | NO | NO | Missing author provenance (meta author, rel=author, JSON-LD author, or visible byline). |

## Blocked / Unreachable Sites (Measured Honestly — Not Scored)
- **trendyol.com** (https://www.trendyol.com): `HTTP 403 fetching https://www.trendyol.com`
- **yemeksepeti.com** (https://www.yemeksepeti.com): `HTTP 403 fetching https://www.yemeksepeti.com`

> Footnote: Some consumer/e-commerce sites return HTTP 403/timeout to generic headless HTTP user-agents via WAF/bot-protection rules. Those entries are excluded from the average rather than assigned synthetic scores.
