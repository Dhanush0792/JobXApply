# Microsoft Edge Add-ons launch campaign

**Status: held for engineering verification and certification.** Use the current release report to check native renewal, account isolation, signed ID and real portal acceptance. Activate launch messaging once the approved listing is publicly reachable and a fresh install passes the install-to-first-assistance flow.

## Listing draft

**Name:** JobXApply Autofill  
**Search language:** job application autofill, career profile, Workday form autofill, Greenhouse application fields.

> Reuse your saved career profile when you fill supported job application forms. Open JobXApply, review which fields it filled, and complete anything the page still needs. You stay in charge of reviewing and submitting each application.

Capture real supported behavior with fictional data. Screenshot captions: “Choose a saved career profile”, “Fill supported fields”, “Review what was filled”, “Complete the remaining fields yourself”. Verify platform references against the accepted release.

## Permission justification review

| Declared item | Draft justification or gate |
|---|---|
| storage | Keeps extension preferences and profile state used during autofill. Confirm exact persisted fields before filing. |
| activeTab and scripting | Explain user-triggered interaction with the active application form after engineering maps exact call sites. |
| tabs | Document the specific tab operations used for website connection and renewal. |
| sidePanel | Displays the extension workflow alongside the application page. |
| contextMenus | Confirm the actual user-facing menu action from the final package. |
| all-site access and content scripts | Show why broad reach is necessary and whether access can be narrowed. Review actual injection and activation behavior before filing. |

Microsoft’s flow covers the ZIP, availability, properties, privacy, localized store details and certification notes. Include a privacy policy and justify each permission against the shipped build. Provide reproducible test instructions and safe test data. [Publish an Edge extension](https://learn.microsoft.com/microsoft-edge/extensions/publish/publish-extension) · [Developer policies](https://learn.microsoft.com/en-us/legal/microsoft-edge/extensions/developer-policies)

**Announcement draft, release day only:** “JobXApply Autofill is available for Microsoft Edge. It fills supported application fields from your saved profile and leaves time for the important part: checking every answer before you submit. Try one application and tell us which field you had to correct.” Add the verified store URL and a setup link. On the website, switch to an accurately labeled official install CTA only after the public listing and clean install checks pass. Track store-referred visits, verified pairing and the first successful assistance separately.

