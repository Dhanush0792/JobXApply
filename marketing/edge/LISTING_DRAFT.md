# Microsoft Edge Add-ons Listing Draft (DRAFT)

Status: DRAFT — requires owner review, real screenshots, confirmed tested portal list, and legal review before submission. Do not submit as-is.

## Single-Purpose Statement (DRAFT)
JobXApply Autofill helps job seekers store one Career Profile and autofill supported job application form fields while keeping full manual review and submission control.

## Permission Justifications (DRAFT)
- `storage`: Stores local preferences, cached profile data, approved screening answers, application records, and device session tokens inside the browser.
- `scripting`: Injects the extension content/helper checks when triggered to detect and populate job application fields or verify pairing with `https://jobxapply.netlify.app/`.
- `tabs`: Reads the active tab URL to match supported portals, locate the JobXApply tab for pairing, and open workspace/settings tabs when requested by the user.
- `sidePanel`: Opens the JobXApply side panel interface for Apply, Resumes, Tracker, Profile, and Settings workflows.
- `contextMenus`: Adds right-click helper actions to launch JobXApply autofill controls on a job application page.
- `activeTab`: Grants temporary access to the active tab only when the user clicks the extension.
- `alarms`: Schedules periodic 15-minute entitlement and sync status checks.
- `host_permissions` (explicit list of 31 patterns: JobXApply app/API + 29 listed job portals): Restricts automatic form detection and autofill exclusively to supported career portals and JobXApply services, including public Greenhouse job posting JSON from `boards-api.greenhouse.io` / `boards-api.eu.greenhouse.io`.

## Data-Usage Checklist Answers (DRAFT)
- Personally identifiable information (name, email, phone, links, work/education history): Collected/synced only when the user enters it and signs in via Google OAuth. Used solely to autofill forms and prepare documents.
- Authentication information (access token, renewal token, installation ID, optional session passcode): Stored locally via `chrome.storage.local` to maintain signed-in sync with `https://jobxapply-backend.onrender.com`.
- Web history / general browsing: NOT collected. Only the destination hostname (`urlHost`) is sent when the user triggers autofill authorization or submits a field-failure report.
- Financial / payment information: NOT collected by the extension.
- Sold to third parties / used for advertising / creditworthiness: NO.

## Store Description (DRAFT — 672 characters, range 250–1200)
Save your career profile once and stop retyping the same job application details across desktop career portals.

JobXApply Autofill pairs with your JobXApply web account to populate supported form fields such as contact details, links, education, and work history directly from your saved profile. It highlights fields that need manual review and never submits an application automatically.

What you can do inside the side panel:
- Fill supported job application fields and review every entry before submitting
- Attach a prepared or existing resume PDF
- Preview and edit cover letter drafts
- Log and track applications by status and follow-up date

Core autofill and application tracking are free forever. Note: portal form layouts vary; always verify filled fields and attachments on the employer's site before submitting.

*(Note for owner before publishing: add the explicit list of manually verified portals once you confirm testing in Edge.)*

## Seven Search Terms (DRAFT — each <= 30 chars, 17 words total <= 21 words)
1. `job application autofill` (24 chars, 3 words)
2. `resume autofill` (15 chars, 2 words)
3. `career profile sync` (19 chars, 3 words)
4. `job form filler` (15 chars, 3 words)
5. `application tracker` (19 chars, 2 words)
6. `job search helper` (17 chars, 3 words)
7. `autofill` (8 chars, 1 word)

## Certification Notes for Reviewers (DRAFT)
1. Sign-in uses Google OAuth via `https://jobxapply.netlify.app/auth.html`. Provide a dedicated test account or pairing flow before submission.
2. Open the JobXApply side panel from the toolbar icon or popup.
3. Navigate to `https://jobxapply.netlify.app/apply-sandbox.html` (safe test form; does not submit to any real employer).
4. Click autofill to populate fields, inspect the review list, and confirm no automatic submission occurs.
5. Note on `alarms`: `extension/background.js:85-86` checks `if (chrome.alarms)` optionally; confirm final decision on declaring or removing it before submitting.
6. Privacy Policy URL: `https://jobxapply.netlify.app/privacy-terms.html`.
7. Support Email: `missionhousehq@gmail.com`.
