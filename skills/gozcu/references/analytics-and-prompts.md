# Gozcu — AI Referral Analytics & Citation Tracking

## 1. GA4 `AI Assistant` Channel Regex
In **GA4 -> Admin -> Data display -> Channel groups**, create or verify a custom rule for Session source matching regex:
```regex
chatgpt\.com|perplexity\.ai|claude\.ai|copilot\.microsoft\.com|gemini\.google\.com|you\.com
```
Track **Sessions**, **Engaged sessions**, and **Key events / Signups** separately from Organic Search so you see actual conversion quality from AI referrals.

## 2. First-Party AI Visibility Reports (GSC, Bing & Microsoft Clarity — $0 Stack)
- **Google Search Console -> Performance:** Track impressions and clicks across traditional search plus **AI Overviews & AI Mode** (2026 GSC reporting).
- **Bing Webmaster Tools -> AI Performance:** Monitor citation counts and the exact URLs **Copilot** cites most often.
- **Microsoft Clarity (`https://clarity.microsoft.com`):** Install the lightweight free Clarity tag (`clarity.ms/tag/<id>` or `@microsoft/clarity`) to inspect real session replays, click heatmaps, and **which AI bots visit your pages** (`geo-check project .` automatically detects Clarity & GA4 tags).
- **Zero-Click / Dark-Funnel Attribution:** Because many AI users read an answer and then type your brand directly later, add an optional field to signup/demo forms:
  - Question: **"How did you hear about us?"**
  - Include option: **`ChatGPT / Perplexity / AI Search`**.

### Recommended $0 Setup Order (Before Paying for SEO Suites)
1. **Google Search Console** + **Bing Webmaster Tools** (first-party search & AI citation data)
2. **Microsoft Clarity** (behavior replays + AI bot traffic)
3. **PageSpeed Insights** + **Rich Results Test** (or `geo-check vitals` + `geo-check schema`)
4. **Google Analytics 4** (lead-generating pages + `AI Assistant` channel)
5. **Google Business Profile**, **Google Trends**, **Google Keyword Planner** + **`geo-check`** (`compare`, `links`, `prompts`)

## 3. Weekly 5-Prompt Citation Log
Run the same 5 buyer-intent prompts in **ChatGPT Search**, **Perplexity**, and **Claude** once per week:

| # | Prompt Template | Cited? (Y/N) | Linked URL | Competitor / Source Cited Instead |
| --- | --- | --- | --- | --- |
| 1 | `Best <category> tool for <audience>` | | | |
| 2 | `Free alternative to <paid competitor>` | | | |
| 3 | `<YourBrand> vs <Competitor>` | | | |
| 4 | `<YourBrand> pricing and reviews` | | | |
| 5 | `How to solve <core problem> with <stack>` | | | |

Feed missing third-party citations back to **`fatih`** (content/distribution) and missing structured facts back to **`bilge`** (`llms-full.txt` / FAQ schema).

## 4. Per-Release Regression Checklist
```bash
npx -y github:DevBruceWayne/geo-check audit https://example.com --crawl 5 --html ./geo-audit-report.html --md
```
- Compare all 6 category scores (`crawlers`, `readability`, `schema`, `technical`, `aiNative`, `citability`) against the previous release.
- Investigate any drop `>= 5` points or any new `403` / `404` status immediately.
