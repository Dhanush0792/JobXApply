# Human Actions Required

Items that require owner action (secret rotation, dashboard settings, DNS records, legal review, or local file hygiene). Updated as each audit phase completes.

## Phase 0

1. **Move personal PDF documents out of the repo root**:
   - Files currently in `d:\Projects\CareerBridge` (gitignored, not tracked): `10734c73-f575-4a39-8a48-28be6a50eaa1.pdf`, `NARASIMHA.pdf`, `OBULRDDDY.pdf`, `OBULREDDY.pdf`, `SAVITHRAMMA.pdf`.
   - Action: Move them to a private folder outside the repository so they cannot be accidentally committed or bundled.

2. **Confirm branch/commit approval for audit phases**:
   - `AGENTS.md` requires explicit owner approval for git commits, while the audit prompt asks for one branch per phase (`audit/phase-N`) with small commits.
   - Action: Confirm whether I should create `audit/phase-N` branches and commit small fixes (leaving your 6 pre-existing modified files untouched), or keep changes uncommitted until you review them.

3. **Review gitleaks history findings (triage completed in Phase 1)**:
   - All 18 findings across 313 commits (`P0-01` in `AUDIT.md`) were decoded/classified with redaction:
     - 8x Supabase public `anon` JWT (`role=anon`, `ref=fbyjrfrejgzcpqtdwudu`)
     - 2x `SECURITY_AUDIT_REPORT.md` documenting the same `SUPABASE_ANON_KEY`
     - 6x synthetic test fixture secrets in test suites
     - 1x Chrome extension public RSA key (`extension/manifest.json:5`)
     - 1x IndexNow public verification key (`scripts/submit-indexnow.js:9`)
   - **No server secrets (`service_role`, `JWT_SECRET`, `RAZORPAY_KEY_SECRET`, `RESEND_API_KEY`, LLM keys, or private keys) were found in git history.** No emergency secret rotation is required from this scan.

## Phase 1

4. **Confirm dev/test/prod key separation in Render and Netlify dashboards**:
   - Action: Verify Render production environment has `NODE_ENV=production`, unique >=32-char `JWT_SECRET` and `SUPABASE_JWT_SECRET`, `ALLOWED_EXTENSION_IDS` set, `DB_SSL_REJECT_UNAUTHORIZED=true`, and Razorpay keys matching the intended mode (`rzp_test_` for staging, `rzp_live_` only when you approve public checkout).
   - Local `backend/.env` is confirmed gitignored and currently holds `RAZORPAY_KEY_ID` in `rzp_test_` mode with `ALLOWED_EXTENSION_IDS` empty.

5. **Optional cleanup for `backend/.env.example`**:
   - `.gitignore:3` (`.env.*`) currently ignores `backend/.env.example` (`git ls-files backend/.env.example` returned empty). Approve adding `!.env.example` to `.gitignore` if you want the template tracked for fresh clones.

## Phase 2

6. **Decide on `aadhaar` / `pan` fields in profile storage (`P2-01`, High)**:
   - `backend/sync-server.js:298` currently preserves `aadhaar` and `pan` in `userdata` without mandatory field-level encryption.
   - Decision needed: (a) Remove `aadhaar`/`pan` from unencrypted server-synced profiles (recommended under DPDP Act 2023 data minimization), OR (b) mandate encryption at rest with documented necessity.

7. **Confirm live Supabase production state (`P2-04`, `P2-05`)**:
   - In Supabase Dashboard: verify all migrations in `backend/migrations/` (including `01_enable_rls.sql` and `production-release/postflight.sql`) have been applied to production.
   - Verify Auth URL Configuration -> Redirect URLs allowlist contains only exact production/dev URLs (no wildcards).
   - Document PostgreSQL backup / Point-in-Time Recovery (PITR) status (note: Supabase free tier has limited backup retention; confirm paid/manual backup plan).
   - Confirm whether any Supabase Storage buckets exist (none referenced in backend SDK) and verify they are private if present.

## Phase 4

8. **Configure Email DNS Records (SPF, DKIM, DMARC) (`P4-02`)**:
   - In your DNS provider and Resend Dashboard for the `EMAIL_FROM` sending domain (e.g. `jobxapply.app`):
     - Verify Resend's DKIM TXT/CNAME records.
     - Ensure an SPF TXT record authorizes Resend (`include:amazonses.com` or Resend-specified record).
     - Add a DMARC record (`_dmarc.<domain>`, starting at `v=DMARC1; p=quarantine; rua=mailto:missionhousehq@gmail.com`).

9. **Enable Cloudflare Turnstile in Production (`P4-01`)**:
   - Create a Turnstile widget for `jobxapply.netlify.app` and set `TURNSTILE_SITE_KEY` (frontend/config) and `TURNSTILE_SECRET_KEY` (Render backend env).

## Phase 5

10. **Chrome Web Store Readiness & Live Portal Matrix (`P0-02`, `P5-02`, `P5-03`)**:
    - Test autofill manually on real portals: LinkedIn, Naukri, Indeed, Workday, Greenhouse, Lever, and one company career page; record pass/fail per portal.
    - Prepare Chrome Web Store submission: single-purpose description, per-permission justifications (especially `<all_urls>` or scoped portal list), privacy policy URL (`https://jobxapply.netlify.app/privacy-terms.html`), limited-use disclosure, store screenshots, and confirm version number (`0.2.16` vs `0.2.17`).

## Phase 6

11. **GST Handling Decision (`P6-01`)**:
    - Confirm whether INR 199 for Pro is GST-inclusive, GST-exclusive, or sold by an entity below the GST registration threshold (note: requires CA/legal confirmation).
    - Once decided, we will display the exact GST disclosure and a direct Refund & Cancellation Policy link on `frontend/pricing.html`.

12. **Razorpay Test-Mode E2E & Webhook Delivery (`P6-02`)**:
    - Keep `ENABLE_PUBLIC_CHECKOUT=false` until approved.
    - Add your test email to `TEST_CHECKOUT_EMAILS`, configure Razorpay Test Mode webhook pointing to `https://jobxapply-backend.onrender.com/api/payment/webhook` with `RAZORPAY_WEBHOOK_SECRET`, and run one test-card checkout + receipt email check.

## Phase 8

13. **2FA, Deploy Previews & Monitoring (`P8-03`)**:
    - Enable 2FA on Netlify, GitHub, Render, Supabase, Razorpay, Resend, and your domain registrar.
    - Confirm Netlify deploy previews cannot read production secrets or point at live Razorpay/DB credentials.
    - Set up a free uptime monitor (e.g. UptimeRobot) on `https://jobxapply.netlify.app/` and `https://jobxapply-backend.onrender.com/health`.
    - Decide on optional free-tier error monitoring with PII scrubbing.

14. **Run Lighthouse Mobile Baseline (`P8-02`)**:
    - `lighthouse` CLI is not installed locally; run PageSpeed Insights or Chrome DevTools Lighthouse (Mobile) on `https://jobxapply.netlify.app/` and record Perf/A11y/BP/SEO and LCP/CLS/INP.

## Phase 9

15. **Search Console & Bing Webmaster Submission (`P9-02`)**:
    - Confirm Google Search Console (`googlee5e3dbb388367d33.html`) and Bing Webmaster Tools / IndexNow (`fe9404f5dfb88d761a52cc46c2a68db5.txt`) are verified for `https://jobxapply.netlify.app/`.
    - Submit `https://jobxapply.netlify.app/sitemap.xml` (26 URLs) and run Google Rich Results Test on `/`, `/pricing.html`, and `/ats-checker.html`.

## Phase 10

16. **Legal Review & Grievance Disclosures (`P10-01`)** *(not legal advice)*:
    - Have qualified Indian legal counsel review `frontend/privacy-terms.html` for DPDP Act 2023 and Consumer Protection (E-Commerce) Rules alignment.
    - Complete unconfirmed owner disclosures flagged by `GET /api/legal/config` (legal entity/operator name, business address if required, named Grievance Officer contact).
    - If you later ship an Android wrapper on Google Play, complete the Play Console Data Safety form and verify current target API level requirements.
