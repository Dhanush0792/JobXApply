# JobXApply Production Security Hardening Audit & Remediation Report (December 2026)

**Target Workspace:** `d:\Projects\CareerBridge`  
**Audit & Remediation Scope:** R1 Historical Verification (`F-01`–`F-32`), R2 Master Security Research Plan & Audit (`AUD-01`–`AUD-11`), R3 Single-Pass Remediation (`M1`–`M4` + Gate 2 Challenger/Reviewer Follow-ups), R4 Sequential Verification (`21` checks / `23` invocations, `100% PASS`), and Owner-Approval-Required Production Runbook.  
**Preserved Product & Governance Invariants:**
- Budget: `₹0` (zero paid services, zero external LLM dependencies).
- Public checkout disabled (`ENABLE_PUBLIC_CHECKOUT=false`) pending explicit owner approval.
- Google-only user & admin authentication; manual form submission preserved (autofill never auto-submits).
- Canonical profile mappings (`skillGroups`, `educationEntries`, `aadhaar`, `pan`, `language`, etc.) and existing schemas preserved.
- Zero live infrastructure changes executed (no `git commit`, `git push`, live Supabase SQL execution, Render env mutation, or Edge Store upload).
- Zero secrets, tokens, passwords, `.env` contents, or real user PII included in this report.

---

## 1. Master Security Research Plan & Methodology (R2)

The audit approached the full stack—Node.js HTTP backend (`backend/`), static/Edge-rendered web frontend (`frontend/`, `netlify/`), MV3 browser extension (`extension/`), SQL migrations (`backend/migrations/`), build/packaging scripts (`scripts/`), and existing test suites (`test/`, `tests/`, `backend/*-test-suite.js`)—across eight risk domains:

| # | Research Domain | Target Surfaces Audited | Threats & Failure Modes Evaluated |
|---|---|---|---|
| **1** | **Vibecoded-App Risks, Dead Code & Uncaught Exceptions** | `backend/sync-server.js`, `backend/acquisition.js`, `frontend/shared-shell.js`, `frontend/assets/js/auth-callback.js` | Duplicate function definitions causing behavioral drift (`showPasscodeModal`), dead auth/role helpers (`setRole`, `isUnauthProfileRequest`), temporal dead zone (`TDZ`) `ReferenceError`s (`nextTarget`), undefined helper calls (`normalizeUtmKey`), uncaught `JSON.parse` crashing async handlers into `503`. |
| **2** | **Functional Bugs & Logic Flaws** | `backend/acquisition.js`, `backend/sync-server.js`, `frontend/assets/js/pages/auth.js`, `frontend/assets/js/pages/cover-letter-2.js`, `frontend/assets/js/auth-callback.js` | Malformed return shapes breaking DB persistence (`classifyObservedAttribution`), dropped `?redirect=` query parameters from admin login, and double-escaped LaTeX delimiters (`\textbackslash\{\}`). |
| **3** | **Exposed Secrets, Sensitive Files & Client Storage** | Full git history, workspace files, packaged extension ZIPs (`scripts/secret-scan.js`), `localStorage`, `sessionStorage`, `chrome.storage.local` | Hardcoded API keys/JWTs/DSNs, tracked `.env` or personal documents, and persistent plaintext `jxa_passcode` storage in `localStorage` widening XSS blast radius. |
| **4** | **Unprotected Endpoints, RLS, SQL, Extension Messaging & Edge Functions** | `backend/db.js`, `backend/extension-device-sessions.js`, `backend/migrations/*`, `backend/routes-jobs.js`, `backend/marketing-*.js`, `backend/entitlement-service.js`, `netlify/edge-functions/*`, `extension/background.js` | SQL parameterization & allowlists, RLS & `PUBLIC`/`anon`/`authenticated` revocations in migrations, `jxa_at_` logout/revocation bypasses, content-script invocation of privileged extension worker handlers (`syncTrackerApp`, `saveCustomMap`). |
| **5** | **Phishing Vectors (`postMessage`, `target="_blank"`, Open Redirects)** | `extension/content.js`, `frontend/onboarding.html`, `frontend/assets/js/pages/auth.js`, `frontend/assets/js/auth-callback.js` | Wildcard `window.postMessage(..., "*")` leakage, reverse tabnabbing on `target="_blank"` without `rel="noopener noreferrer"`, and unsanitized `?next=` / `?redirect=` open redirects (`//evil.com`, `javascript:`, `\\evil.com`). |
| **6** | **Injection Flaws (SQLi, LaTeX, ReDoS, CRLF, Prototype Pollution, CSV Formula, Host Header)** | `backend/sync-server.js`, `backend/db.js`, `backend/email-service.js`, `frontend/assets/js/pages/cover-letter-2.js`, `frontend/assets/js/pages/settings-2.js`, `extension/cover-letter-engine.js`, `extension/background.js`, `extension/content.js` | Parameterized SQL checks, single-pass LaTeX escaping, catastrophic backtracking (`urlPattern` ReDoS), email header CR/LF injection, `__proto__`/`constructor`/`prototype` pollution in JSON/map merges, CSV formula injection (`=`, `+`, `-`, `@`), path traversal in extension filenames, and malformed `Host` header validation before health fast-paths. |
| **7** | **Compromised Scripts in Text Inputs, Rich Previews & Uploaded Files / Resume Folders** | `frontend/assets/js/pages/profile-setup-1.js`, `frontend/assets/js/pages/ats-checker.js`, `frontend/assets/js/pages/gov-resizer.js`, `frontend/assets/js/pages/contact-2.js`, `frontend/assets/js/resume-studio.js`, `frontend/assets/js/pages/cover-letter-2.js`, `frontend/admin/admin-feedback.js`, `frontend/assets/js/pages/apply-sandbox.js`, `frontend/assets/js/pages/settings-2.js`, `frontend/payment-receipt.js`, `extension/workspace-page.js` | Extension/MIME spoofing across all upload `docKey`s and image resizers/attachments (magic-byte checks), live-DOM XSS execution via `tmp.innerHTML` (`<img onerror>` / `<svg>` / `<math>`), unsafe non-`DOMPurify` fallbacks, multi-pass keyword highlight markup corruption, unvalidated `data:` screenshot URIs, inline `<script>` CSP violations in receipt printing, and double-decoded entity tag bypasses (`&amp;lt;script&amp;gt;`). |
| **8** | **Admin Credential, Auth, JWT, JWKS, OAuth & Rate-Limit Security** | `backend/sync-server.js`, `backend/auth-handler.js`, `backend/production-config.js`, `frontend/admin/*` | Fail-closed production startup config, `ES256`/`RS256` JWKS + `HS256` JWT validation (`alg: none`/key-confusion/`role: anon` blocks), non-prod `ADMIN_EMAILS` role-escalation guards, `/api/admin/login` rate limiting, and legacy `auth-handler.js` `; Secure` cookie flag + generic error sanitization. |

---

## 2. R1 Historical Security Reports & Baseline Verification Matrix

Prior audit artifacts (`SECURITY_AUDIT_REPORT.md`, `docs/JOBXAPPLY_SECURITY_FINAL_CLOSURE.md`, `docs/security_audit_2026_11/FINDING_CLOSURE_MATRIX.md`, `docs/JOBXAPPLY_FINAL_RESIDUAL_SECURITY_AND_DEPLOYMENT_REPORT.md`, `docs/JOBXAPPLY_EXTENSION_PRODUCTION_REMEDIATION_REPORT.md`, `docs/codex/KNOWN_ISSUES.md`, and `reports/jobxapply-security-results.json`) were treated strictly as historical evidence and independently verified against source code and baseline runtime runs (`BASELINE_TESTS.md`).

### 2.1 `FINDING_CLOSURE_MATRIX.md` (`F-01`–`F-32`) Verified Status

| ID | Historical Finding | Pre-Edit Verified Status | Post-Repair Status | Exact Code / Runtime Evidence |
|---|---|---|---|---|
| **F-01** | Unauthenticated extension `jobxapply:receiveProfileFromExtension` / DOM bridge spoofing | **CLOSED (Test Drift in `sec-verification.js`)** | **CLOSED** | Removed unsafe `receiveProfileFromExtension` listener from `extension/content.js`; replaced with `chrome.runtime.onMessageExternal` + `chrome.scripting.executeScript` (`jobxapply:populateWebProfile`). `test/sec-verification.js` updated in M4 to assert absence of the removed handler (`19/19 PASS`). |
| **F-02** | Extension `postMessage` / external message origin validation | **PARTIALLY REOPENED (`AUD-02`, `AUD-09`)** | **CLOSED** | Remediated in M3: `jobxapply:syncTrackerApp` added to `EXTENSION_PAGE_ONLY_TYPES` (`extension/background.js`); `saveCustomMap`/`deleteCustomMap` enforce sender-domain, prototype-key, field-allowlist, and selector checks; `extension/content.js` replaces `postMessage(..., "*")` with `window.location.origin`. |
| **F-03** | Client-side token/passcode storage & session hygiene | **PARTIALLY REOPENED (`AUD-03`)** | **CLOSED** | Remediated in M2: consolidated `showPasscodeModal` to a single implementation in `frontend/shared-shell.js`, migrated passcode storage exclusively to `sessionStorage` (`getSessionPasscode`/`setSessionPasscode`/`clearSessionPasscode`), purged legacy `localStorage.jxa_passcode`, and updated `profile-setup-1.js` and `settings-2.js`. |
| **F-04** | RLS disabled on Supabase PostgreSQL tables | **CLOSED IN CODE / PENDING LIVE APPLY** | **CLOSED IN CODE / PENDING LIVE APPLY** | `backend/migrations/01_enable_rls.sql` and `backend/migrations/production-release/{preflight,apply,postflight}.sql` define idempotent RLS across all tables and revoke `PUBLIC`/`anon`/`authenticated` privileges. Live Supabase execution documented in Section 4. |
| **F-05** | Static passcode-hash Bearer auth deprecation | **CLOSED (Test Drift in `prepub-e2e-suite.js`)** | **CLOSED** | `backend/sync-server.js` rejects static `passcodeHash` bearer tokens (`401`) in favor of `extension_device_sessions` (`jxa_at_`). `tests/prepub-e2e-suite.js` (`T4-SCENARIO-1`) updated in M4 to assert `401` on raw `passcodeHash` (`203/203 PASS`). |
| **F-06** | Extension device pairing & short-lived access tokens (`jxa_at_`) | **REOPENED (`AUD-01`)** | **CLOSED** | Remediated in M1: `getRequestUser` (`backend/sync-server.js:1267-1284`) checks `isTokenRevokedAsync(token)` before `deviceSessions.authenticate`; `POST /api/auth/logout` (`1923-1944`) revokes via `deviceSessions.revokeAccessToken`, `auth.revokeToken`, and `db.recordRevokedToken`; `db.revokeExtensionDeviceByAccessHash` added. |
| **F-07** | Admin privilege escalation / JWT verification | **PARTIALLY REOPENED (`AUD-08`)** | **CLOSED** | Remediated in M1: `getRequestUser` (`backend/sync-server.js:1357-1395`) enforces `ADMIN_EMAILS` even in non-production `role: "admin"` test fallback and blocks OAuth/prod escalation. Verified via `AUD-08.3` (`403` on forged `role: "admin"` JWT). |
| **F-08** | Admin login brute-force / security audit logging | **PARTIALLY REOPENED (`AUD-08`)** | **CLOSED** | Remediated in M1: `POST /api/admin/login` (`backend/sync-server.js:2020-2049`) enforces per-IP and per-email `isCriticalRateLimited` (`429`) while logging security events and returning `410`. |
| **F-09** | Legacy auth helpers & insecure cookie flags | **PARTIALLY REOPENED (`AUD-08`)** | **CLOSED** | Remediated in M1: `backend/auth-handler.js` adds `; Secure` on legacy `Set-Cookie` headers and replaces raw `err.message` leaks with generic auth errors (`AUD-08.4 PASS`). |
| **F-10** | Public checkout / Razorpay entitlement bypass | **CLOSED** | **CLOSED** | `ENABLE_PUBLIC_CHECKOUT` remains disabled (`false`); `backend/entitlement-service.js` and `backend/payment-service.js` enforce server-side checks (`49/49` monetization, `43/43` payment PASS). |
| **F-11** | Extension `workspace-page.js` / DOM bridge injection | **PARTIALLY REOPENED (`AUD-09`)** | **CLOSED** | Remediated in M3: `jobPostingText()` (`extension/workspace-page.js:21-43`) decodes HTML entities *before* iterative `<script>`/`<style>`/tag stripping so double-encoded payloads (`&amp;lt;script&amp;gt;`) are stripped (`AUD-09.2 PASS`). |
| **F-12** | Malformed `Host` header DoS / SSRF vector | **REOPENED (`SEC-A16` FAIL, `AUD-08`)** | **CLOSED** | Remediated in M1: `handleRequest()` (`backend/sync-server.js:1665-1683`) validates `req.headers.host` (including `?`/`#`/whitespace/slash rejection and `new URL` parsing) *before* `/`, `/livez`, `/health`, `/api/health`, `/readyz` fast-paths (`SEC-A16` & `AUD-08.1 PASS`). |
| **F-13** | SQL injection in PostgreSQL queries | **CLOSED** | **CLOSED** | Verified across `backend/db.js`: queries use parameterized `$1..$N` placeholders and static allowlists for dynamic identifiers. |
| **F-14** | LaTeX command/template injection | **REOPENED (`AUD-06`)** | **CLOSED** | Remediated in M1/M2/M3: single-pass LaTeX escaping + control-char stripping implemented across `backend/sync-server.js:5370-5391`, `frontend/assets/js/pages/cover-letter-2.js:402-420`, and `extension/cover-letter-engine.js:11-25` (`AUD-06 PASS`). |
| **F-15** | ReDoS in custom portal `urlPattern` validation | **PARTIALLY REOPENED (`AUD-07`)** | **CLOSED** | Remediated in M1: `isSafeUrlPattern` (`backend/sync-server.js:573-785`) enforces `<= 300` chars, blocks backreferences, nested quantifiers, alternation inside quantified groups, unbounded quantifier count `> 3`, and adjacent unbounded quantifiers (`AUD-07.1 PASS`). |
| **F-16** | Prototype pollution in JSON / field map merges | **PARTIALLY REOPENED (`AUD-02`, `AUD-07`)** | **CLOSED** | Remediated in M1/M3: `FORBIDDEN_PROTO_KEYS` (`__proto__`, `constructor`, `prototype`) enforced in `role-presets`, `validatePortalFields`, `/api/maps`, and `POST /api/admin/portals/:key/{draft,publish,rollback,revisions}` (`backend/sync-server.js:4158-4253`) using `Object.create(null)`; mirrored in `extension/background.js` (`AUD-02`, `AUD-07.1 PASS`). |
| **F-17** | Uploaded resume / image magic-byte validation | **PARTIALLY REOPENED (`AUD-04`)** | **CLOSED** | Remediated in M2: `profile-setup-1.js` enforces allowlist, size caps, and magic-byte validation across all 10 `docKey`s; `gov-resizer.js` (`isValidImageHeader`) and `contact-2.js` (`hasValidImageMagic`) validate PNG/JPEG/WebP bytes (`AUD-04.1`, `AUD-04.2 PASS`). |
| **F-18** | XSS in admin & user workspace views | **PARTIALLY REOPENED (`AUD-05`)** | **CLOSED** | Remediated in M2: `resume-studio.js:20-59` uses inert `DOMParser` + `forbiddenContainers` (`<svg>`, `<math>`, etc.); `settings-2.js`, `contact-2.js`, `apply-sandbox.js` use `textContent`/DOM nodes; `cover-letter-2.js:26-39` fails closed without `DOMPurify` & escapes missing keywords; `ats-checker.js` highlights single-pass; `admin-feedback.js` validates `data:image/*` base64 URIs (`AUD-05.1`–`AUD-05.4 PASS`). |
| **F-19** | Email CRLF / header injection | **PARTIALLY REOPENED (`AUD-07`)** | **CLOSED** | Remediated in M1: `backend/email-service.js:61-83` sanitizes `subject`/`from`/`Idempotency-Key` and rejects control chars in `to`; `/api/feedback` (`backend/sync-server.js:2201-2235`) strips CR/LF and enforces plain-object `metadata` bounds (`AUD-07.2 PASS`). |
| **F-20** | Uncaught `JSON.parse` DoS on admin/API endpoints | **PARTIALLY REOPENED (`AUD-07`)** | **CLOSED** | Remediated in M1: dedicated `try/catch` JSON parsing returning HTTP `400` on `/api/admin/portals/:key/{draft,publish,rollback}`, `/api/admin/checkout-override`, `/api/admin/payments/reconcile` (`backend/sync-server.js:4309-4320`), `/api/admin/cms`, and `/api/admin/llms-config` (`AUD-07.1 PASS`). |
| **F-21** | Extension ZIP packaging drift | **CLOSED (Must Maintain in M3)** | **CLOSED** | Rebuilt via `node scripts/package-extension.js` (v`0.2.16`) after M3 edits; identical SHA-256 `c90e250068b07ea5f3bfebfdd8254d5786c609856410987673c212af199477a0` across all 3 ZIPs (`python tests/extension-release-artifacts.py` PASS). |
| **F-22** | Secret scanning & git history hygiene | **CLOSED** | **CLOSED** | `node scripts/secret-scan.js` returns `0` unexpected secrets across workspace, full Git commit history, and extension ZIPs. |
| **F-23** | Production startup fail-closed config (`production-config.js`) | **CLOSED (Test Bug in `SEC-A19`)** | **CLOSED** | `backend/production-config.js` intentionally exits `1` when `NODE_ENV=production` lacks `SUPABASE_JWT_SECRET` (`>= 32` chars). `backend/adversarial-security-suite.js:386-403` fixed in M4 with sanitized `prodEnv`, passwordless loopback test DSN (`397`), and synthetic `SUPABASE_JWT_SECRET` (`SEC-A19 PASS`). |
| **F-24** | CSV export formula injection | **PARTIALLY REOPENED (`AUD-10`)** | **CLOSED** | Remediated in M2: `csvCell()` in `frontend/assets/js/pages/settings-2.js` prefixes `^[=+\-@\t\r]` with `'` and applies RFC-4180 quoting (`AUD-10.2 PASS`). |
| **F-25** | CSP violation in receipt printing | **REOPENED (`AUD-10`)** | **CLOSED** | Remediated in M2: `frontend/payment-receipt.js` prints via `printWin.addEventListener("load", ...)` without injecting inline `<script>` tags (`AUD-10.2 PASS`). |
| **F-26** | Reverse tabnabbing (`target="_blank"` without `noopener`) | **PARTIALLY REOPENED (`AUD-10`)** | **CLOSED** | Remediated in M2: `frontend/onboarding.html:182` updated with `rel="noopener noreferrer"` (`AUD-10.2 PASS`). |
| **F-27** | Open redirect / query target persistence | **PARTIALLY REOPENED (`AUD-10`)** | **CLOSED** | Remediated in M2: `sanitizeAuthRedirectTarget()` in `frontend/assets/js/pages/auth.js` handles `?redirect=` and `?next=` while rejecting `//`, `\`, control chars, and external schemes (`AUD-10.2 PASS`). |
| **F-28** | Marketing dry-run & delivery schema migrations (`03`/`04`/`05`) | **CLOSED IN CODE / PENDING LIVE APPLY** | **CLOSED IN CODE / PENDING LIVE APPLY** | Verified `backend/migrations/03_marketing_dry_run.sql`, `04_marketing_delivery.sql`, and `05_marketing_delivery_provider.sql` plus delivery modules; live Supabase apply in Section 4. |
| **F-29** | Extension `saveDefaultResume` / `download` filename sanitization | **PARTIALLY REOPENED (`AUD-02`, `AUD-09`)** | **CLOSED** | Remediated in M3: `saveDefaultResume` (`extension/background.js`) and `sanitizePdfFileName` (`extension/content.js`) strip traversal/control chars and enforce `.pdf` (`AUD-02`, `AUD-09.1 PASS`). |
| **F-30** | Unbounded profile `extra` keys in `normalizeProfile` | **PARTIALLY REOPENED (`AUD-07`)** | **CLOSED** | Remediated in M1: `normalizeProfile` (`backend/sync-server.js:297-314`) preserves canonical keys (`skillGroups`, `educationEntries`, `aadhaar`, `pan`, `language`) independently and caps arbitrary custom keys at `64` with regex `/^[A-Za-z0-9_.-]{1,80}$/` (`AUD-07.3 PASS`). |
| **F-31** | Production deployment & Store submission artifacts | **OPEN (Runbook Only)** | **OPEN (Owner-Approval Runbook)** | Documented in Section 4 (not executed autonomously per governance rules). |
| **F-32** | Residual security regression test coverage | **PARTIALLY CLOSED** | **CLOSED** | `tests/residual-security-regressions.js` (`3/3`) preserved; `tests/security-hardening-regressions.js` added in M4 covering `AUD-01`–`AUD-11` (`26/26 PASS`). |

### 2.2 Baseline Failure Root-Cause Triage (`BASELINE_TESTS.md`)

1. **`node test/sec-verification.js` -> `18/19` (`SEC-01` FAIL):** Test drift. `test/sec-verification.js:59` still checked for the intentionally removed `jobxapply:receiveProfileFromExtension` DOM event listener (`F-01`/`F-11`). Repaired in M4 to assert removal of `receiveProfileFromExtension` and presence of `jobxapply:populateWebProfile` / `onMessageExternal`.
2. **`node backend/adversarial-security-suite.js` -> FAIL (`SEC-A16`, `SEC-A19`):**
   - `SEC-A16`: Real bug (`F-12`). `/health` and `/api/health` fast-paths executed in `handleRequest()` before `Host` header validation (`200 OK` on `Host: bad host`). Repaired in M1.
   - `SEC-A19`: Test fixture bug. `adversarial-security-suite.js:388-400` spawned `NODE_ENV=production` without `SUPABASE_JWT_SECRET`, causing `backend/production-config.js` to fail closed (`exit 1`) before listening on port `8793` (`ECONNREFUSED`). Repaired in M4.
3. **`node tests/prepub-e2e-suite.js` -> `202/203` (`T4-SCENARIO-1` FAIL):** Test drift (`F-05`). `T4-SCENARIO-1` expected `200 OK` using deprecated static `passcodeHash` bearer auth instead of `extension_device_sessions` (`jxa_at_`). Repaired in M4 to assert `401` on raw `passcodeHash` and authenticate via valid session token.

---

## 3. R2/R3 Vulnerability Audit & Single-Pass Remediation (`AUD-01`–`AUD-11` + Gate 2 Follow-ups)

### 3.1 Milestone M1 — Backend Security Hardening (`backend/`)

- **Owned Files:** `backend/sync-server.js`, `backend/db.js`, `backend/extension-device-sessions.js`, `backend/email-service.js`, `backend/auth-handler.js`, `backend/acquisition.js`.
- **AUD-01 (High) — `jxa_at_` Extension Device Token Logout & Revocation Bypass:**
  - *Root Cause:* `getRequestUser(req)` returned authenticated `jxa_at_` sessions before checking `isTokenRevokedAsync(token)`, and `POST /api/auth/logout` skipped revocation for `jxa_at_` tokens (`logoutUser = null`), leaving rows active in `extension_device_sessions`.
  - *Fix Applied:* Added `revokeExtensionDeviceByAccessHash(accessHash)` in `backend/db.js` (safe non-throwing `false` when `!usePg || !pool` in non-prod; updates `revoked_at = NOW()` on PG), exported `revokeAccessToken(token)` in `backend/extension-device-sessions.js`, wired `isTokenRevokedAsync(token)` in `getRequestUser` (`backend/sync-server.js:1267-1284`) before `deviceSessions.authenticate`, and updated `POST /api/auth/logout` (`1923-1944`) to call `deviceSessions.revokeAccessToken(token)`, `auth.revokeToken(token)`, and `db.recordRevokedToken`.
- **AUD-06 (Medium) — Single-Pass LaTeX Escaping:**
  - *Root Cause:* `escapeLatex` in `/api/cover-letter/generate` replaced `\` with `\textbackslash{}` before `{`/`}`, corrupting backslashes into `\textbackslash\{\}` and failing to strip control characters.
  - *Fix Applied:* Replaced with control-character/emoji stripping plus single-pass character map (`backend/sync-server.js:5370-5391`).
- **AUD-07 (Medium) — Backend Input Validation, ReDoS, Prototype Pollution, CRLF & Profile `extra` Bounds:**
  - *Root Cause & Fixes Applied:*
    1. **ReDoS (`backend/sync-server.js:573-785`):** Implemented `parseQuantifierAt()` and `isSafeUrlPattern()` rejecting `> 300` chars, backreferences (`\1`, `\k<...>`), nested quantifiers, alternations inside quantified groups, `> 3` unbounded quantifiers, and adjacent unbounded quantifiers (propagated cleanly across all portal pattern checks).
    2. **Prototype Pollution (`backend/sync-server.js:571, 796, 3731-3754, 4123-4138, 4158-4278`):** Blocked `FORBIDDEN_PROTO_KEYS` (`__proto__`, `constructor`, `prototype`) and adopted `Object.create(null)` in `role-presets`, `validatePortalFields`, `/api/maps`, and **Gate 2 follow-up** on `POST /api/admin/portals/:key/{draft,publish,rollback,revisions}` (`4158-4253`).
    3. **Malformed JSON `400`:** Wrapped JSON parsing in dedicated `try/catch` returning HTTP `400` across `/api/admin/portals/:key/{draft,publish,rollback}`, `/api/admin/checkout-override`, `/api/admin/cms`, `/api/admin/llms-config`, and **Gate 2 follow-up** on `POST /api/admin/payments/reconcile` (`backend/sync-server.js:4309-4320`).
    4. **Email & Feedback CRLF (`backend/email-service.js:61-83`, `backend/sync-server.js:2201-2235`):** Stripped `[\r\n\x00-\x1f\x7f]+` from `subject`, `from`, `Idempotency-Key`, and `reporterEmail`, rejected CR/LF in `to`, and enforced plain-object bounded `metadata` (`<= 20` keys, `<= 2048` serialized bytes, primitive values only).
    5. **Bounded `normalizeProfile` (`backend/sync-server.js:297-314`):** **Gate 2 follow-up** ensured `CANONICAL_EXTRA_KEYS` (`skillGroups`, `educationEntries`, `aadhaar`, `pan`, `language`) are preserved independently before applying the `64`-key cap and `/^[A-Za-z0-9_.-]{1,80}$/` regex on arbitrary extra properties.
- **AUD-08 (Medium) — Host Header Check (`F-12`), Admin Rate-Limit, Role Escalation & Legacy Auth Cookie:**
  - *Fix Applied:* Moved `Host` header validation (`backend/sync-server.js:1665-1683`, including **Gate 2 follow-up** rejecting `?` and `#` before health fast-paths) ahead of `/`, `/livez`, `/health`, `/api/health`, `/readyz`; added per-IP and per-email `isCriticalRateLimited` (`429`) to `POST /api/admin/login` (`2020-2049`); locked non-prod `role: "admin"` fallback strictly to configured `ADMIN_EMAILS` (`1357-1395`); and updated legacy `backend/auth-handler.js` cookies to include `; Secure` and hide raw `err.message`.
- **AUD-10 (`backend/acquisition.js:168-214`):** Fixed `classifyObservedAttribution()` undefined `normalizeUtmKey` `ReferenceError`, added **Gate 2 follow-up** null-input guard (`input && typeof input === "object" ? input : {}`), resolved paid `utmMedium` via `ALLOWED_SOURCES` (`"other"` fallback), and returned the full canonical attribution object.
- **AUD-11 (`backend/sync-server.js`):** Removed dead `isUnauthProfileRequest` branch.

### 3.2 Milestone M2 — Frontend Security Hardening (`frontend/`)

- **Owned Files:** `frontend/shared-shell.js`, `frontend/payment-receipt.js`, `frontend/onboarding.html`, `frontend/admin/admin-feedback.js`, `frontend/assets/js/auth-callback.js`, `frontend/assets/js/resume-studio.js`, and `frontend/assets/js/pages/{apply-sandbox,ats-checker,auth,contact-2,cover-letter-2,gov-resizer,profile-setup-1,settings-2}.js`.
- **AUD-03 (High) — Client Passcode Session Hygiene & Modal Consolidation:** Consolidated duplicate `showPasscodeModal` in `frontend/shared-shell.js`, added `getSessionPasscode` / `setSessionPasscode` / `clearSessionPasscode` backed by `sessionStorage` (purging legacy `localStorage.jxa_passcode`), and migrated all references in `shared-shell.js`, `profile-setup-1.js`, and `settings-2.js`.
- **AUD-04 (High) — Magic-Byte Upload Verification:** Enforced `DOC_UPLOAD_RULES` allowlist, size limits (`1.5 MB` photo, `10 MB` documents), and magic-byte validation (`%PDF-`, PNG, JPEG, DOCX OOXML `PK\x03\x04`) across all **10** `docKey`s in `profile-setup-1.js`; added `isValidImageHeader` in `gov-resizer.js` and `hasValidImageMagic` in `contact-2.js` (PNG/JPEG/WebP).
- **AUD-05 (Medium-High) — Frontend DOM XSS & Markup Safety:**
  - `resume-studio.js:12-59`: Replaced `tmp.innerHTML` with inert `new DOMParser().parseFromString(..., "text/html")`, enforced `https:`/`mailto:` link checks with `rel="noopener noreferrer"`, and added **Gate 2 follow-up** case-insensitive `forbiddenContainers` removal (`String(ch.tagName || "").toUpperCase()`) so `<svg>`/`<math>` subtrees are dropped completely.
  - `settings-2.js`, `contact-2.js`, `apply-sandbox.js`: Replaced raw `.innerHTML` interpolation with `textContent` / safe DOM nodes.
  - `cover-letter-2.js:26-39`: `setSafeRichPreviewHtml` fails closed via inert `DOMParser` `textContent` when `DOMPurify` is absent and escapes `missingKeywords` in `updateAtsScore`.
  - `ats-checker.js`: Replaced two-pass `.replace()` with single-pass `renderHighlightedKeywords` so missing keywords never corrupt existing `<mark>` attributes.
  - `admin-feedback.js`: Restricted screenshot `dataUrl` strictly to `/^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i` and built DOM nodes with `.src` + `textContent`.
- **AUD-06 (Medium) — Single-Pass LaTeX Escaping:** Fixed `escapeLatex` in `frontend/assets/js/pages/cover-letter-2.js:402-420`.
- **AUD-08 (Low) — Dead Code:** Removed dead `setRole()` from `frontend/shared-shell.js`.
- **AUD-10 (Medium) — Frontend Bug & Phishing Fixes:**
  - `auth-callback.js`: Moved `let nextTarget` initialization ahead of first use (resolved TDZ `ReferenceError`).
  - `onboarding.html:182`: Added `rel="noopener noreferrer"` to `target="_blank"` link.
  - `auth.js`: Added `sanitizeAuthRedirectTarget()` supporting `?redirect=` and `?next=` (preserving `extension-setup.html#signup`, `/tracker.html`, etc.) while blocking `//`, `\`, control chars, and non-same-origin/non-HTTP(S) schemes.
  - `settings-2.js`: Added `csvCell()` neutralizing `^[=+\-@\t\r]` formula prefixes and quoting per RFC 4180.
  - `payment-receipt.js`: Replaced inline `<script>` injection in `printReceipt` with `printWin.addEventListener("load", ...)` for strict `script-src` CSP compliance.

### 3.3 Milestone M3 — Browser Extension Hardening & Packaging (`extension/`)

- **Owned Files:** `extension/background.js`, `extension/content.js`, `extension/cover-letter-engine.js`, `extension/workspace-page.js`, and rebuilt ZIPs (`frontend/jobxapply-extension.zip`, `backend/jobxapply-extension.zip`, `backend/jobxapply-edge-extension.zip`).
- **AUD-02 (High) — Extension Worker Authorization, Map Guards & Filename Sanitization:**
  - Added `"jobxapply:syncTrackerApp"` to `EXTENSION_PAGE_ONLY_TYPES` (`extension/background.js`).
  - Hardened `saveCustomMap` / `deleteCustomMap` with extension-page or exact base-domain sender verification, `FORBIDDEN_PROTO_KEYS` rejection, `MAPPER_FIELDS` + `portal-maps.json` field allowlist, bounded selector sanitization, and `Object.create(null)` storage.
  - Sanitized `fileName` in `saveDefaultResume` (stripping path separators, `..`, control chars, clamping length, enforcing `.pdf`).
- **AUD-06 (Medium) — Single-Pass LaTeX Escaping:** Fixed `escapeLatex` in `extension/cover-letter-engine.js:11-25`.
- **AUD-09 (Medium) — Content Script Origin, Filename & Workspace Extraction:**
  - `extension/content.js`: Replaced `window.postMessage(..., "*")` with explicit `window.location.origin` (with `"null"` guard) and added `sanitizePdfFileName()`.
  - `extension/workspace-page.js:21-43`: Fixed `jobPostingText()` to decode HTML entities *before* iterative `<script>`/`<style>`/tag stripping so double-encoded tags cannot survive.
- **Packaging Parity:** Rebuilt all 3 extension ZIPs (`0.2.16`) via `node scripts/package-extension.js` with identical SHA-256 `c90e250068b07ea5f3bfebfdd8254d5786c609856410987673c212af199477a0`.

### 3.4 Milestone M4 — Test Suite Alignment & New Security Regression Suite

- **Owned Files:** `test/sec-verification.js`, `backend/adversarial-security-suite.js`, `tests/prepub-e2e-suite.js`, `tests/extension-release-artifacts.py`, and new `tests/security-hardening-regressions.js`.
- Aligned `SEC-01` (`test/sec-verification.js`), `SEC-A19` (`backend/adversarial-security-suite.js:397`, including **Gate 2 follow-up** using passwordless loopback test DSN), `T4-SCENARIO-1` (`tests/prepub-e2e-suite.js`), and `expected_hash` (`tests/extension-release-artifacts.py`).
- Created `tests/security-hardening-regressions.js` (`26/26` assertions covering `AUD-01`–`AUD-11` across isolated HTTP, VM, Node module, and headless Microsoft Edge Playwright contexts).

---

## 4. Owner-Approval-Required Production Runbook (NOT Executed)

Per workspace governance (`AGENTS.md`), no live infrastructure, database, credential, git commit/push, or store-release operations were executed. Execute the following steps **only after explicit owner approval**:

### 4.1 Live Supabase SQL Migrations
1. Open the **Supabase SQL Editor** for the production project.
2. Execute the read-only preflight check:
   - Run `backend/migrations/production-release/preflight.sql` and verify the table/policy inventory and absence of unexpected blockers.
3. Review the pending idempotent source migrations for parity:
   - `backend/migrations/01_enable_rls.sql`
   - `backend/migrations/02_extension_pairing_sessions.sql`
   - `backend/migrations/03_extension_device_sessions.sql`
   - `backend/migrations/03_marketing_dry_run.sql`
   - `backend/migrations/04_marketing_delivery.sql`
   - `backend/migrations/05_marketing_delivery_provider.sql`
4. Execute the single-transaction release bundle:
   - Run `backend/migrations/production-release/apply.sql`.
5. Verify post-migration invariants:
   - Run `backend/migrations/production-release/postflight.sql` and confirm RLS is enabled across all public tables and `PUBLIC`/`anon`/`authenticated` privileges are revoked.

### 4.2 Render Environment Verification & Secret Rotation
1. In the **Render Dashboard -> Environment**, verify and/or rotate (never store values in git or docs):
   - `NODE_ENV=production`
   - `SUPABASE_JWT_SECRET` (rotated/verified `>= 32` characters, matching Supabase project JWT secret)
   - `JWT_SECRET` (rotated/verified `>= 32` characters, independent cryptographic secret)
   - `ADMIN_EMAILS` (exact comma-separated allowlist of authorized owner Google email(s))
   - `ENABLE_PUBLIC_CHECKOUT=false` (keep disabled until explicit owner sign-off on live Razorpay checkout)
   - `ALLOWED_ORIGINS` (exact production origin `https://jobxapply.netlify.app`)
   - `ALLOWED_EXTENSION_IDS` (exact signed Edge/Chrome extension IDs only)
   - `DATABASE_URL` (verified Supabase pooler/TLS connection string)
   - Confirm **zero** development/bypass flags (`ENABLE_ADMIN_IMPERSONATION`, dev test tokens, etc.) are enabled.

### 4.3 Microsoft Edge Add-ons Store Upload
1. Confirm local parity checksum before upload:
   - File: `backend/jobxapply-edge-extension.zip` (Version `0.2.16`)
   - Expected SHA-256: `c90e250068b07ea5f3bfebfdd8254d5786c609856410987673c212af199477a0`
2. Upload `backend/jobxapply-edge-extension.zip` in Microsoft Partner Center -> Edge Add-ons and record the published store ID into `ALLOWED_EXTENSION_IDS` if not already pinned.

### 4.4 Git Commit, Push & Render/Netlify Deployment Verification
1. Inspect `git status` and `git diff`, confirm `node scripts/secret-scan.js` returns `0` findings, then with explicit owner approval run `git add`, `git commit`, and `git push` to `main`.
2. Verify Render deploy completes cleanly and check:
   - `GET https://<render-host>/api/health` returns `200` (and rejects malformed `Host` headers with `400`).
   - `GET https://<render-host>/api/status` confirms `pgPersistence: true` and `ENABLE_PUBLIC_CHECKOUT` disabled.
3. Verify Netlify deploy serves updated `frontend/` assets with `Content-Security-Policy` (`script-src` without `'unsafe-inline'`), zero console errors, and matching `frontend/jobxapply-extension.zip` SHA-256 (`c90e250068b07ea5f3bfebfdd8254d5786c609856410987673c212af199477a0`).

---

## 5. R4 Post-Edit Verification Evidence

All 21 verification checks (23 command invocations) were executed strictly sequentially in `d:\Projects\CareerBridge` after all `M1`–`M4` code and Gate 2 follow-up edits (`GATE_RESULT.md`). **100% passed with exit code `0`.**

| # | Check | Command | Exit Code | Result / Counts | Notes |
|---:|---|---|---:|---|---|
| 1 | Secret Scan | `node scripts/secret-scan.js` | `0` | **PASS** (`0` unexpected secrets) | Workspace, full Git history, & extension ZIPs clean |
| 2 | Extension Verifier | `node extension/test-verifier.js` | `0` | **PASS** (`104 / 104`, `0` failed) | — |
| 3 | Extension Security Verification | `node test/sec-verification.js` | `0` | **PASS** (`19 / 19`, `0` failed) | `SEC-01`..`SEC-17` |
| 4 | SEO / AEO / GEO Verification | `node test/seo-verification.js` | `0` | **PASS** (`32 / 32`, `0` failed) | — |
| 5 | Backend Test Suite | `node backend/test-suite.js` | `0` | **PASS** (`80 / 80`, `0` failed) | Port `8798` |
| 6 | Adversarial Security Suite | `node backend/adversarial-security-suite.js` | `0` | **PASS** (`22 / 22` passed, `1` N/A, `0` failed) | `SEC-A16` & `SEC-A19` passed |
| 7 | Feedback Test Suite | `node backend/feedback-test-suite.js` | `0` | **PASS** (`11 / 11`, `0` failed) | — |
| 8 | Monetization Test Suite | `node backend/monetization-test-suite.js` | `0` | **PASS** (`49 / 49`, `0` failed) | — |
| 9 | Payment Test Suite | `node backend/payment-test-suite.js` | `0` | **PASS** (`43 / 43`, `0` failed) | — |
| 10 | Legal Compliance Test Suite | `node backend/legal-compliance-test-suite.js` | `0` | **PASS** (`33 / 33`, `0` failed) | — |
| 11 | Acquisition Test Suite | `node backend/acquisition-test-suite.js` | `0` | **PASS** (`24 / 24`, `0` failed) | — |
| 12 | Resume Builder Test Suite | `node backend/resume-builder-test-suite.js` | `0` | **PASS** (`62 / 62`, `0` failed) | — |
| 13 | Pre-Pub E2E Suite | `node tests/prepub-e2e-suite.js` | `0` | **PASS** (`203 / 203`, `0` failed) | Tiers 1–4 (`90 + 90 + 18 + 5`) |
| 14 | Residual Security Regressions | `node tests/residual-security-regressions.js` | `0` | **PASS** (`3 / 3`, `0` failed) | — |
| 15 | CSP Browser Verification (Edge) | `node tests/csp-browser-verification.cjs` | `0` | **PASS** (`28` routes + interactive handlers, `0` violations, `0` pageerrors) | — |
| 16 | Extension Device Edge | `node tests/extension-device-edge.cjs` | `0` | **PASS** (`1 / 1` E2E scenario) | — |
| 17 | Extension Session Edge | `node tests/extension-session-edge.cjs` | `0` | **PASS** (`1 / 1` E2E scenario) | — |
| 18 | Workspace Tools Edge | `node tests/workspace-tools-edge.cjs` | `0` | **PASS** (`4 / 4` Edge scenarios) | Expected 503/403 console logs during outage/auth-denial subtests |
| 19 | Security Hardening Regressions | `node tests/security-hardening-regressions.js` | `0` | **PASS** (`26 / 26`, `0` failed) | Covers `AUD-01`..`AUD-11` (incl. `AUD-01.4` & `AUD-11`) |
| 20a | Root Dependency Audit | `npm.cmd audit --omit=dev` | `0` | **PASS** (`0` vulnerabilities) | — |
| 20b | Backend Dependency Audit | `npm.cmd --prefix backend audit --omit=dev` | `0` | **PASS** (`0` vulnerabilities) | — |
| 21a | Extension Packaging & Parity | `node scripts/package-extension.js` | `0` | **PASS** (identical SHA-256 before & after across all 3 ZIPs) | Version `0.2.16` |
| 21b | Extension Release Artifacts | `python tests/extension-release-artifacts.py` | `0` | **PASS** (all 3 ZIPs match source, expected SHA-256, & omit mock module/handler) | — |

### 5.1 Extension ZIP SHA-256 Parity Evidence (`0.2.16`)
- `frontend/jobxapply-extension.zip`: `c90e250068b07ea5f3bfebfdd8254d5786c609856410987673c212af199477a0`
- `backend/jobxapply-extension.zip`: `c90e250068b07ea5f3bfebfdd8254d5786c609856410987673c212af199477a0`
- `backend/jobxapply-edge-extension.zip`: `c90e250068b07ea5f3bfebfdd8254d5786c609856410987673c212af199477a0`
