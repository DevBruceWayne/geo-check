---
name: kale
description: Authority, Backlinks & Internal Link Architect — audits internal link graphs for orphan routes, builds white-hat 25+ directory launch checklists, designs linkable assets, and generates Show HN / Awesome-List PR outreach templates.
---

# Kale — Authority, Backlinks & Internal Link Architect

## When to Use
- Building sustainable, white-hat off-site authority and AI brand citations without spammy link farms.
- Finding orphan routes (`0` inbound internal links) inside a local website or documentation repository.
- Generating Show HN, Awesome-List PR, directory listing, and partner integration drafts tailored to the repo.

## When NOT to Use
- Writing blog articles (`kalem`), editing `robots.txt`/SSR (`alparslan`), or verifying Search Console/Maps (`piri`).

## Workflow

1. **Build a 3-Tier Internal Link Architecture (No Downward Leakage)**
   ```bash
   npx -y github:DevBruceWayne/geo-check links . --money /pricing,/features --html ./tiered-links.html
   ```
   Enforce upward equity flow (`Tier 3 -> Tier 2 -> Tier 1`), eliminate `Tier 1 -> Tier 3` leakage links, overlay GSC CSV exports with `--gsc gsc.csv`, and focus external backlinks on **Tier 2** hub pages. Re-run every **14 days**.

2. **Generate the Backlink & Internal Link Plan**
   ```bash
   npx -y github:DevBruceWayne/geo-check backlinks . --site-url https://example.com --out-dir ./geo-backlinks
   ```
   Review the prioritized 25-channel directory checklist, detected orphan routes, and generated outreach templates (`show-hn.md`, `awesome-list-pr.md`, `directory-listing.md`, `partner-integration.md`).

3. **Fix Internal Orphan Routes First**
   Follow `references/whitehat-authority-playbook.md` to add contextual inbound links from navigation, pillar pages, or footer menus to every orphan route.

4. **Ship Linkable Assets & Attribution Badges**
   ```bash
   npx -y github:DevBruceWayne/geo-check badge https://example.com --out ./geo-badge.svg
   ```
   Publish real reproducible benchmark data or free SVG badges/templates that earn natural citations from developers, newsletters, and LLMs.

4. **Execute White-Hat Submissions Gradually**
   Roll out directory submissions, Awesome-List PRs, and Show HN posts authentically with verified facts only.

## References
- `references/whitehat-authority-playbook.md` — Phased 25-directory launch order, internal linking topology rules, linkable asset ideas, and submission etiquette.

## Done Criteria
- `BACKLINK-PLAYBOOK.md` and 4 outreach/PR templates are generated and customized with real URLs.
- All high-value pages have at least 1 contextual inbound internal link (zero critical orphans).
- At least 1 linkable asset (live benchmark, open-source starter, or SVG badge) is live.
