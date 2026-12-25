---
name: gozcu
description: Analytics, Citation Monitoring & Recon — tracks multi-page geo-check scores, GA4 AI Assistant traffic, Bing AI citations, and weekly buyer-intent prompt checks across ChatGPT, Perplexity, and Claude.
---

# Gozcu — Analytics, Citation Monitoring & Recon

Use `gozcu` for continuous visibility intelligence after your technical fixes and verifications are live.

## Workflow

1. **Run Multi-Page Editorial Audit Reports**
   ```bash
   npx geo-check audit https://your-domain.com --crawl 5 --html ./geo-audit-report.html --md
   ```
   Track score regressions across all 6 categories (`crawlers`, `readability`, `schema`, `technical`, `aiNative`, `citability`) and archive the Markdown summary per release.

2. **Track Real AI Referral Traffic**
   - In **GA4**, filter Acquisition reports for the `AI Assistant` channel and referrals from `chatgpt.com`, `perplexity.ai`, and `claude.ai`.
   - In **Bing Webmaster Tools**, monitor AI Performance citations and indexed pages.
   - Add `"How did you hear about us?"` on signup/contact forms with an explicit `ChatGPT / Perplexity / AI Search` option to capture dark-funnel citations.

3. **Weekly 5-Prompt Citation Check**
   Test 5 buyer-intent prompts in ChatGPT Search, Perplexity, and Claude each week:
   - `"Best <category> tool for <audience>?"`
   - `"<YourBrand> vs <Competitor>"`
   - `"<YourBrand> pricing and reviews"`
   Record which third-party articles, directories, or communities are cited instead of you and feed those gaps back to `fatih` and `bilge`.
