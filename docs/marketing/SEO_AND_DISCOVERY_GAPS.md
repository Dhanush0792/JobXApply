# SEO and discovery gaps

| Priority | Gap and evidence | Action | Status |
|---|---|---|---|
| P0 | Current production fetch returned HTTP 200 for the home and ATS pages, with legacy homepage title and OG banner. The replacement JPEG returned 404. | Keep branding rollout and preview verification as a separate release task. | Production parity pending |
| P1 | Broad ATS scanner intent is served by Jobscan and Vage. | Keep the tool focused on résumé-to-JD comparison. Use a distinct article for interpreting missing versus unsupported skills. | Local mapping ready |
| P1 | Exam resizer presets can conflict with a current notice. | Link from existing SSC and IBPS guides. Tell users to verify the exact notice and test mobile export. | Mobile overflow previously observed |
| P2 | Workspace pages and public information pages serve different intents. | Point public links at the info pages. Keep private destinations excluded. | 25-route regression passed |
| P2 | No fresh query-to-page report for cannibalization. | Track canonical pages by query in owner consoles. Treat keyword suggestions as hypotheses. | Console evidence pending |

| Destination | Primary intent | Supporting query worth testing |
|---|---|---|
| Homepage | Job application autofill and tracker | Reuse job application details |
| ATS Checker | Compare résumé with job description | Check missing skills for one job |
| Extension landing | Workday and Greenhouse form autofill | Review application fields before submitting |
| Government resizer | Resize photo and signature for a form | SSC signature file size resizer |
| Résumé information | Résumé builder for freshers | Include internship and projects on a résumé |
| Cover-letter information | Cover letter for a specific job | Use project experience in a cover letter |
| Tracker information | Track applications and follow-ups | When to follow up after applying |

Local search distribution, CMS publishing, discovery and acquisition browser tests passed. ATS showed a completed result at 390 and 1440 px. The resizer measured 398 px wide in the 390 px viewport, so hold mobile resizer promotion until reviewed. Keep canonical URLs, crawler policy and sitemap stable. Review deployed HTML first, then use owner-approved inspection or notification workflows.

[Historical verification and crawler notes](../codex/SEARCH_DISTRIBUTION.md)

