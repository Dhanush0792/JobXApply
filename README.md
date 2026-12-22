<div align="center">

<img src="frontend/assets/brand/icon-512.png" alt="JobXApply" width="84" height="84" />

# JobXApply

**Apply without repeating yourself.**

A career productivity workspace and desktop browser extension for managing one Career Profile, autofilling supported job application forms, checking ATS keyword alignment, preparing resumes and cover letters, and tracking applications — while keeping every submission under manual user control.

<p>
  <a href="https://jobxapply.netlify.app/"><img src="https://img.shields.io/badge/Website-jobxapply.netlify.app-0A2540?style=flat-square" alt="Website" /></a>
  <a href="https://jobxapply.netlify.app/extension-landing.html"><img src="https://img.shields.io/badge/Extension-v0.2.17-635BFF?style=flat-square" alt="Extension v0.2.17" /></a>
  <a href="https://jobxapply.netlify.app/pricing.html"><img src="https://img.shields.io/badge/Free_Plan-INR_0_Forever-15BE53?style=flat-square" alt="Free Plan" /></a>
  <img src="https://img.shields.io/badge/Microsoft_Edge-In_Review-0078D4?style=flat-square" alt="Microsoft Edge In Review" />
</p>

[Launch App](https://jobxapply.netlify.app/) &nbsp;|&nbsp;
[Extension](https://jobxapply.netlify.app/extension-landing.html) &nbsp;|&nbsp;
[Supported Portals](https://jobxapply.netlify.app/portals.html) &nbsp;|&nbsp;
[ATS Checker](https://jobxapply.netlify.app/ats-checker.html) &nbsp;|&nbsp;
[Pricing](https://jobxapply.netlify.app/pricing.html) &nbsp;|&nbsp;
[Privacy & Terms](https://jobxapply.netlify.app/privacy-terms.html)

<br />

<img src="docs/marketing/edge-store/edge-tile-large-1400x560.png" alt="JobXApply Autofill Overview" width="100%" />

</div>

---

## Why JobXApply

Job seekers lose hours retyping the same contact details, education, employment history, and links across dozens of portals — or risk privacy with opaque automation tools. JobXApply keeps the workflow fast, transparent, and strictly under your control:

- **One profile, every step:** Save your Career Profile once and reuse it across Autofill, Resume Studio, Cover Letter Studio, and ATS Checker.
- **Manual review always:** JobXApply fills supported fields and highlights required items that need attention. It never submits an application automatically.
- **Deterministic engines:** Resume rendering, ATS keyword matching, and cover letter drafting use deterministic rules, taxonomy matching, and LaTeX-derived templates — no fabricated claims and no external LLM dependencies.
- **Free forever core:** Unlimited basic autofill and application tracking at INR 0, with no credit card required.

---

## Product Showcase

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/marketing/edge-store/edge-1-autofill-bar-1280x800.png" alt="Floating autofill bar on a live job application form" />
      <br />
      <sub><strong>Form Detection</strong> — Detects supported application forms with a clean floating pill.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/marketing/edge-store/edge-2-popup-prepare-1280x800.png" alt="JobXApply one-click popup showing detected portal" />
      <br />
      <sub><strong>One-Click Popup</strong> — Confirms connection, portal, and launches preparation.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/marketing/edge-store/edge-3-apply-review-1280x800.png" alt="Side panel Apply and Review step" />
      <br />
      <sub><strong>Apply and Review</strong> — Populates matching fields and flags required items for review.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/marketing/edge-store/edge-4-documents-tracker-1280x800.png" alt="Prepare documents and Application Tracker side panels" />
      <br />
      <sub><strong>Documents and Tracker</strong> — Attach PDFs and record submitted applications.</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/marketing/edge-store/edge-5-profile-sync-1280x800.png" alt="Career Profile sync in the browser extension side panel" width="72%" />
      <br />
      <sub><strong>Synced Career Profile</strong> — Keep profile details consistent across desktop sessions.</sub>
    </td>
  </tr>
</table>

---

## Platform Toolkit

| Tool | Purpose | Link |
| --- | --- | --- |
| **Browser Extension (MV3)** | Autofill supported job forms, attach PDFs, and review fields in a native side panel | [Extension Landing](https://jobxapply.netlify.app/extension-landing.html) |
| **Free ATS Resume Checker** | Compare your resume against a job description to see matched skills and gaps | [ATS Checker](https://jobxapply.netlify.app/ats-checker.html) |
| **Resume Studio** | Structured editing, live preview, single-column templates, and PDF export | [Resume Builder](https://jobxapply.netlify.app/resume-builder-info.html) |
| **Cover Letter Studio** | Build editable, role-specific cover letters from saved profile evidence | [Cover Letters](https://jobxapply.netlify.app/cover-letter-info.html) |
| **Application Tracker** | Track saved, applied, interview, and offer stages with follow-up dates | [Tracker](https://jobxapply.netlify.app/tracker-info.html) |
| **Exam Photo and Signature Resizer** | Resize and compress JPEGs for SSC CGL, IBPS PO, and custom specs on-device (no signup) | [Exam Resizer](https://jobxapply.netlify.app/gov-resizer.html) |
| **Salary Benchmark Guide** | Compare offers against static planning ranges and draft counteroffers | [Salary Guide](https://jobxapply.netlify.app/salary-calculator.html) |

### Career and Exam Guides

- [SSC CGL 2026 Application Guide](https://jobxapply.netlify.app/gov-ssc-cgl.html)
- [IBPS PO 2026 Application Guide](https://jobxapply.netlify.app/gov-ibps-po.html)
- [Software Engineer Career Roadmap](https://jobxapply.netlify.app/roadmap-software-engineer.html)
- [Data Science and ML Career Roadmap](https://jobxapply.netlify.app/roadmap-data-scientist.html)
- [Why ATS Resume Formatting Matters](https://jobxapply.netlify.app/resume-importance.html)
- [Career Blog](https://jobxapply.netlify.app/blog.html)

---

## Supported Job Portals

JobXApply uses explicit, scoped host permissions (`v0.2.17`) rather than unrestricted `<all_urls>` access:

| Category | Portals |
| --- | --- |
| **Job Boards** | LinkedIn (`/jobs` only), Naukri, Wellfound, Indeed, Internshala, Glassdoor, Monster |
| **ATS Platforms** | Greenhouse, Lever, Workday, Ashby, Workable, Recruitee, Teamtailor, Personio, Breezy HR, Jobvite, Oracle Recruiting, SAP SuccessFactors, iCIMS, SmartRecruiters, BambooHR, Rippling, Taleo |

Employer forms change frequently. Always review every autofilled field and confirm attachments before submitting on the employer's site. See the full [Portal Directory](https://jobxapply.netlify.app/portals.html).

---

## Installing the Browser Extension

- **Microsoft Edge Add-ons:** `JobXApply Autofill v0.2.17` is currently in Microsoft certification review (`Store ID: 0RDCKFFRG2ND`).
- **Desktop Sideload (Chrome, Edge, Brave, Opera):**
  1. Download [jobxapply-extension.zip](https://jobxapply.netlify.app/jobxapply-extension.zip) and unzip it to a permanent folder.
  2. Open `chrome://extensions` or `edge://extensions` and enable **Developer mode**.
  3. Click **Load unpacked** and select the unzipped folder.
  4. Sign in at [jobxapply.netlify.app](https://jobxapply.netlify.app/) and click the JobXApply toolbar icon.

---

## Plans

| Feature | Free (INR 0 forever) | Pro (INR 199 / 30 days prepaid) |
| --- | --- | --- |
| Basic form autofill | Unlimited | Unlimited |
| Application Tracker | Unlimited | Unlimited |
| ATS / JD keyword matches | 10 per 30 days | Unlimited |
| Resume PDF exports | 5 manual + 2 tailored per 30 days | Unlimited |
| Cover letter exports | 5 manual + 2 tailored per 30 days | Unlimited |
| Saved resume drafts | 2 | 25 |
| Resume templates | 12 (`F01`, `E01`, `J01-J10`) | All 16 |
| Cover letter templates | 1 (`01`) | All 10 |
| Editable LaTeX (`.tex`) export | No | Yes |
| Auto-renewal | None | None (one-time pass) |

See [Pricing](https://jobxapply.netlify.app/pricing.html) for current availability and limits.

---

## Architecture and Security

| Layer | Technology |
| --- | --- |
| **Frontend** | Static HTML, CSS, and JavaScript on Netlify with strict CSP (no inline scripts, no unsafe-eval), HSTS, and Edge Functions |
| **Backend** | Node.js HTTP API on Render with PostgreSQL persistence, rate limiting, and server-side entitlement checks |
| **Authentication** | Google OAuth via Supabase with JWKS token verification |
| **Extension** | Manifest V3 (`v0.2.17`) with scoped host permissions, local fonts, zero remote code, and zero `eval` |
| **Privacy** | Client-side AES-GCM encryption for optional sensitive fields, Consent Mode v2 analytics with DNT/GPC and PII scrubbing, zero ad tracking |

---

## Links and Contact

- **Website:** [https://jobxapply.netlify.app/](https://jobxapply.netlify.app/)
- **About:** [https://jobxapply.netlify.app/about.html](https://jobxapply.netlify.app/about.html)
- **LinkedIn:** [https://www.linkedin.com/company/jobxapply/](https://www.linkedin.com/company/jobxapply/)
- **Privacy and Terms:** [https://jobxapply.netlify.app/privacy-terms.html](https://jobxapply.netlify.app/privacy-terms.html)
- **LLM Documentation:** [llms.txt](https://jobxapply.netlify.app/llms.txt) &nbsp;|&nbsp; [llms-full.txt](https://jobxapply.netlify.app/llms-full.txt)
- **Support:** [missionhousehq@gmail.com](mailto:missionhousehq@gmail.com)

---

<div align="center">
  <sub>Built under MissionHouse. Free for students, freshers, and job seekers.</sub>
</div>
