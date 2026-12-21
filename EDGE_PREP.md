# Microsoft Edge Add-ons Preparation Report (`edge/prep`)

Preparation only. Nothing has been submitted, uploaded, or changed in production. Branch: `edge/prep` (branched from `origin/main` at `8389871`).

## 1. Extension Audit (`extension/`)

- **Version resolution (`0.2.16` vs `0.2.17`):**
  - `origin/main` `extension/manifest.json` is **`0.2.17`** (commit `6ef32bd`).
  - Older branch `codex/jobxapply-workspace-release` local checkout is at **`0.2.16`**.
  - **Current version:** **`0.2.17`**.
- **Manifest summary (`extension/manifest.json`):**
  - `manifest_version`: `3`
  - `name`: `JobXApply Autofill`
  - `version`: `0.2.17`
  - `description`: `JobXApply profile sync, portal coverage, and safe autofill helpers.`
  - `key`: Present in source `extension/manifest.json` (kept for sideloading; stripped from `dist/edge/manifest.json`).
  - `background`: `{ "service_worker": "worker-entry.js", "type": "module" }`
  - `permissions`: `["storage", "scripting", "tabs", "sidePanel", "contextMenus"]`
  - `host_permissions`: `["<all_urls>"]`
  - `externally_connectable.matches`: `["https://jobxapply.netlify.app/*"]`
  - `content_scripts`: `matches: ["<all_urls>"]`, `js: ["jd-extractor.js", "portal-support.js", "content.js"]`, `run_at: "document_idle"`
  - `web_accessible_resources`: Not declared (`MISSING`).
  - `content_security_policy`: Not declared (uses strict MV3 defaults).
- **Code safety scan (excluding `test-verifier.js`):**
  - `eval(` / `new Function(`: **0** executable occurrences (only a comment in `resume-pdf-builder.js:3`).
  - Remote-hosted scripts / CDN libraries / Google Fonts: **0**. Font `assets/geist-latin.woff2` and all JS matchers under `assets/match/` are bundled locally.
- **Network request destinations:**
  - `https://jobxapply-backend.onrender.com/api` (`background.js:6,130,197,254,689,1297`) — extension sync, session read/verify, portal maps, failure report.
  - `https://jobxapply.netlify.app/*` (`background.js:542,557,590,605,1156,1315`, `popup.html`, `sidepanel.html`) — OAuth, pairing, pricing, dashboard, support links.
  - `https://boards-api.greenhouse.io` / `https://boards-api.eu.greenhouse.io` (`workspace-page.js:40`) — public Greenhouse job posting JSON fetch with `credentials: "omit"`.

## 2. Permissions & Host List Audit

| Permission | Status | File & Line Evidence | Feature |
| --- | --- | --- | --- |
| `storage` | Used (72 refs) | `background.js`, `popup.js:50`, `shared.js` | Local profile cache, session tokens, applications, custom maps |
| `scripting` | Used (3 refs) | `background.js:296,1318,1324` | Script injection & pairing check on `jobxapply.netlify.app` |
| `tabs` | Used (28 refs) | `background.js:291,914,922,1315,1344`, `sidepanel.js:492,998,1110`, `workspace-page.js:7` | Active tab URL check, messaging, opening workspace tabs |
| `sidePanel` | Used (9 refs) | `background.js:8,9,1006,1346,1410`, `popup.js:124,142` | Side panel UI |
| `contextMenus` | Used (6 refs) | `background.js:1364-1385` | Right-click helper menu |
| `alarms` | Mismatch | `background.js:85-86` calls `chrome.alarms`, NOT listed in `manifest.json` | Optional periodic entitlement refresh |
| `host_permissions: <all_urls>` | **Stopped — pending owner list** | `manifest.json:31-33,42` | Portal detection & autofill |

Per instructions: `<all_urls>` was NOT replaced automatically because no owner-confirmed tested portal list exists yet. Provide the tested portal list to narrow `host_permissions` and `content_scripts.matches`.

## 3. Clean Store Package (`scripts/build-edge.js`)

- Script added: `scripts/build-edge.js`
- Output directory: `dist/edge/` (clean copy; `extension/manifest.json` untouched)
- Output archive: `dist/jobxapply-edge-0.2.17.zip`
- Archive size: **232,191 bytes**
- `manifest.key` removed: **yes** (`HAS_KEY: false` in `dist/edge/manifest.json`)
- Excluded files: `manifest.dev.json`, `test-verifier.js`, `*.map`, `*.env*`, `*.md`, `*.test.js`, `*.spec.js`, `*.bak`, `*.tmp`
- File count packaged: **35 files** (all manifest-referenced files verified present).

## 4. Validation

- `node extension/test-verifier.js`: **104 / 104 PASS**.
- `dist/edge/manifest.json` static validation: JSON valid, `version: "0.2.17"`, `key` absent, **all referenced files exist** (`MISSING_REFS: []`).
- Local tooling check: `msedge.exe` is present on this machine; `web-ext` CLI is not installed (`WEB_EXT=False`).
- **Interactive unpacked load & `apply-sandbox.html` per-field test:** **PENDING MANUAL RUN** (not executed in headless CLI; do not fabricate per-field pass/fail). Added to `HUMAN_ACTIONS.md` item 20.

## 5. Backend Allowlist (`ALLOWED_EXTENSION_IDS`)

Locations reading extension IDs:
- `backend/production-config.js:23` — required env var in production.
- `backend/production-config.js:56-58` — validates 32-letter Chromium IDs.
- `backend/sync-server.js:807` — builds `allowedExtensionIds` set for CORS / origin validation.
- `frontend/shared-shell.js:7,23` — `jobxapplyTrustedExtensionIds` gates `chrome.runtime.sendMessage`.

**What breaks if Edge Store ID is missing:** CORS rejects extension API requests to Render, and `shared-shell.js` blocks web-to-extension pairing messages. Documented in `HUMAN_ACTIONS.md` item 17. Production env was NOT modified.

## 6. Privacy Audit vs `frontend/privacy-terms.html`

Extension storage keys observed (`chrome.storage.*` in `extension/*.js`):
- Identity/auth: `jobxapplyToken`, `jobxapplyRenewalToken`, `jobxapplyAccessExpiresAt`, `jobxapplyAccountId`, `jobxapplyEmail`, `jobxapplyInstallationId`, `jobxapplyPendingAccount`, `jobxapplyPasscode`, `jobxapplyWorkspaceGeneration`
- Profile/career data: `jobxapplyProfile`, `jobxapplyProfiles`, `jobxapplyActiveProfileId`, `jobxapplyApprovedAnswers`, `jobxapplyDefaultResumes`, `jobxapplyState`, `jobxapplyVault`
- Sync/conflict metadata: `jobxapplyProfileConflict`, `jobxapplyProfileEdit`, `jobxapplyProfileRecovery`, `jobxapplyEntitlement`, `jobxapplyEntitlementSync`
- Tracker/portal data: `jobxapplyApplications`, `jobxapplyMaps`, `jobxapplyCustomMaps`

Comparison with `frontend/privacy-terms.html` ("Browser Extension Privacy Disclosure", lines 194-201):
- **Matches:** `<all_urls>` host permission disclosure, local-first form detection, user-initiated `urlHost` logging, no general browsing history collection.
- **Mismatches / omissions to add:**
  1. Does not mention the public fetch to `boards-api.greenhouse.io` / `boards-api.eu.greenhouse.io` (`workspace-page.js:40`).
  2. Does not enumerate extension storage keys (`jobxapplyToken`, `jobxapplyRenewalToken`, `jobxapplyInstallationId`, `jobxapplyDefaultResumes`, `jobxapplyApprovedAnswers`).
  3. Does not state that optional `jobxapplyPasscode` stays in local session/storage rather than being stored in plaintext on the server.

### DRAFT — "Browser extension" Privacy Policy Addition (for legal review)
> **DRAFT (Pending Legal Review):** The JobXApply browser extension stores authentication tokens (`jobxapplyToken`, `jobxapplyRenewalToken`), device identifier (`jobxapplyInstallationId`), cached career profile data (`jobxapplyProfile`, `jobxapplyProfiles`, `jobxapplyApprovedAnswers`), optional local default resume PDFs (`jobxapplyDefaultResumes`), and application tracker entries (`jobxapplyApplications`) locally in your browser via `chrome.storage`. When you open a Greenhouse job posting URL, the extension may fetch public job-description JSON directly from `boards-api.greenhouse.io` or `boards-api.eu.greenhouse.io` without cookies or credentials. We do not collect general web browsing history, sell extension data, or submit job applications without your manual action.

## 7. Listing Drafts

Saved at `marketing/edge/LISTING_DRAFT.md` (all sections marked `DRAFT`).

## 8. Assets Needed for Edge Add-ons

| Asset | Required Size | Existing File / Status |
| --- | --- | --- |
| Store Logo | `300x300` PNG | Source available: `frontend/assets/brand/icon-512.png` (resize to `300x300`) |
| Screenshots (1–6) | `1280x800` PNG/JPG | Need real Edge captures (existing `docs/marketing/edge-store/*.png` are sparse/disconnected and should be replaced) |
| Small Promotional Tile (optional) | `440x280` | Not created yet |
| Large Promotional Tile (optional) | `1400x560` | Not created yet |

Recommended **real** screenshots to capture at `1280x800` using a synthetic demo profile:
1. Side panel docked beside a sample job application form (e.g., `apply-sandbox.html`) showing "Connected" status and filled fields with review badges.
2. Side panel `Apply` tab showing detected job context and resume/cover-letter actions.
3. Side panel `Profile` tab populated with synthetic candidate data (no personal info).
4. Side panel `Tracker` tab showing several saved/applied/interview sample rows.
5. Side panel `Settings` tab showing pairing/account status and privacy controls.

## Pass / Fail Checklist

- [x] `edge/prep` branch created from `origin/main` (`8389871`)
- [x] Version discrepancy resolved (`0.2.17` on `origin/main` is current)
- [x] Remote code / `eval` / `new Function` / CDN check (0 found)
- [x] `scripts/build-edge.js` created and `dist/jobxapply-edge-0.2.17.zip` built (`232,191` bytes, `key` removed, 35 files)
- [x] `extension/manifest.json` unchanged
- [x] `dist/edge/manifest.json` static file-reference check passed (`MISSING_REFS: []`)
- [x] `extension/test-verifier.js` passed (`104/104`)
- [x] `ALLOWED_EXTENSION_IDS` documented in `HUMAN_ACTIONS.md`
- [x] Privacy key inventory compared against `frontend/privacy-terms.html`
- [x] `marketing/edge/LISTING_DRAFT.md` created (marked `DRAFT`)
- [ ] Replace `<all_urls>` with explicit tested portal list (waiting on owner list)
- [ ] Resolve `chrome.alarms` permission vs dead code in `background.js:85-86`
- [ ] Load `dist/edge` unpacked in Edge and record per-field `apply-sandbox.html` results
- [ ] Capture real `1280x800` screenshots in Edge
- [ ] Owner legal review of `DRAFT` privacy section and `LISTING_DRAFT.md`

## Open Questions for Owner
1. Which exact job portals have you manually tested and want listed in `host_permissions` / `content_scripts.matches` instead of `<all_urls>`?
2. Should `"alarms"` be added to `extension/manifest.json`, or should lines `83-92` of `extension/background.js` be removed?
3. Will you provide a dedicated Google test account for Edge certification reviewers?
4. Do you want to push the `edge/prep` branch to GitHub after reviewing `EDGE_PREP.md`?
