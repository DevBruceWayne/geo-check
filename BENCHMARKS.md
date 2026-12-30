# State of AI Search Visibility (2026) — Top 100 Live Benchmark

Reproducible live audit measured on **2026-12-28** with `geo-check v4.5.0` (zero external dependencies, zero synthetic scores).

- **Live HTML Leaderboard:** [https://devbrucewayne.github.io/geo-check/benchmarks.html](https://devbrucewayne.github.io/geo-check/benchmarks.html)
- **Raw JSON Dataset:** [`benchmarks/latest.json`](benchmarks/latest.json)
- **Site List:** [`benchmarks/sites.txt`](benchmarks/sites.txt)

## Summary Metrics
| Metric | Value |
| --- | --- |
| Sites Audited | **100** (global AI, dev, cloud, SaaS & major Turkish brands) |
| Overall Average Score | **78/100** |
| Perfect 100/100 Sites | **1/100** (1%) |
| Highest | **100/100 (fly.io)** |
| Lowest | **19/100 (yemeksepeti.com)** |
| AI-Native `/llms.txt` Signal (aiNative >= 7) | **69/100** (69%) |
| Expanded `/llms-full.txt` Signal (aiNative >= 11) | **30/100** (30%) |
| Full AI-Native Suite (15/15 incl. `agent-card.json`) | **1/100** (1%) |
| Valid JSON-LD Schema (15/15) | **60/100** (60%) |
| Crawler / WAF Friction (<= 10/20 or HTTP 403 gap) | **15/100** (15%) |

## Full 100-Site Ranked Table
| Rank | Site | Score | Crawlers | Readability | Schema | Technical | AI-Native | Citability | Top Gap |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | [fly.io](https://fly.io) | **100** | 20/20 | 20/20 | 15/15 | 20/20 | 15/15 | 10/10 | All core checks passed |
| 2 | [auth0.com](https://auth0.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 3 | [bun.sh](https://bun.sh) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 4 | [clerk.com](https://clerk.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 5 | [clickup.com](https://clickup.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 6 | [cloudflare.com](https://cloudflare.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 7 | [monday.com](https://monday.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 8 | [neon.tech](https://neon.tech) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 9 | [nuxt.com](https://nuxt.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 10 | [posthog.com](https://posthog.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 11 | [render.com](https://render.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 12 | [resend.com](https://resend.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 13 | [runwayml.com](https://runwayml.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 14 | [supabase.com](https://supabase.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 15 | [upstash.com](https://upstash.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 16 | [atlassian.com](https://www.atlassian.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 17 | [digitalocean.com](https://www.digitalocean.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 18 | [meilisearch.com](https://www.meilisearch.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 19 | [prisma.io](https://www.prisma.io) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 20 | [zapier.com](https://zapier.com) | **96** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 10/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 21 | [about.gitlab.com](https://about.gitlab.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 22 | [calendly.com](https://calendly.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 23 | [cursor.com](https://cursor.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | /llms-full.txt returned HTML (SPA soft-404 HTTP 200); serve real Markdown content. |
| 24 | [ikas.com](https://ikas.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 25 | [nextjs.org](https://nextjs.org) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 26 | [planetscale.com](https://planetscale.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 27 | [railway.com](https://railway.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 28 | [redis.io](https://redis.io) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 29 | [sentry.io](https://sentry.io) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | /llms-full.txt returned HTML (SPA soft-404 HTTP 200); serve real Markdown content. |
| 30 | [stripe.com](https://stripe.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 31 | [vercel.com](https://vercel.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 32 | [algolia.com](https://www.algolia.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 33 | [framer.com](https://www.framer.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 34 | [heroku.com](https://www.heroku.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 35 | [hubspot.com](https://www.hubspot.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 36 | [intercom.com](https://www.intercom.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 37 | [loom.com](https://www.loom.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 38 | [make.com](https://www.make.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 39 | [mongodb.com](https://www.mongodb.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 40 | [together.ai](https://www.together.ai) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 41 | [turkcell.com.tr](https://www.turkcell.com.tr) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 42 | [twilio.com](https://www.twilio.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 43 | [zendesk.com](https://www.zendesk.com) | **92** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | Missing /llms-full.txt expanded AI context file. |
| 44 | [turso.tech](https://turso.tech) | **91** | 20/20 | 20/20 | 15/15 | 20/20 | 11/15 | 5/10 | Missing /.well-known/agent-card.json discovery descriptor. |
| 45 | [cohere.com](https://cohere.com) | **87** | 20/20 | 20/20 | 10/15 | 20/20 | 7/15 | 10/10 | Add sameAs social/GitHub profile links inside your JSON-LD schema. |
| 46 | [elevenlabs.io](https://elevenlabs.io) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | /llms-full.txt returned HTML (SPA soft-404 HTTP 200); serve real Markdown content. |
| 47 | [mistral.ai](https://mistral.ai) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 48 | [n8n.io](https://n8n.io) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 49 | [elastic.co](https://www.elastic.co) | **87** | 20/20 | 20/20 | 10/15 | 20/20 | 7/15 | 10/10 | Add sameAs social/GitHub profile links inside your JSON-LD schema. |
| 50 | [fastly.com](https://www.fastly.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 51 | [netlify.com](https://www.netlify.com) | **87** | 20/20 | 20/20 | 15/15 | 20/20 | 7/15 | 5/10 | Missing /llms-full.txt expanded AI context file. |
| 52 | [anthropic.com](https://anthropic.com) | **85** | 20/20 | 20/20 | 15/15 | 20/20 | 0/15 | 10/10 | Missing /llms.txt for AI agents (generate with geo-check fix). |
| 53 | [discord.com](https://discord.com) | **85** | 20/20 | 20/20 | 15/15 | 20/20 | 0/15 | 10/10 | Missing /llms.txt for AI agents (generate with geo-check fix). |
| 54 | [webflow.com](https://webflow.com) | **85** | 20/20 | 20/20 | 15/15 | 20/20 | 0/15 | 10/10 | Missing /llms.txt for AI agents (generate with geo-check fix). |
| 55 | [docker.com](https://www.docker.com) | **85** | 20/20 | 20/20 | 15/15 | 20/20 | 0/15 | 10/10 | Missing /llms.txt for AI agents (generate with geo-check fix). |
| 56 | [obilet.com](https://www.obilet.com) | **85** | 20/20 | 20/20 | 15/15 | 20/20 | 0/15 | 10/10 | Missing /llms.txt for AI agents (generate with geo-check fix). |
| 57 | [zoom.us](https://zoom.us) | **85** | 20/20 | 20/20 | 15/15 | 20/20 | 0/15 | 10/10 | Missing /llms.txt for AI agents (generate with geo-check fix). |
| 58 | [asana.com](https://asana.com) | **82** | 10/20 | 20/20 | 15/15 | 20/20 | 7/15 | 10/10 | OAI-SearchBot returned HTTP ERR. |
| 59 | [github.com](https://github.com) | **81** | 20/20 | 20/20 | 0/15 | 20/20 | 11/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 60 | [shopify.com](https://shopify.com) | **81** | 20/20 | 20/20 | 0/15 | 20/20 | 11/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 61 | [vite.dev](https://vite.dev) | **81** | 20/20 | 20/20 | 0/15 | 20/20 | 11/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 62 | [notion.so](https://www.notion.so) | **81** | 20/20 | 20/20 | 15/15 | 16/20 | 0/15 | 10/10 | /sitemap.xml not found or unreachable. |
| 63 | [stability.ai](https://stability.ai) | **80** | 20/20 | 20/20 | 10/15 | 20/20 | 0/15 | 10/10 | Add sameAs social/GitHub profile links inside your JSON-LD schema. |
| 64 | [linear.app](https://linear.app) | **77** | 20/20 | 20/20 | 0/15 | 20/20 | 7/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 65 | [orm.drizzle.team](https://orm.drizzle.team) | **77** | 20/20 | 20/20 | 0/15 | 16/20 | 11/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 66 | [slack.com](https://slack.com) | **77** | 20/20 | 20/20 | 0/15 | 20/20 | 7/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 67 | [storybook.js.org](https://storybook.js.org) | **77** | 20/20 | 20/20 | 0/15 | 16/20 | 11/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 68 | [figma.com](https://figma.com) | **75** | 10/20 | 20/20 | 15/15 | 20/20 | 0/15 | 10/10 | Allow search crawlers in robots.txt: OAI-SearchBot, PerplexityBot, Claude-SearchBot |
| 69 | [replicate.com](https://replicate.com) | **73** | 20/20 | 20/20 | 0/15 | 16/20 | 7/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 70 | [vitest.dev](https://vitest.dev) | **73** | 20/20 | 20/20 | 0/15 | 12/20 | 11/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 71 | [bitbucket.org](https://bitbucket.org) | **72** | 20/20 | 20/20 | 10/15 | 12/20 | 0/15 | 10/10 | Add sameAs social/GitHub profile links inside your JSON-LD schema. |
| 72 | [nodejs.org](https://nodejs.org) | **72** | 20/20 | 20/20 | 0/15 | 20/20 | 7/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 73 | [migros.com.tr](https://www.migros.com.tr) | **72** | 20/20 | 20/20 | 0/15 | 20/20 | 7/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 74 | [akamai.com](https://www.akamai.com) | **71** | 10/20 | 20/20 | 15/15 | 16/20 | 0/15 | 10/10 | PerplexityBot returned HTTP 403. |
| 75 | [huggingface.co](https://huggingface.co) | **70** | 20/20 | 20/20 | 0/15 | 20/20 | 0/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 76 | [openai.com](https://openai.com) | **70** | 20/20 | 20/20 | 0/15 | 20/20 | 0/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 77 | [airtable.com](https://www.airtable.com) | **70** | 20/20 | 20/20 | 0/15 | 20/20 | 0/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 78 | [datadoghq.com](https://www.datadoghq.com) | **69** | 20/20 | 20/20 | 0/15 | 12/20 | 7/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 79 | [groq.com](https://groq.com) | **66** | 20/20 | 20/20 | 0/15 | 16/20 | 0/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 80 | [iyzico.com](https://www.iyzico.com) | **66** | 20/20 | 20/20 | 0/15 | 16/20 | 0/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 81 | [astro.build](https://astro.build) | **65** | 20/20 | 20/20 | 0/15 | 20/20 | 0/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 82 | [miro.com](https://miro.com) | **65** | 20/20 | 20/20 | 0/15 | 20/20 | 0/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 83 | [deepseek.com](https://www.deepseek.com) | **65** | 20/20 | 20/20 | 0/15 | 20/20 | 0/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 84 | [svelte.dev](https://svelte.dev) | **64** | 20/20 | 20/20 | 0/15 | 8/20 | 11/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 85 | [tailwindcss.com](https://tailwindcss.com) | **62** | 20/20 | 20/20 | 0/15 | 12/20 | 0/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 86 | [hepsiburada.com](https://www.hepsiburada.com) | **62** | 10/20 | 20/20 | 15/15 | 12/20 | 0/15 | 5/10 | PerplexityBot returned HTTP 403. |
| 87 | [playwright.dev](https://playwright.dev) | **58** | 20/20 | 20/20 | 0/15 | 8/20 | 0/15 | 10/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 88 | [deno.com](https://deno.com) | **57** | 20/20 | 20/20 | 0/15 | 12/20 | 0/15 | 5/10 | Add Organization or SoftwareApplication JSON-LD schema to the page. |
| 89 | [perplexity.ai](https://www.perplexity.ai) | **45** | 20/20 | 0/20 | 0/15 | 20/20 | 0/15 | 5/10 | Raw HTML only contains 1 words; server-render key copy (Client-Side SPA detected: add SSR/SSG pre-rendering). |
| 90 | [poe.com](https://poe.com) | **43** | 10/20 | 20/20 | 0/15 | 8/20 | 0/15 | 5/10 | Allow search crawlers in robots.txt: OAI-SearchBot, PerplexityBot, Claude-SearchBot |
| 91 | [enuygun.com](https://www.enuygun.com) | **34** | 10/20 | 0/20 | 0/15 | 8/20 | 11/15 | 5/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |
| 92 | [lovable.dev](https://lovable.dev) | **30** | 10/20 | 0/20 | 0/15 | 8/20 | 7/15 | 5/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |
| 93 | [ciceksepeti.com](https://www.ciceksepeti.com) | **30** | 10/20 | 0/20 | 0/15 | 4/20 | 11/15 | 5/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |
| 94 | [character.ai](https://character.ai) | **28** | 10/20 | 0/20 | 0/15 | 8/20 | 0/15 | 10/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |
| 95 | [n11.com](https://www.n11.com) | **24** | 10/20 | 0/20 | 0/15 | 4/20 | 0/15 | 10/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |
| 96 | [x.ai](https://x.ai) | **24** | 10/20 | 0/20 | 0/15 | 4/20 | 0/15 | 10/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |
| 97 | [trendyol.com](https://www.trendyol.com) | **22** | 10/20 | 0/20 | 0/15 | 0/20 | 7/15 | 5/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |
| 98 | [canva.com](https://www.canva.com) | **19** | 10/20 | 0/20 | 0/15 | 4/20 | 0/15 | 5/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |
| 99 | [midjourney.com](https://www.midjourney.com) | **19** | 10/20 | 0/20 | 0/15 | 4/20 | 0/15 | 5/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |
| 100 | [yemeksepeti.com](https://www.yemeksepeti.com) | **19** | 10/20 | 0/20 | 0/15 | 4/20 | 0/15 | 5/10 | OAI-SearchBot returned HTTP 403 (Add an exception in Cloudflare Security -> Bots). |

## Reproduce It Yourself
```bash
npx -y github:DevBruceWayne/geo-check batch --file benchmarks/sites.txt --html ./benchmarks.html
```

Or audit your own domain:
```bash
npx skills add DevBruceWayne/geo-check
npx -y github:DevBruceWayne/geo-check audit https://example.com --html ./geo-report.html
```
