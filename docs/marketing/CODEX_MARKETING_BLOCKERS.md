# Codex marketing blockers

| Priority | Task | Acceptance test |
|---|---|---|
| P0 | Production OG and Twitter metadata still advertise the previous banner in the latest recorded audit. Check raw responses and any CMS override. | Before any separately approved release, compare home and 2 campaign URLs. After release verify unique OG/Twitter tags and refreshed LinkedIn preview. |
| P0 | Replacement JPEG reportedly returned 404. Verify artifact path and content. | HTTP 200 with image/jpeg, 1200×630 and content hash matching release artifact. Verify links use the absolute versioned URL. |
| P1 | Resizer widened the 390 px viewport to 398 px in prior local smoke. | Reproduce at 360, 390 and 414 px. Scope CSS to tool controls. Input → preview → downloaded JPEG with intended dimensions, without horizontal overflow. |
| P1 | Consent and event delivery/deduplication uncertain. | Synthetic successful result emits exactly once; retries, errors and re-renders emit no additional result. DNT/GPC and opt-out produce no nonessential event. Verify consented metadata allowlist and backend acceptance. |
| P1 | Attribution capture must tie to supported acquisition milestones. | Open tagged ATS landing, verify allowed source/medium/campaign/content, check reload/direct revisit and OAuth redirect in a local fixture, and confirm one conversion per new account. Verify consent and strip sensitive data. |

These tasks are staged engineering work. Preserve canonical mappings, layout and checkout settings.

