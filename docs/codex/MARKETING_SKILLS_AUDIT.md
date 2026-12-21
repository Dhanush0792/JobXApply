# Marketing skills audit

## What ran

The local auditor checked all 53 installed marketing skills sequentially in alphabetical order. It read each SKILL.md and the supported text files shipped with the skill, including 305 reference files. It checked the installed skill name, readable files, evaluation IDs, prompts, expected outputs, and the format of assertions where supplied.

**Result:** 51 PASS, 2 PARTIAL, 502 evaluation cases and 2,957 assertion descriptions. These are installation and fixture checks. Behavioral evaluation of generated answers against the 502 rubrics remains pending. The auditor reads reference files programmatically, so this does not establish a manual review of each reference or execution of its workflow.

Run the audit again with `node scripts/audit-marketing-skills.mjs`. The JSON output includes individual skill results and any failed checks.

## Per-skill results

RUN NOW identifies a fit for the current organic acquisition plan. RUN LATER identifies a workflow to revisit when its prerequisites exist. NOT APPLICABLE refers to the current zero-budget organic scope. These labels express applicability.

| Skill | Applicability | References read | Eval cases | Assertion descriptions | Fixture result |
| --- | --- | ---: | ---: | ---: | --- |
| ab-testing | RUN LATER | 2 | 8 | 47 | PASS |
| ad-creative | NOT APPLICABLE | 11 | 20 | 115 | PASS |
| ads | NOT APPLICABLE | 17 | 19 | 105 | PASS |
| ai-seo | RUN NOW | 17 | 15 | 82 | PARTIAL, rubric only for 10 |
| analytics | RUN NOW | 3 | 8 | 48 | PASS |
| aso | RUN NOW | 5 | 7 | 43 | PASS |
| attribution | RUN NOW | 5 | 9 | 51 | PASS |
| churn-prevention | RUN LATER | 2 | 9 | 54 | PASS |
| co-marketing | RUN LATER | 1 | 7 | 37 | PASS |
| cold-email | NOT APPLICABLE | 13 | 12 | 78 | PASS |
| community-marketing | RUN NOW | 1 | 7 | 42 | PASS |
| competitor-profiling | RUN NOW | 2 | 7 | 37 | PASS |
| competitors | RUN NOW | 2 | 8 | 51 | PASS |
| content-strategy | RUN NOW | 2 | 8 | 47 | PASS |
| conversion-tracking | RUN NOW | 9 | 22 | 97 | PASS |
| copy-editing | RUN NOW | 3 | 9 | 53 | PASS |
| copywriting | RUN NOW | 3 | 10 | 69 | PASS |
| cro | RUN NOW | 3 | 8 | 58 | PASS |
| customer-research | RUN LATER | 2 | 13 | 67 | PASS |
| directory-submissions | RUN NOW | 5 | 9 | 56 | PASS |
| emails | RUN LATER | 4 | 7 | 44 | PASS |
| events | RUN LATER | 4 | 7 | 31 | PASS |
| free-tools | RUN NOW | 2 | 7 | 43 | PASS |
| image | RUN LATER | 1 | 6 | 37 | PASS |
| influencer-marketing | RUN LATER | 4 | 8 | 34 | PASS |
| launch | RUN NOW | 3 | 9 | 58 | PASS |
| lead-magnets | RUN LATER | 5 | 9 | 34 | PARTIAL, rubric only for 7, 8, 9 |
| link-building | RUN NOW | 3 | 6 | 34 | PASS |
| marketing-council | RUN NOW | 13 | 5 | 25 | PASS |
| marketing-ideas | RUN NOW | 2 | 7 | 44 | PASS |
| marketing-loops | RUN LATER | 7 | 10 | 63 | PASS |
| marketing-plan | RUN NOW | 14 | 13 | 76 | PASS |
| marketing-psychology | RUN NOW | 0 | 6 | 35 | PASS |
| offers | RUN NOW | 8 | 2 | 13 | PASS |
| onboarding | RUN NOW | 3 | 7 | 47 | PASS |
| paywalls | RUN LATER | 2 | 7 | 47 | PASS |
| popups | RUN LATER | 0 | 6 | 41 | PASS |
| pricing | RUN NOW | 4 | 9 | 54 | PASS |
| product-marketing | RUN NOW | 1 | 8 | 40 | PASS |
| programmatic-seo | RUN NOW | 2 | 7 | 46 | PASS |
| prospecting | NOT APPLICABLE | 12 | 18 | 133 | PASS |
| public-relations | RUN LATER | 9 | 4 | 30 | PASS |
| referrals | RUN NOW | 7 | 15 | 77 | PASS |
| reverse-engineer-marketing | RUN LATER | 42 | 18 | 93 | PASS |
| revops | NOT APPLICABLE | 6 | 8 | 48 | PASS |
| sales-enablement | NOT APPLICABLE | 6 | 11 | 62 | PASS |
| schema | RUN NOW | 1 | 9 | 50 | PASS |
| seo-audit | RUN NOW | 9 | 13 | 95 | PASS |
| signup | RUN NOW | 0 | 6 | 35 | PASS |
| site-architecture | RUN NOW | 4 | 8 | 44 | PASS |
| sms | NOT APPLICABLE | 4 | 7 | 57 | PASS |
| social | RUN NOW | 11 | 14 | 90 | PASS |
| video | RUN LATER | 4 | 10 | 60 | PASS |

## JobXApply tests

- PASS `node test/seo-verification.js` — 32 checks for crawler policy, sitemap privacy, metadata, and discovery signals. Relevant to seo-audit, schema, ai-seo and site-architecture.
- PASS `node tests/search-distribution.mjs` — 25 canonical routes, unique titles and descriptions, branding, social cards and redirect rules. Relevant to seo-audit, site-architecture and social.
- PASS `node tests/public-page-publishing.mjs` — metadata escaping, response headers and static fallback. Relevant to seo-audit and schema.
- PASS `node tests/discovery-rollout.mjs` — public discovery publishing, HEAD behavior and fallback. Relevant to ai-seo.
- PASS `node scripts/submit-indexnow.js --dry-run` — 25 URLs validated, with zero submissions.

## Follow-up

- **AI SEO and lead magnets:** Four cases supply expected output without an assertion list. Use those expected outputs as qualitative grading rubrics. This is an upstream fixture difference.
- **Analytics, attribution, conversion tracking and signup:** Product-level attribution and signup outcomes require signed-out and signed-in browser fixtures plus analytics event evidence. The package checks establish local fixture integrity only.
- **Campaign, distribution and pricing workflows:** Use verified product behavior and existing funnel data before grading these workflows. Paid campaigns, live sends, changes to checkout and production submissions were outside this audit.

