# Pricing — JobXApply

**Last Verified:** 2026-12-28
**Canonical URL:** https://jobxapply.netlify.app/pricing.html
**Source of Truth:** `backend/plan-catalog.js` (`PLAN_VERSION = 2026-11-v3`)
**Commercial Status:** Free plan is open. Public Pro checkout is currently disabled pending owner approval.

## Free Plan (`₹0` forever — no credit card required)
- **Job Application Autofill:** Unlimited basic autofill across supported desktop Chromium portals (manual review & submission required)
- **Application Tracker:** Unlimited jobs (table, Kanban, CSV export)
- **ATS Score Calculator / JD Matches:** 10 matches per 30-day period (deterministic keyword & section rules, advisory estimates only)
- **Resume PDFs:** 5 exports per 30-day period (max 2 JD-tailored)
- **Cover Letters:** 5 exports per 30-day period (max 2 JD-tailored)
- **Saved Resume Drafts:** Up to 2 drafts
- **Resume Templates:** 12 templates (`F01`, `E01`, `J01–J10`)
- **Cover Letter Templates:** 1 template (`01`)
- **Browser-Local Utilities (No Login Required):** CGPA-to-percentage converter, exam photo & signature resizer, background remover, document KB compressor & image-to-PDF builder, exam photo name/date stamp, ATS text cleaner
- **Sync:** Cloud profile sync via Google OAuth (optional client-side AES-GCM encryption for sensitive fields)

## Pro Plan (`₹199` for 30 days — one-time prepaid, no auto-renewal)
- **Status:** Public checkout currently disabled pending owner approval
- **Autofill & Tracker:** Everything in Free (unlimited)
- **ATS / JD Matches:** Unlimited
- **Resume PDFs & Cover Letters:** Unlimited
- **Saved Resume Drafts:** Up to 25 drafts
- **Resume Templates:** All 16 templates (`F01–F03`, `E01–E03`, `J01–J10`)
- **Cover Letter Templates:** All 10 templates (`01–10`)
- **Exports & Analytics:** Editable LaTeX (`.tex`) resume export and advanced tracker analytics

## Important Product Boundaries
- **Manual submission only:** JobXApply fills supported fields and highlights fields that need review; the user always reviews and submits manually.
- **No external LLM APIs:** Resume rendering, ATS scoring, and cover-letter generation use deterministic rules and LaTeX-derived templates with zero fabricated claims.
- **Advisory estimates:** ATS scores and Salary Guide ranges are directional estimates, not employer ATS guarantees or live salary feeds.
