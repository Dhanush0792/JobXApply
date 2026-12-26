# JobXApply Reverse-Engineer Marketing, Council & Loops Playbook

**Date:** 2026-12-26  
**Budget constraint:** ₹0 (organic, product-led, deterministic, zero paid APIs or ad spend)  
**Product truth source:** `.agents/product-marketing.md`, `backend/plan-catalog.js`, `frontend/`  
**Commercial gate:** Public checkout stays disabled pending owner approval. Manual submission only.

---

## 1. Reverse-Engineered Competitor Landscape (Quick Mode, ₹0)

| Platform | Winning Acquisition Engine | Activation / Conversion Hook | Observable Weakness JobXApply Exploits | Evidence Label |
| --- | --- | --- | --- | --- |
| **Simplify.jobs** | Chrome Web Store SEO + ATS-portal landing pages (`Workday autofill`, etc.) + campus communities | Free Copilot autofill → upsell to Simplify+ (~$19.99/wk, ~$39.99/mo, ~$89.99/qtr) for Autopilot credits & AI tailoring | High recurring USD pricing; US-centric; weak India exam/Naukri/Internshala stack | Observed (public search results & help docs, 2026-12-26) |
| **Jobscan** | Programmatic SEO (`[Role] resume keywords`, `[ATS] checker`) + free scanner lead magnet | Shock-value match score (e.g., low initial %) → limited free scans/mo → recurring Pro upsell | Tight free scan cap; separate from autofill/tracker workflow; recurring USD pricing | Observed (public search results & product pages, 2026-12-26) |
| **Huntr** | Free Kanban tracker + Chrome Job Clipper + "Huntr vs Teal" comparison SEO | Visual board lock-in → free cap at 100 jobs & limited AI tailoring → paid subscription | Caps free tracker at 100 jobs; limited India-specific utilities | Observed (public search results & pricing, 2026-12-26) |
| **Teal** | Unlimited free tracker + Chrome clipper (40+ boards) + template libraries (40+ outreach/follow-up templates) | Keyword highlights & base resumes free → Teal+ paywall for AI writing/tailoring | Clipper-first rather than deep multi-step autofill + exam prep | Observed (public search results & store listing, 2026-12-26) |
| **Naukri / Indeed / LinkedIn** | Massive programmatic SEO (`[Role] + [Location]`, `JobPosting` schema) + free salary calculators + resume tools | Free utility captures intent early → account creation & profile lock-in | Job boards are where candidates *find* roles, not where they eliminate repetitive cross-portal form filling | Observed (public search patterns, 2026-12-26) |

**What will NOT transfer at ₹0:** Years of domain authority, massive live job-listing inventory (`JobPosting` schema scale), and paid brand campaigns. Do **not** compete with Naukri/LinkedIn/Indeed as a job board; sit *on top of* them as the application & utility layer.

---

## 2. Simulated Marketing Council

> Simulated council — each take is built from the advisor's published frameworks and positions, not their actual review.

### Seated: April Dunford, Byron Sharp, Alex Hormozi, Rory Sutherland, Seth Godin (Council Session)

- **April Dunford (Positioning):** Do not invent a category or fight job boards head-on. Position JobXApply against the *real* status quo: retyping your history into Workday/Naukri and paying recurring USD subscriptions for single-purpose tools. Lead with `compare.html` and portal-specific entry points (`portals.html`).
- **Byron Sharp (Availability — Designated Dissenter):** Niche loyalty stories are overblown; growth comes from **mental and physical availability** across all category entry points (ATS check, photo resize, CGPA convert, Workday autofill, tracker). Keep one distinctive visual system and appear at every search moment a job seeker hits.
- **Alex Hormozi (Value Equation):** JobXApply's ₹0 Free plan + ₹199 / 30-day one-time prepaid pass maximizes outcome and slashes risk/effort. The bottleneck is **volume of distribution** (free-tool pages, comparison pages, store listings, campus shares), not rewriting copy endlessly.
- **Rory Sutherland (Psycho-logic):** "No auto-renewal" and "manual submission before you apply" are not limitations—they are **trust signals**. Job seekers hate two things: surprise card charges and bots mangling their resume. Reframing manual review as *safety* beats "blind auto-apply" hype.
- **Seth Godin (Smallest Viable Audience):** Win India students, freshers, and exam aspirants first (SSC CGL, IBPS PO, campus placement drives). Make the free tools so clean and upload-free that seniors send the link to juniors in WhatsApp/Telegram placement groups without being asked.

### Disagreement Map
1. **Focus vs. Reach (Godin vs. Sharp):** Godin wants razor-sharp focus on India freshers/exam aspirants; Sharp wants entry points across *every* job-search moment. **Resolution:** Keep the *free utilities* broad (Sharp's category entry points), while making the *copy, pricing, and examples* unmistakably India-first (Godin's wedge).
2. **Volume vs. Trust (Hormozi vs. Sutherland):** Hormozi pushes maximum output volume; Sutherland warns that aggressive auto-apply or dark-pattern paywalls destroy trust. **Resolution:** High volume of *useful free pages & loops*, zero dark patterns (no auto-renewal, no fake urgency, no blind submission).

### Chair's Synthesis
- **Do now:** Ship `compare.html`, wire cross-tool internal loops (`tools.html` → `compare.html` → `ats-checker.html` / `auth.html`), fix `attribution.js` & `analytics.js` so real tool conversion is measurable, and keep `sitemap.xml` + `llms.txt` updated.
- **Tripwire:** Monitor whether organic visitors use a single tool (e.g., CGPA converter) and bounce without entering `ats-checker.html` or `auth.html`.

---

## 3. Marketing Psychology Applied (Ethical Only)

| Model | Applied in JobXApply |
| --- | --- |
| **Anchoring & Contrast** | `compare.html` contrasts recurring USD subscriptions against **₹0 Free forever** and **₹199 / 30 days prepaid**. |
| **Zero-Price Effect** | Every high-intent tool (`ats-checker`, `gov-resizer`, `tool-bg-remover`, `tool-doc-resizer`, `tool-exam-studio`, `tool-cgpa-converter`) works at ₹0 with zero login gate. |
| **Regret Aversion** | Explicit "Manual review before submit," "No auto-renewal," and "Client-side processing (no server upload)" badges reduce anxiety. |
| **Goal-Gradient Effect** | 4-step workflow strip (`01 Test one job → 02 Save profile → 03 Connect extension → 04 Track follow-ups`) on `compare.html` and `tools.html`. |
| **Reciprocity Principle** | Deliver complete utility value *before* asking for Google OAuth signup. |

---

## 4. Zero-Cost Marketing Loops (9-Part Anatomy)

### Loop 1 — Weekly Free-Tool & Comparison SEO Health Check
- **Check cadence:** Weekly (Mondays)
- **Acts when:** A public page drops in Search Console impressions, loses canonical/sitemap parity, or a new tool/article is added
- **Purpose:** Protect and grow organic + AI-answer rankings for all public entry pages
- **Skills used:** `seo-audit`, `ai-seo`, `schema`
- **Loop body:** Run `node test/seo-verification.js`; verify `sitemap.xml`, `robots.txt`, `llms.txt`, `llms-full.txt` match active `frontend/*.html` public pages; check top queries in Search Console (owner-provided)
- **Self-check:** Ignore 1-week noise under 50 impressions; confirm deployed HTML matches local repo before flagging drift
- **State / idempotency:** Date-stamped log row in `docs/marketing/DAILY_EXECUTION_LOG.csv`
- **Stop / bail-out:** Halt edits if `test/seo-verification.js` fails or canonical mismatch occurs; escalate to owner
- **Output:** Summary note + updated PR/local diff only (no auto-deploy)

### Loop 2 — Bi-Weekly Competitor & Pricing Drift Watch
- **Check cadence:** Bi-weekly
- **Acts when:** Simplify, Jobscan, Huntr, or Teal changes free-tier caps, pricing, or portal support
- **Purpose:** Keep `compare.html` honest, accurate, and high-converting
- **Skills used:** `reverse-engineer-marketing`, `competitors`
- **Loop body:** Re-check public pricing/help pages for the 4 named competitors; log dated diffs; update `compare.html` only with verified public facts
- **Self-check:** Every claim must be `Observed` with source URL & date; never fabricate numbers
- **State / idempotency:** Snapshot date in `compare.html` note line
- **Stop / bail-out:** Skip changes if a competitor page is blocked or paywalled; mark `Unverified`
- **Output:** Updated `compare.html` draft for owner review

### Loop 3 — Weekly Conversion-Tracking & Funnel Integrity Check
- **Check cadence:** Weekly (Fridays)
- **Acts when:** A tool page is edited, a new event is added, or opt-in event counts drop to zero for 48h+
- **Purpose:** Ensure `landing_page_view`, `tool_use`, and `utm_term` attribution actually arrive
- **Skills used:** `conversion-tracking`, `analytics`
- **Loop body:** Confirm `attribution.js` preserves `utmSource/Medium/Campaign/Content/Term`; confirm `analytics.js` dispatches consented events once per action; check GA4 DebugView (owner console)
- **Self-check:** Never fire test conversions into live ad accounts; verify DNT/GPC and opt-in defaults stay intact
- **State / idempotency:** Dedupe window (30s) inside `analytics.js`
- **Stop / bail-out:** Halt if PII or non-consented tracking could fire; rollback immediately
- **Output:** Status line (`Built / Firing confirmed / Arrival pending`)

### Loop 4 — Monthly Placement-Season Content & Cross-Link Loop
- **Check cadence:** Monthly
- **Acts when:** A major Indian exam notice (SSC CGL, IBPS PO, UPSC) or campus placement window opens
- **Purpose:** Capture seasonal high-intent search spikes with zero ad spend
- **Skills used:** `content-strategy`, `programmatic-seo`, `copy-editing`
- **Loop body:** Verify preset dimensions against the official exam notice; link guide ↔ resizer ↔ `tools.html` ↔ `compare.html`; share honest walkthrough in relevant student groups (manual approval)
- **Self-check:** Confirm notice date and exact KB/pixel spec before publishing
- **State / idempotency:** One guide entry per exam cycle in `docs/marketing/30_DAY_CONTENT_CALENDAR.md`
- **Stop / bail-out:** Hold promotion if mobile overflow or broken download is detected
- **Output:** Draft update staged for owner approval

---

## 5. Conversion Tracking Audit Summary (2026-12-26)

| Check | Status | Source |
| --- | --- | --- |
| Explicit opt-in consent + DNT/GPC respect | Pass (code) | Observed in `frontend/assets/js/analytics.js` |
| `utm_term` captured & persisted | **Fixed** (was parsed but dropped) | Observed & patched in `frontend/assets/js/attribution.js` |
| `trackToolUse` maps all 10+ free tools + `compare` | **Fixed** (was limited to 3 tools, no `gtag` push) | Observed & patched in `frontend/assets/js/analytics.js` |
| Arrival in GA4 / Backend production DB | **Unverified / Pending owner check** | Requires owner GA4 DebugView + opted-in browser test |
