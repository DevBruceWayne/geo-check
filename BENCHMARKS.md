# State of AI Search Visibility (2026) — Top 100 Live Benchmark

Reproducible live audit measured on **2026-12-26** with `geo-check v4.0.3` (zero external dependencies, zero synthetic scores).

- **Live HTML Leaderboard:** [https://devbrucewayne.github.io/geo-check/benchmarks.html](https://devbrucewayne.github.io/geo-check/benchmarks.html)
- **Raw JSON Dataset:** [`benchmarks/latest.json`](benchmarks/latest.json)
- **Site List:** [`benchmarks/sites.txt`](benchmarks/sites.txt)

## Summary Metrics
| Metric | Value |
| --- | --- |
| Sites Audited | **100** (global AI, dev, cloud, SaaS & major Turkish brands) |
| Overall Average Score | **76/100** |
| Perfect 100/100 Sites | **0/100** (0%) |
| Highest | **96/100 (cloudflare.com)** |
| Lowest | **9/100 (poe.com)** |
| AI-Native `/llms.txt` Signal (aiNative >= 7) | **69/100** (69%) |
| Expanded `/llms-full.txt` Signal (aiNative >= 11) | **25/100** (25%) |
| Full AI-Native Suite (15/15 incl. `agent-card.json`) | **1/100** (1%) |
| Valid JSON-LD Schema (15/15) | **61/100** (61%) |
| Crawler / WAF Friction (<= 10/20 or HTTP 403 gap) | **15/100** (15%) |

## Full 100-Site Ranked Table
| Rank | Site | Score | Crawlers | Readability | Schema | Technical | AI-Native | Citability | Top Gap |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | [cloudflare.com](https://cloudflare.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 2 | [resend.com](https://resend.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 3 | [upstash.com](https://upstash.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 4 | [zapier.com](https://zapier.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 5 | [fly.io](https://fly.io) | **95** | 20/20 | 20/20 | 15/15 | 20/20 | 15/15 | 5/10 | Only 3% of images have alt text; target >= 80%. |
| 6 | [about.gitlab.com](https://about.gitlab.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 7 | [asana.com](https://asana.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 8 | [ikas.com](https://ikas.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 9 | [nuxt.com](https://nuxt.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 10 | [planetscale.com](https://planetscale.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 11 | [redis.io](https://redis.io) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 12 | [sentry.io](https://sentry.io) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | /llms-full.txt returned HTML (SPA soft-404 HTTP 200); serve real Markdown content. |
| 13 | [framer.com](https://www.framer.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 14 | [loom.com](https://www.loom.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 15 | [mongodb.com](https://www.mongodb.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 16 | [turkcell.com.tr](https://www.turkcell.com.tr) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 17 | [auth0.com](https://auth0.com) | **91** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 5/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 18 | [bun.sh](https://bun.sh) | **91** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 5/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 19 | [clerk.com](https://clerk.com) | **91** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 5/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 20 | [clickup.com](https://clickup.com) | **91** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 5/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 21 | [monday.com](https://monday.com) | **91** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 22 | [posthog.com](https://posthog.com) | **91** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 5/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 23 | [render.com](https://render.com) | **91** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 5/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 24 | [runwayml.com](https://runwayml.com) | **91** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 5/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 25 | [turso.tech](https://turso.tech) | **91** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 5/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 26 | [atlassian.com](https://www.atlassian.com) | **91** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 5/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 27 | [digitalocean.com](https://www.digitalocean.com) | **91** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 5/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 28 | [enuygun.com](https://www.enuygun.com) | **91** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 29 | [meilisearch.com](https://www.meilisearch.com) | **91** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 5/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 30 | [prisma.io](https://www.prisma.io) | **91** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 5/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 31 | [calendly.com](https://calendly.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 32 | [cursor.com](https://cursor.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | /llms-full.txt returned HTML (SPA soft-404 HTTP 200); serve real Markdown content. |
| 33 | [elevenlabs.io](https://elevenlabs.io) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | /llms-full.txt returned HTML (SPA soft-404 HTTP 200); serve real Markdown content. |
| 34 | [mistral.ai](https://mistral.ai) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 35 | [n8n.io](https://n8n.io) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 36 | [neon.tech](https://neon.tech) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 37 | [nextjs.org](https://nextjs.org) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 38 | [railway.com](https://railway.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 39 | [stripe.com](https://stripe.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 40 | [supabase.com](https://supabase.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 41 | [vercel.com](https://vercel.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 42 | [algolia.com](https://www.algolia.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 43 | [elastic.co](https://www.elastic.co) | **87** | 20/20 | 20/20 | 10/15 | 20/20 | 7/15 | 10/10 | Add sameAs social/GitHub profile links inside your JSON-LD schema. |
| 44 | [fastly.com](https://www.fastly.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 45 | [heroku.com](https://www.heroku.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 46 | [hubspot.com](https://www.hubspot.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 47 | [intercom.com](https://www.intercom.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 48 | [make.com](https://www.make.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 49 | [netlify.com](https://www.netlify.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 50 | [together.ai](https://www.together.ai) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 51 | [twilio.com](https://www.twilio.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 52 | [zendesk.com](https://www.zendesk.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 53 | [obilet.com](https://www.obilet.com) | **85** | 20/20 | 20/20 | 15/15 | 20/20 | 0/15 | 10/10 | Missing /llms.txt for AI agents (generate with geo-check fix). |
| 54 | [zoom.us](https://zoom.us) | **85** | 20/20 | 20/20 | 15/15 | 20/20 | 0/15 | 10/10 | Missing /llms.txt for AI agents (generate with geo-check fix). |
| 55 | [cohere.com](https://cohere.com) | **82** | 20/20 | 20/20 | 10/15 | 20/20 | 7/15 | 5/10 | Add sameAs social/GitHub profile links inside your JSON-LD schema. |
| 56 | [vite.dev](https://vite.dev) | **81** | 20/20 | 20/20 | 0/15 | 20/20 | 11/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 57 | [anthropic.com](https://anthropic.com) | **80** | 20/20 | 20/20 | 15/15 | 20/20 | 0/15 | 5/10 | Missing /llms.txt for AI agents (generate with geo-check fix). |
| 58 | [discord.com](https://discord.com) | **80** | 20/20 | 20/20 | 15/15 | 20/20 | 0/15 | 5/10 | Missing /llms.txt for AI agents (generate with geo-check fix). |
| 59 | [stability.ai](https://stability.ai) | **80** | 20/20 | 20/20 | 10/15 | 20/20 | 0/15 | 10/10 | Add sameAs social/GitHub profile links inside your JSON-LD schema. |
| 60 | [docker.com](https://www.docker.com) | **80** | 20/20 | 20/20 | 15/15 | 20/20 | 0/15 | 5/10 | Missing /llms.txt for AI agents (generate with geo-check fix). |
| 61 | [orm.drizzle.team](https://orm.drizzle.team) | **77** | 20/20 | 20/20 | 0/15 | 16/20 | 11/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 62 | [github.com](https://github.com) | **76** | 20/20 | 20/20 | 0/15 | 20/20 | 11/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 63 | [shopify.com](https://shopify.com) | **76** | 20/20 | 20/20 | 0/15 | 20/20 | 11/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 64 | [notion.so](https://www.notion.so) | **76** | 20/20 | 20/20 | 15/15 | 16/20 | 0/15 | 5/10 | /sitemap.xml not found or unreachable. |
| 65 | [figma.com](https://figma.com) | **75** | 10/20 | 20/20 | 15/15 | 20/20 | 0/15 | 10/10 | Allow search crawlers in robots.txt: OAI-SearchBot, PerplexityBot, Claude-SearchBot |
| 66 | [akamai.com](https://www.akamai.com) | **75** | 10/20 | 20/20 | 15/15 | 20/20 | 0/15 | 10/10 | OAI-SearchBot returned HTTP 403. |
| 67 | [replicate.com](https://replicate.com) | **73** | 20/20 | 20/20 | 0/15 | 16/20 | 7/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 68 | [linear.app](https://linear.app) | **72** | 20/20 | 20/20 | 0/15 | 20/20 | 7/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 69 | [nodejs.org](https://nodejs.org) | **72** | 20/20 | 20/20 | 0/15 | 20/20 | 7/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 70 | [slack.com](https://slack.com) | **72** | 20/20 | 20/20 | 0/15 | 20/20 | 7/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 71 | [huggingface.co](https://huggingface.co) | **70** | 20/20 | 20/20 | 0/15 | 20/20 | 0/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 72 | [openai.com](https://openai.com) | **70** | 20/20 | 20/20 | 0/15 | 20/20 | 0/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 73 | [webflow.com](https://webflow.com) | **70** | 10/20 | 20/20 | 15/15 | 20/20 | 0/15 | 5/10 | OAI-SearchBot returned HTTP ERR (Add an exception in Cloudflare Security -> Bots). |
| 74 | [airtable.com](https://www.airtable.com) | **70** | 20/20 | 20/20 | 0/15 | 20/20 | 0/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 75 | [vitest.dev](https://vitest.dev) | **69** | 20/20 | 20/20 | 0/15 | 12/20 | 7/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 76 | [bitbucket.org](https://bitbucket.org) | **67** | 20/20 | 20/20 | 10/15 | 12/20 | 0/15 | 5/10 | Add sameAs social/GitHub profile links inside your JSON-LD schema. |
| 77 | [migros.com.tr](https://www.migros.com.tr) | **67** | 20/20 | 20/20 | 0/15 | 20/20 | 7/15 | 0/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 78 | [groq.com](https://groq.com) | **66** | 20/20 | 20/20 | 0/15 | 16/20 | 0/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 79 | [hepsiburada.com](https://www.hepsiburada.com) | **66** | 10/20 | 20/20 | 15/15 | 16/20 | 0/15 | 5/10 | OAI-SearchBot returned HTTP 403. |
| 80 | [iyzico.com](https://www.iyzico.com) | **66** | 20/20 | 20/20 | 0/15 | 16/20 | 0/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 81 | [astro.build](https://astro.build) | **65** | 20/20 | 20/20 | 0/15 | 20/20 | 0/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 82 | [miro.com](https://miro.com) | **65** | 20/20 | 20/20 | 0/15 | 20/20 | 0/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 83 | [svelte.dev](https://svelte.dev) | **64** | 20/20 | 20/20 | 0/15 | 8/20 | 11/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 84 | [datadoghq.com](https://www.datadoghq.com) | **64** | 20/20 | 20/20 | 0/15 | 12/20 | 7/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 85 | [deepseek.com](https://www.deepseek.com) | **60** | 20/20 | 20/20 | 0/15 | 20/20 | 0/15 | 0/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 86 | [storybook.js.org](https://storybook.js.org) | **58** | 10/20 | 20/20 | 0/15 | 16/20 | 7/15 | 5/10 | PerplexityBot returned HTTP ERR. |
| 87 | [deno.com](https://deno.com) | **57** | 20/20 | 20/20 | 0/15 | 12/20 | 0/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 88 | [tailwindcss.com](https://tailwindcss.com) | **57** | 20/20 | 20/20 | 0/15 | 12/20 | 0/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 89 | [playwright.dev](https://playwright.dev) | **53** | 20/20 | 20/20 | 0/15 | 8/20 | 0/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 90 | [perplexity.ai](https://www.perplexity.ai) | **40** | 20/20 | 0/20 | 0/15 | 20/20 | 0/15 | 0/10 | Raw HTML only contains 1 words; server-render key copy (Client-Side SPA detected: add SSR/SSG pre-rendering). |
| 91 | [lovable.dev](https://lovable.dev) | **30** | 10/20 | 0/20 | 0/15 | 8/20 | 7/15 | 5/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |
| 92 | [ciceksepeti.com](https://www.ciceksepeti.com) | **30** | 10/20 | 0/20 | 0/15 | 4/20 | 11/15 | 5/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |
| 93 | [character.ai](https://character.ai) | **28** | 10/20 | 0/20 | 0/15 | 8/20 | 0/15 | 10/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |
| 94 | [n11.com](https://www.n11.com) | **24** | 10/20 | 0/20 | 0/15 | 4/20 | 0/15 | 10/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |
| 95 | [x.ai](https://x.ai) | **24** | 10/20 | 0/20 | 0/15 | 4/20 | 0/15 | 10/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |
| 96 | [trendyol.com](https://www.trendyol.com) | **22** | 10/20 | 0/20 | 0/15 | 0/20 | 7/15 | 5/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |
| 97 | [yemeksepeti.com](https://www.yemeksepeti.com) | **22** | 10/20 | 0/20 | 0/15 | 12/20 | 0/15 | 0/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |
| 98 | [canva.com](https://www.canva.com) | **19** | 10/20 | 0/20 | 0/15 | 4/20 | 0/15 | 5/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |
| 99 | [midjourney.com](https://www.midjourney.com) | **19** | 10/20 | 0/20 | 0/15 | 4/20 | 0/15 | 5/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |
| 100 | [poe.com](https://poe.com) | **9** | 0/20 | 0/20 | 0/15 | 4/20 | 0/15 | 5/10 | Allow search crawlers in robots.txt: OAI-SearchBot, PerplexityBot, Claude-SearchBot |

## Reproduce It Yourself
```bash
npx -y @devbrucewayne/geo-check batch --file benchmarks/sites.txt --html ./benchmarks.html
```

Or audit your own domain:
```bash
npx skills add DevBruceWayne/geo-check
npx -y @devbrucewayne/geo-check audit https://example.com --html ./geo-report.html
```
