# JobXApply — 12-Month Marketing & Growth Plan

**Date:** 2026-12-27  
**Budget Tier:** Pre-seed / Bootstrapped — **₹0 / month** (organic, product-led, deterministic, zero paid ads or paid APIs)  
**Product Truth Source:** `.agents/product-marketing.md`, `backend/plan-catalog.js`, live GA4 (`Dec 19–25, 2026`), live GSC (`Nov 23–Dec 24, 2026`)  
**Owner Approval Gates:** Public checkout stays **disabled**; custom domain, paid spend, commits/deploys, and live payments require explicit owner approval.

---

## 1. Executive Summary

JobXApply is MissionHouse's India-first job application workspace (`Career Profile → ATS Score Calculator → Resume / Cover Letter → Supported-Form Autofill → Manual Review → Tracker`). With **₹0 budget**, our strategy treats marketing as a **compounding portfolio of owned assets** rather than paid campaigns.

**3 Big Bets for the Next 90 Days**
1. **Own "Free" Intent for India Students & Freshers:** Double down on `ats-checker.html` (*"ATS score calculator"* — already **68%** of all GSC impressions), `btech-fresher-kit.html`, `internships-application-guide.html`, and browser-local exam/CGPA tools.
2. **Build Off-Site Entity Authority for `JobXApply`:** Eliminate Google's *"Did you mean jobx?"* suggestion via consistent `Organization` schema (`alternateName`) + free profiles/directories (AlternativeTo, SaaSHub, Product Hunt, Peerlist, GitHub, LinkedIn, Web Stores).
3. **Shift Traffic from Direct to Tracked Distribution:** Use Admin Tracked Campaign Links (`/admin/acquisition.html`) across college placement groups, WhatsApp/Telegram fresher communities, LinkedIn posts, and helpful Reddit/Quora answers.

**90-Day Outcome Target (Directional, ₹0)**
- Move GA4 `Active users` beyond testing noise into consistent organic + community cohorts with **`tool_use`** marked as a Key Event.
- Turn `/ats-checker.html`'s `17` impressions / `0` clicks into real non-brand clicks on `"ats calculator"` / `"ats score calculator"` and expand indexed impressions across all **43** public URLs.

**12-Month Outcome**
- Self-sustaining organic + community + browser-store acquisition funnel ready to monetize the optional **₹199 / 30-day prepaid Pro pass** once owner approves public checkout and custom domain migration.

---

## 2. Strategic Frame

- **Positioning (April Dunford frame):** JobXApply does **not** compete with Naukri, LinkedIn, or Indeed as a job board. It sits *on top of* them as the **single saved profile + free utility + manual-review application layer** replacing repetitive form retyping and recurring USD autofill subscriptions.
- **Core Line (quote & reuse verbatim):** *"Apply without repeating yourself."*
- **Market-Quality Gate (Problem Size × Frequency):**
  - **Size:** High (missed interviews, form fatigue, recurring subscription cost anxiety for students).
  - **Frequency:** Moderate-to-High during active 30–90 day job/internship/exam sprints; episodic between searches.
  - **Implication:** **Sprint-shaped demand** favors evergreen SEO tools + prepaid pass pricing (₹199 / 30 days, no auto-renewal) over high-CAC retargeting or annual lock-in.
- **Dual ICP:**
  - *Track A (Primary Wedge):* India students, freshers, BTech candidates, and SSC/IBPS exam aspirants (price-sensitive, mobile-heavy for utilities, trust-sensitive).
  - *Track B (Secondary):* Early-to-mid tech/knowledge workers applying across Workday, Greenhouse, Lever, Ashby, LinkedIn, and Indeed (desktop Chromium autofill + LaTeX export).
- **Brand Voice Non-Negotiables:** Honest, practical, zero hype. Always state: **manual submission only**, **deterministic engines (no external LLM fabrication)**, **advisory scores only**, **₹0 free forever / no auto-renewal**.

---

## 3. Current State (Scored from Materials & Live Data, 2026-12-27)

- **Team:** Solo founder/owner + AI engineering/marketing workflows (π-shaped strategy stays with owner; no paid retainers or hires at ₹0).
- **Budget:** **₹0 / month** (Netlify free, Render free/existing, Supabase free/existing, GA4/GTM/GSC free).
- **Observed Live Baseline (Small-Sample Early Stage):**
  - **GA4 (`Dec 19–25, 2026`):** `10` active users (`100%` India), `54` views, `140` events, `0` Key events, `15` Direct sessions, `3` Organic Search sessions. Top pages: Homepage (`13`), Free ATS Checker (`9 + 4 = 13`), Salary Guide (`5`), Sign in (`4`), Pricing (`3`), Workday/Greenhouse (`3`).
  - **GSC (`Nov 23–Dec 24, 2026`):** `4` clicks, `25` impressions, `16%` CTR, avg position `31.2`. Top queries: `ats calculator` (`6` impr, `0` clicks), `ats score calculator` (`1` impr, `0` clicks). Top page by impressions: `/ats-checker.html` (`17` impr, `0` clicks). Devices: Mobile `4` clicks / `10` impr; Desktop `0` clicks / `15` impr. Countries: India `4` clicks / `14` impr; US `0` clicks / `6` impr.
- **Done (Acknowledged Assets):** 43 indexed-ready public URLs (`sitemap.xml`), `robots.txt` RFC 9309, `llms.txt` / `llms-full.txt`, 10+ free utilities, `compare.html`, 4 portal guides (Workday, Greenhouse, Naukri, Internshala), 2 free student kits (BTech, Internships), `ats-checker.html` title aligned to `"Free ATS Score Calculator"`, `utm_term` + 12-tool `analytics.js` fixes (`d62c93e`), Admin Tracked Campaign Links (`/admin/acquisition.html`), Mobile layout fixes (`f34121d`).
- **In-Flight / Pending:** `tool_use` Key Event star (waiting ~24h post-deploy), GSC indexing of new URLs, off-site directory listings, Edge/Chrome Web Store listing publication.
- **Stuck / Constraints:** Brand search autocorrects `"jobxapply"` → `"jobx"` (low off-site entity authority on `*.netlify.app` subdomain); `Find Jobs` has no live job feed (do NOT target `"BTech jobs"` listing pages yet); public checkout disabled pending owner approval.

| Rubric Area (Scored from Materials) | Score (0–5) | Key Evidence / Gap |
| --- | :---: | --- |
| Positioning & ICP clarity | 4 | Sharp dual ICP & honest boundaries in `.agents/product-marketing.md` |
| Technical SEO & AI discoverability | 4 | 32/32 `seo-verification.js`, 43 URLs, `llms.txt`, JSON-LD |
| On-page intent coverage | 3.5 | Strong tool/compare/portal/kit pages; missing live `JobPosting` inventory |
| Off-site authority & brand entity | 1 | `"jobxapply"` → `"jobx"` autocorrect; needs directory/store/community links |
| Analytics & conversion tracking | 3 | GA4/GSC live, `utm_term` & `tool_use` fixed; `Key events` still `0` |
| Distribution cadence | 1.5 | Mostly Direct sessions (`15`) vs Organic (`3`) and Social/Referral (`0`) |
| Monetization readiness | 2 | Catalog & Razorpay code built; public checkout owner-gated |

---

## 4. Acquisition (AARRR: Strangers → Aware)

- **Search & AI SEO (Active — Now):**
  - *Asset:* `/ats-checker.html` (*Free ATS Score Calculator*), `/compare.html`, 4 portal guides, 2 free student kits, 5 browser-local micro-tools.
  - *Next:* Add `Organization.alternateName` (`["Job X Apply", "JobX Apply", "JobsXApply"]`) to `frontend/index.html`. Review GSC #11–#30 queries every 14–28 days and expand winning intents.
  - *Skills:* `seo-audit`, `ai-seo`, `schema`, `competitors`, `programmatic-seo`.
- **Off-Site Entity & Directory Listings (Planned — Weeks 1–4):**
  - Consistent `JobXApply` + `https://jobxapply.netlify.app/` listings on **GitHub**, **LinkedIn**, **AlternativeTo** (tag vs Simplify, Jobscan, Huntr, Teal), **SaaSHub**, **Product Hunt**, **Peerlist**, **Indie Hackers**.
  - *Skills:* `directory-submissions`, `link-building`, `launch`.
- **Community & Organic Social (Planned — Ongoing):**
  - College placement groups (WhatsApp/Telegram) → `btech-fresher-kit.html` & `tool-cgpa-converter.html`.
  - LinkedIn founder posts/carousels → `compare.html` (trust + no auto-renewal angle).
  - Helpful Reddit/Quora answers → `ats-checker.html` & `autofill-workday.html`.
  - *Skills:* `social`, `community-marketing`, `copywriting`.
- **Browser Store SEO (Unlocked on Publish):**
  - Optimize Edge / Chrome Web Store titles/descriptions for *"free job application autofill Workday Naukri"*; link bidirectionally with `extension-landing.html`.
  - *Skills:* `aso`, `launch`.
- **Skipped (Why):** Paid ads (₹0 budget), mass `"BTech jobs"` pSEO without live `JobPosting` feed (Google thin-content risk), targeting competitor brand `"jobx"` directly (confuses brand identity).

---

## 5. Activation (AARRR: Aware → First Valued Experience)

- **Frictionless Free Entry (Active):** Zero-login browser utilities (CGPA, Photo/Sig Resizer, BG Remover, Doc PDF Compressor, ATS Checker entry) give immediate value (*Zero-Price Effect + Reciprocity*).
- **Guided Value Loop (Active):** `Free Utility → ATS Score Calculator → Google OAuth Career Profile → Desktop Extension Pairing → Manual Review Autofill`.
- **Key Activation Fixes:**
  - Keep mobile visitors routed to web tools (ATS Checker, CGPA, Resizer); prompt desktop Chromium only for extension autofill.
  - Confirm `sign_up`, `tool_use`, `portal_guide_view`, and `student_kit_view` fire once under opt-in consent.
- *Skills:* `onboarding`, `signup`, `cro`, `conversion-tracking`.

---

## 6. Retention (AARRR: Repeat Users During Sprint)

- **Core Habit Loop:** Unlimited Application Tracker (`Saved → Prepared → Autofilled → Applied`) keeps users returning every day during a 30–90 day placement/job-hunt sprint.
- **Seasonal Re-Engagement:** Monthly placement/exam calendar check (SSC CGL, IBPS PO, UPSC, campus drives) to refresh presets and share timely checklists.
- **Honest Retention Boundary:** No manipulative streak pressure; save real application progress and documents safely.
- *Skills:* `emails` (when transactional/lifecycle approved), `marketing-loops`.

---

## 7. Referral (AARRR: Retained Users → New Users)

- **Student-to-Student Shareability (Zero Cost):** Browser-local, login-free tools (`tool-cgpa-converter.html`, `gov-resizer.html`, `btech-fresher-kit.html`) are naturally forwarded inside college WhatsApp/Telegram groups.
- **Zero-Storage Engagement Prompt (Built):** `engagement-prompt.js` asks for feedback/shares only *after* real value (download, PDF build, copy, 14s tool use, 55% article scroll).
- **Future Unlock (Post-Launch):** Shareable anonymized ATS-checklist summary or optional referral bonus once Pro checkout is active.
- *Skills:* `referrals`, `marketing-psychology`.

---

## 8. Revenue (AARRR: Monetization — Currently Owner-Gated)

- **Authoritative Catalog (`backend/plan-catalog.js`):**
  - **Free (`₹0` forever, no card):** Unlimited basic autofill, unlimited tracker, 10 ATS/JD matches / 30 days, 5 Resume PDFs + 5 Cover Letters / 30 days (max 2 tailored each), 12 resume templates, 1 cover letter template.
  - **Pro (`₹199` / 30 days prepaid, no auto-renewal):** Unlimited ATS/JD matches, PDFs, and cover letters; 25 drafts; 16 resume templates; 10 cover letter templates; editable `.tex` export; advanced tracker analytics.
- **Gate:** Public checkout remains **disabled** pending explicit owner approval. Zero live conversion revenue assumed until unlocked.
- **Budget Math:** ₹0 spend / revenue-based scaling unlocks only after validated Pro demand (e.g., first 20–50 prepaid passes fund a custom domain `jobxapply.com` / `.in`).
- *Skills:* `pricing`, `paywalls`, `offers`.

---

## 9. 90-Day Roadmap (Every Action Has an Owner)

| Phase | Action | AARRR Stage | Owner | Dependency |
| --- | --- | --- | --- | --- |
| **Weeks 1–2 (Unblock)** | Push `Organization.alternateName` to `index.html` on `main` | Acquisition | Agent (owner-approved) | None |
| **Weeks 1–2 (Unblock)** | Request GSC indexing on `/ats-checker.html`, `/compare.html`, `/btech-fresher-kit.html`, `/internships-application-guide.html` | Acquisition | Owner | Netlify deploy live |
| **Weeks 1–2 (Unblock)** | Star `tool_use` as Key Event in GA4 `Recent events` | Activation | Owner | 24h post-opted-in visit |
| **Weeks 3–4 (Foundation)** | Update GitHub repo description/README + LinkedIn page with exact `JobXApply` link | Acquisition | Owner | None |
| **Weeks 3–4 (Foundation)** | Submit free listings: AlternativeTo, SaaSHub, Peerlist, Indie Hackers | Acquisition | Owner | Consistent screenshots |
| **Weeks 3–4 (Foundation)** | Create 4 UTM links in `/admin/acquisition.html` and start weekly sharing in placement groups & LinkedIn | Acquisition | Owner | Admin login |
| **Weeks 5–8 (Velocity)** | Run first GSC #11–#30 query review; optimize 2 highest-impression pages (e.g., `salary-calculator.html`, `how-it-works.html`) | Acquisition | Agent + Owner | 28d GSC data |
| **Weeks 5–8 (Velocity)** | Publish 1 short demo video (YouTube + LinkedIn) titled *"JobXApply — Free ATS Score Calculator & Job Autofill"* | Acquisition | Owner | Screen recording |
| **Weeks 5–8 (Velocity)** | Build `autofill-linkedin.html` & `autofill-lever.html` if portal guides earn GSC impressions | Acquisition | Agent (owner-approved) | GSC signal |
| **Weeks 9–12 (Compound)** | Submit/optimize Edge & Chrome Web Store listings linking back to `extension-landing.html` | Acquisition / Activation | Owner | Official signed build |
| **Weeks 9–12 (Compound)** | 90-day funnel review: evaluate `tool_use → Google signup → Tracker` rate; decide custom domain & checkout timing | Revenue | Owner | Consented aggregate data |

---

## 10. 12-Month Outlook & Capability Unlocks

- **Q1 (₹0 Bootstrapped):** Entity authority (`JobXApply` brand recognition), GSC traction on `"ats score calculator"` & free student kits, first 50–100 tracked community visitors/week.
- **Q2 (₹0 → ~₹1K–₹3K/mo self-funded unlock):** Custom domain (`jobxapply.com` / `.in`) purchased with owner approval; Edge/Chrome Web Store live; optional public checkout enabled after owner sign-off.
- **Q3 (Early revenue):** Turn proven free-tool queries into a tight content/update loop; launch `Find Jobs` programmatic `[Role] + [Fresher/Internship] + [City]` pages **only if** live, auto-expiring `JobPosting` inventory exists.
- **Q4 (Scale decision):** Revisit 10–20% experimental paid test budget **only** after blended CAC, Pro conversion rate, and 30-day repeat-sprint rate are measured from live revenue.

---

## 11. Marketing Operations Stack

| AARRR Stage | Skills Used | Free Tools / Surfaces |
| --- | --- | --- |
| Acquisition | `seo-audit`, `ai-seo`, `schema`, `competitors`, `directory-submissions`, `social`, `aso` | GSC, `sitemap.xml`, `llms.txt`, AlternativeTo, LinkedIn, YouTube, Store listings |
| Activation | `onboarding`, `signup`, `cro`, `conversion-tracking` | `analytics.js`, `attribution.js`, GA4 (`GTM-KTKTNHDM`), `/admin/acquisition.html` |
| Retention | `marketing-loops`, `emails` | Application Tracker, `30_DAY_CONTENT_CALENDAR.md`, `DAILY_EXECUTION_LOG.csv` |
| Referral | `referrals`, `marketing-psychology` | `engagement-prompt.js`, login-free shareable tools |
| Revenue | `pricing`, `paywalls`, `offers` | `backend/plan-catalog.js`, Razorpay (owner-gated) |

---

## 12. Tactical Idea Bank (Selected from `marketing-ideas` — No Padding)

| # | Idea | AARRR | Status | Rationale |
| --- | --- | --- | --- | --- |
| 1 | Easy Keyword Ranking | Acquisition | **Now** | Targets `"ats score calculator"`, free BTech/internship tools |
| 4 | Programmatic SEO | Acquisition | **Q3+ (gated)** | Wait for live `JobPosting` data; avoid thin empty pages |
| 11 | Comparison Pages | Acquisition | **Now** | Shipped `compare.html` (Simplify, Jobscan, Huntr, Teal) |
| 15 | Engineering as Marketing | Acquisition | **Now** | 10+ free utilities (ATS, CGPA, Resizer, PDF, Salary) |
| 18 | Chrome / Edge Extension | Acquisition / Activation | **Q2** | Core PLG wedge once store listings publish |
| 35 | Community / Student Groups | Acquisition | **Now** | WhatsApp/Telegram placement drives, Reddit/Quora |
| 38 | Reddit Marketing | Acquisition | **Now** | Helpful answers linking free tools (no spam) |
| 78 | Product Hunt / Directory Launch | Acquisition | **Now (Weeks 3–4)** | Fixes `"jobxapply"` → `"jobx"` entity gap |
| 87 | Powered-by / Share Loops | Referral | **Q2** | Add subtle share link on exported checklists once validated |
| 23–34 | Paid Ads (Google/Meta/LinkedIn) | Acquisition | **Skip** | ₹0 budget constraint; revisit only post-revenue |
| 72 | Conference Sponsorships | Acquisition | **Skip** | Wrong stage and budget |

---

## 13. Measurement, RACI, Open Decisions & Quality Bar

- **North-Star Metric (Current Stage):** Weekly opted-in **`tool_use`** completions from non-Direct channels (`Organic Search` + `UTM` campaigns).
- **Leading Indicators by Stage (Matching Closed Windows Only):**
  - *Acquisition:* GSC impressions & clicks by query/page; sessions by UTM source.
  - *Activation:* `tool_use` rate per landing page; new Google OAuth signups.
  - *Retention:* Repeat tracker/tool sessions within 7–30 days (pending consented identity model).
  - *Referral:* Direct/community visits from `whatsapp` / `telegram` / `linkedin` / `alternativeto`.
  - *Revenue:* Pro pass orders (blocked while checkout is disabled).
- **RACI (Simplified Solo + Agent):**
  - Owner = **A/R** for deployments approval, GSC/GA4 UI clicks, directory accounts, community posting, pricing/checkout decisions.
  - Agent = **R/C** for SEO/HTML/tracking code, schema, playbooks, copy drafts, verification suites.
- **Open Decisions (Explicit — Never Glossed Over):**
  1. **CAC / LTV / Churn:** **UNKNOWN** (no live paid checkout or acquisition spend yet).
  2. **Public checkout enablement date:** Owner decision.
  3. **Custom domain (`jobxapply.com` / `.in`) timing & budget:** Owner decision (biggest fix for `*.netlify.app` brand trust).
  4. **Official Edge / Chrome Web Store publication timeline:** Owner decision.
  5. **`Find Jobs` live data source:** Required before any `"BTech jobs"` programmatic listing pages.
