# Official Primary Sources & 2018 Myth Debunk (`kanun`)

## The 7 Official Primary Specifications
1. **Google Search Central** — https://developers.google.com/search/docs
   Crawling, indexing, canonicalization, `X-Robots-Tag`, structured data, and spam policies.
2. **Bing Webmaster Guidelines** — https://www.bing.com/webmasters/help/webmasters-guidelines-30fba23a
   Bing index quality and freshness powering Microsoft Edge Copilot and ChatGPT Search.
3. **Schema.org** — https://schema.org
   Standardized JSON-LD vocabularies (`@graph`, `Organization`, `SoftwareApplication`, `Article`, `FAQPage`, `LocalBusiness`).
4. **Cloudflare AI Crawl Control** — https://developers.cloudflare.com/bots
   Bot management, WAF exceptions, and separating AI training crawlers (`GPTBot`, `ClaudeBot`) from live AI search bots (`OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`).
5. **llmstxt.org Specification** — https://llmstxt.org
   Clean Markdown directory format (`/llms.txt` and `/llms-full.txt`) for LLM agents.
6. **IndexNow Protocol** — https://www.indexnow.org/documentation
   Instant URL update notifications to Bing, Yandex, Seznam, and Naver.
7. **A2A Agent Card Specification** — https://a2a-protocol.org
   Machine-readable `/.well-known/agent-card.json` capability descriptor.

## 2018 SEO Myth vs 2026 Official Rule
| Outdated 2018 Myth | Verified Official Rule | Primary Source |
| --- | --- | --- |
| Use `<meta name="keywords">` | Ignored; write clear `<title>` and `<meta name="description">`. | Google Search Central |
| Hit 2.5% keyword density | Write concise direct answers, tables, and verifiable data. | Bing Webmaster Guidelines |
| Block URL in `robots.txt` to deindex | `robots.txt` blocks crawling, not indexing; use `noindex`. | Google Search Central |
| Check only HTML `<meta>` tags | Always inspect HTTP `X-Robots-Tag` headers as well. | Google Search Central |
| Block all AI bots together | Separate training bots from live AI search bots (`--policy search-only`). | Cloudflare AI Crawl Control |
| Fake `AggregateRating` for rich stars | Only mark up facts visibly rendered on the page. | Schema.org |
| Wait weeks for crawlers after deploy | Send instant `IndexNow` pings upon publish. | IndexNow Protocol |
