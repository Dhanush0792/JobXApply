# Acquisition and conversion funnel

Use consented aggregate counts. The analytics code requires explicit opt-in and honors DNT/GPC. The attribution code sanitizes utm_source, utm_medium, utm_campaign and utm_content. Presence of an analytics method in code is evidence of an available event interface. Confirm wiring, delivery and downstream reporting before treating it as measured.

| Stage | Event or observation | Verification / next step |
|---|---|---|
| Discovery | Channel post impressions and distinct campaign source | Use native aggregate analytics when available. |
| Visit | landing_page_view / page_view | Code verified. Confirm dispatch on the intended route under opt-in. |
| Tool usage | ats_checker_used, resume_builder_used, cover_letter_tool_used | Helper defines event names. Confirm a successful result emits exactly once. The helper sends tool/detail fields outside the metadata allowlist, so rely on the event name unless payload evidence proves otherwise. |
| Google signup | New OAuth-backed account created | Verify completed signup distinct from sign-in and failed callbacks. |
| Profile setup | First saved profile reaches applicable-field readiness threshold | Record aggregate completion with no field values. |
| Connection | First verified extension pairing | Validate on official signed build before using as a launch KPI. |
| First assistance | At least one supported field filled and user review reached | Keep assistance distinct from application submission. |
| Return use | Second distinct successful tool session within seven days | Agree on a consented identity and deduplication model before joining sessions. |
| Pro conversion | Server-verified entitlement purchase | Keep checkout disabled. No live conversion data was gathered. |

**Week-one outcome:** count completed ATS analyses from approved campaigns if event wiring and consent coverage are confirmed. Otherwise collect aggregate visits and voluntary, redacted feedback. Keep mobile landing links on the ATS workflow. Desktop extension activation enters reporting after acceptance, with pairing and assistance treated as separate stages.

[Analytics source](../../frontend/assets/js/analytics.js) · [Attribution source](../../frontend/assets/js/attribution.js)

