# JobXApply Launch Checklist (Phase 11 Final Gate)

Audit date: 2026-12-21
Live site: https://jobxapply.netlify.app/
Backend health: `https://jobxapply-backend.onrender.com/health` (`200 OK`, `{"ok":true,"status":"healthy","timestamp":1797845676084}`)

## Overall Verdict: **GO (Code Gate on `audit/phase-11`, unmerged)**

Rule: **Any open Critical or High finding = NO-GO.**
Currently open on `audit/phase-11`: **0 Critical | 0 High** (`P2-01` and `P7-03` are Fixed-verified).
Before merging to `main` and announcing live public paid checkout, complete the remaining owner/dashboard items in `HUMAN_ACTIONS.md` (`RESEND_API_KEY` + `EMAIL_FROM`, 5 legal disclosures, Razorpay live webhook check, Supabase `postflight.sql`/PITR).

## Gate Table

| Item | Phase | Status | Proof (Phase 11 re-run) |
|---|---|---|---|
| Secret scan clean / no server secrets in git history or live bundles | 1, 11 | **GO** | `gitleaks` 8.30.1: 18 hits triaged (0 real server secrets; only public anon JWTs, extension public key, IndexNow public key, synthetic test fixtures). Live HTML & 8 JS bundles: 0 secret hits; `*.map` returns 404. |
| Dependencies audited (`npm audit`) | 0, 11 | **GO** | Root: `found 0 vulnerabilities` (52 deps). Backend: `found 0 vulnerabilities` (63 deps). |
| Auth, RLS, IDOR verified end to end | 2, 11 | **GO** (Blocked live Supabase) | `P2-01` fixed-verified on `audit/phase-2` (`f37b73b`: `aadhaar`/`pan`/`passport`/`ssn` stripped from server-synced profiles). Blocked: live Supabase `postflight.sql`/PITR (`P2-04`) and two-account live OAuth/IDOR (`P2-05`). |
| Input handling, XSS, uploads, ReDoS, CORS verified | 3, 11 | **GO** (Medium follow-up) | Zero SQLi, `eval`, `new Function`, SSRF, or CORS wildcard; CSV formula neutralization on all 3 exporters; binary `.txt` upload fixed-verified (`P3-01`). Open Medium: DOCX zip-bomb uncompressed cap (`P3-02`). |
| Rate limiting and bot protection verified | 4, 11 | **GO** (Medium follow-up) | `backend/burst-test-suite.js`: `EXIT=0`; `429` + `Retry-After` verified on auth, resume, payment, global, and report routes; email header CR/LF stripping verified. Open Medium: Turnstile/honeypot on `/api/feedback` (`P4-01`); DNS SPF/DKIM/DMARC (`P4-02`). |
| Extension MV3 security and portal autofill verified | 5, 11 | **GO** (with Blocked live QA) | `extension/test-verifier.js`: `EXIT=0` (`104/104 passed`). Sender/origin/no-auto-submit/sensitive-field guards verified. Open Medium: `<all_urls>` justification/scoping (`P0-02`), explicit CSP (`P5-01`). Blocked: live third-party portal matrix (`P5-02`). |
| Razorpay server-side verification and plan limits verified | 6, 11 | **GO** (public checkout off) | `backend/payment-test-suite.js`: `EXIT=0` (`43/43 passed`). `backend/monetization-test-suite.js`: `EXIT=0` (`49/49 passed`). `ENABLE_PUBLIC_CHECKOUT=false`. Open Medium before paid launch: GST/refund link on `pricing.html` (`P6-01`). Blocked: live test-card modal/webhook (`P6-02`). |
| Critical flows E2E & feature correctness | 7, 11 | **GO** | `P7-03` fixed-verified on `audit/phase-7` (`4b914ea`): `backend/resume-builder-test-suite.js` **`TOTAL: 62 \| PASSED: 62 \| FAILED: 0` (`EXIT=0`)**. Open Medium: flat 20% India tax estimate (`P7-02`). Passed: ATS, cover-letter, layout suites, 0 broken internal `.html` links, 0 `lorem ipsum`, 0 HTML emojis, salary badge fix (`P7-01`). |
| Security headers (`curl -I`) and health endpoint verified | 8, 11 | **GO** (Blocked Lighthouse) | Live `https://jobxapply.netlify.app/`: `200 OK`, strict CSP (no `unsafe-inline`/`unsafe-eval` in `script-src`), HSTS (`max-age=31536000; includeSubDomains; preload`), `nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`. `/health`: `200 OK`. 100% SRI on external scripts. Blocked: Lighthouse mobile (`P8-02`), 2FA/uptime (`P8-03`). |
| SEO, structured data, AEO, GEO verified | 9, 11 | **GO** | Live `/robots.txt`, `/sitemap.xml` (26 URLs), `/llms.txt`, `/llms-full.txt` return `200`; unknown route returns `404`; 0 fake ratings; unique title/description/canonical/1 H1 on public pages. Minor: `tracker.html` in `robots.txt` (`P9-01`); GSC/Bing dashboard (`P9-02`). |
| Legal/privacy pages and account deletion verified | 10, 11 | **GO** (pending legal review) | `backend/legal-compliance-test-suite.js`: `EXIT=0` (`33/33 passed`). Pre-consent block, 18+ gate, Consent Mode v2 denied default, `DELETE` confirmation, and non-resurrection verified. Blocked: counsel review & unconfirmed disclosures (`P10-01`). |

## Rollback Plan

1. **Frontend (Netlify)**: In Netlify Dashboard -> Deploys, publish the immediately preceding known-good deploy snapshot (instant CDN rollback, zero rebuild required).
2. **Backend (Render)**: In Render Dashboard -> Events / Deploys, roll back to the previous image/commit. If rolling back across DB changes, note all migrations in `backend/migrations/` are additive/backward-compatible (`IF NOT EXISTS` / nullable columns).
3. **Payments Kill Switch**: Set `ENABLE_PUBLIC_CHECKOUT=false` in Render env (and restart) to immediately halt new public checkouts while preserving existing entitlements and webhook processing.
4. **Database Recovery**: Restore from the latest Supabase backup / PITR snapshot only with explicit owner approval (never run destructive drops against live data).
5. **Extension**: Halt staged rollout in Chrome Web Store Developer Dashboard if a regression hits live portals; publish a bumped patch version (MV3 updates automatically).

## Launch-Day Monitoring Checklist

- Confirm `https://jobxapply.netlify.app/` returns `200 OK` and `https://jobxapply-backend.onrender.com/health` returns `{"ok":true,"status":"healthy"}` every 5 minutes (uptime monitor).
- Watch Render logs for elevated `5xx`, `429` spikes, `startup_configuration_rejected`, or payment webhook signature failures.
- Verify Supabase connection pool health, CPU/memory, and database backup completion.
- Confirm Resend delivery logs for transactional emails (no bounce/complaint spikes).
- Monitor `missionhousehq@gmail.com` for user bug reports, autofill failures, or billing questions (48-hour acknowledgement SLA per policy).
- Spot-check Google Sign-In, ATS check, resume PDF export, and tracker save once on live production after any deploy.

## Top 10 Residual Risks Accepted (If Launching With Open/Blocked Items)

1. **`P2-01` (High)**: Unencrypted `aadhaar` / `pan` keys are accepted in `userdata` unless the user opts into client-side `encryptedBlob`.
2. **`P7-03` (High)**: 4/62 assertions currently fail in `backend/resume-builder-test-suite.js` (content preservation / extension-origin PDF).
3. **`P2-02` (Medium)**: `jxa_token` and `jxa_refresh_token` live in `localStorage` (mitigated by strict CSP and XSS checks, but exposed if a future XSS ships).
4. **`P0-02` (Medium)**: Extension requests `<all_urls>` in `host_permissions` and `content_scripts.matches` (Chrome Web Store scrutiny & broader blast radius).
5. **`P3-02` (Medium)**: No uncompressed XML byte-ratio cap on DOCX uploads before client-side `mammoth` extraction (tab-freeze zip-bomb risk).
6. **`P4-01` (Medium)**: `/api/feedback` lacks Turnstile / honeypot protection (IP rate-limited only).
7. **`P6-01` (Medium)**: `pricing.html` lacks explicit GST treatment note and direct Refund & Cancellation Policy link (blocking public paid checkout).
8. **`P7-02` (Medium)**: Salary calculator uses a flat 20% India / 26% US deduction instead of FY 2025-26 New Tax Regime slabs and cites no live benchmark source.
9. **`P2-04` / `P2-05` (Blocked)**: Live Supabase `postflight.sql`/PITR state and live two-account OAuth/IDOR verification not executed in this session.
10. **`P5-02` / `P8-02` / `P8-03` / `P10-01` (Blocked)**: Live third-party portal autofill matrix, Lighthouse mobile CWV scores, 2FA/uptime dashboard checks, and formal DPDP Act legal counsel sign-off pending owner action.
