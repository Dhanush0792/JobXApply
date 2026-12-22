/* JobXApply Article Interactive Tools — 100% client-side, deterministic, zero API cost */
(function () {
  "use strict";

  // Helper: copy text cleanly
  function copyText(text, btn) {
    if (!navigator.clipboard) {
      var ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (_) {}
      document.body.removeChild(ta);
    } else {
      navigator.clipboard.writeText(text).catch(function () {});
    }
    if (btn) {
      var orig = btn.textContent;
      btn.textContent = "Copied!";
      setTimeout(function () { btn.textContent = orig; }, 1600);
    }
  }

  // Interactive Checklists with live progress bar
  document.querySelectorAll("[data-checklist]").forEach(function (box) {
    var checks = box.querySelectorAll('input[type="checkbox"]');
    var bar = box.querySelector(".progress-fill");
    var label = box.querySelector("[data-progress-label]");
    function update() {
      var done = 0;
      checks.forEach(function (c) {
        c.closest(".chk-item").classList.toggle("done", c.checked);
        if (c.checked) done++;
      });
      var pct = checks.length ? Math.round((done / checks.length) * 100) : 0;
      if (bar) bar.style.width = pct + "%";
      if (label) label.textContent = done + " of " + checks.length + " done (" + pct + "%)";
    }
    checks.forEach(function (c) { c.addEventListener("change", update); });
    update();
  });

  // 1) Layoff Financial Runway & Weekly Application Pace Calculator
  var runwayEl = document.getElementById("tool-runway");
  if (runwayEl) {
    var calcRunway = function () {
      var savings = Math.max(0, Number(document.getElementById("rw-savings").value) || 0);
      var severance = Math.max(0, Number(document.getElementById("rw-sev").value) || 0);
      var burn = Math.max(1, Number(document.getElementById("rw-burn").value) || 1);
      var target = Math.max(1, Number(document.getElementById("rw-target").value) || 15);
      var totalCash = savings + severance;
      var months = totalCash / burn;
      var safeFloor = months * 0.75;
      var appsPerMonth = target * 4;
      var status = months >= 6 ? "Comfortable buffer" : months >= 3 ? "Focused sprint mode" : "Urgent bridge mode";
      var cls = months >= 6 ? "ok" : months >= 3 ? "ind" : "warn";
      document.getElementById("rw-months").textContent = months.toFixed(1) + " mo";
      document.getElementById("rw-months").className = "v " + cls;
      document.getElementById("rw-safe").textContent = safeFloor.toFixed(1) + " mo";
      document.getElementById("rw-apps").textContent = appsPerMonth + "/mo";
      document.getElementById("rw-note").textContent = status + ": With ₹" + totalCash.toLocaleString("en-IN") + " available and ₹" + burn.toLocaleString("en-IN") + "/month essential expenses, aim for " + target + " tailored, high-fit applications per week while reserving 25% of your runway as an emergency cushion.";
    };
    runwayEl.querySelectorAll("input,select").forEach(function (i) { i.addEventListener("input", calcRunway); });
    calcRunway();
  }

  // 2) Career Pivot Transferable Skills Translator
  var pivotEl = document.getElementById("tool-pivot");
  if (pivotEl) {
    var map = {
      "support-to-pm": {
        headline: "Customer Operations Specialist transitioning into Associate Product Manager",
        skills: ["Voice-of-customer synthesis", "Bug triage & sprint prioritization", "Onboarding friction analysis", "Cross-team escalation workflows"],
        proof: "Built a recurring ticket taxonomy from 400+ monthly user queries that surfaced 3 top UX drop-offs for the engineering team.",
        next: "Write a 1-page teardown of an app you use daily, then link it inside your resume Projects section."
      },
      "qa-to-sde": {
        headline: "Test Automation Engineer transitioning into Backend / Full-Stack Developer",
        skills: ["API contract validation (REST/JSON)", "CI/CD pipeline debugging", "Edge-case & failure-mode design", "SQL data verification"],
        proof: "Automated 60+ end-to-end API regression checks, cutting manual release verification time from 6 hours to 35 minutes.",
        next: "Ship one small CRUD API with auth, tests, and a clean README on GitHub so recruiters see production code."
      },
      "ops-to-data": {
        headline: "Operations Analyst transitioning into Data Analyst / Business Intelligence",
        skills: ["KPI definition & variance tracking", "Spreadsheet automation & SQL", "Stakeholder reporting cadence", "Process bottleneck diagnosis"],
        proof: "Consolidated 5 regional Excel trackers into one weekly dashboard, reducing reporting turnaround from 2 days to 4 hours.",
        next: "Publish 2 SQL + Tableau/Power BI case studies using public datasets from your old domain."
      },
      "non-tech-to-ai": {
        headline: "Domain Specialist transitioning into AI Operations / Prompt & Workflow Specialist",
        skills: ["Evaluation rubric design", "Domain edge-case auditing", "Structured documentation & SOPs", "Stakeholder change management"],
        proof: "Created a quality checklist covering 25 recurring error patterns to audit automated drafts before client delivery.",
        next: "Combine domain expertise with practical AI evaluation logs rather than competing only on generic coding tutorials."
      }
    };
    var renderPivot = function () {
      var val = document.getElementById("pv-path").value;
      var d = map[val] || map["support-to-pm"];
      document.getElementById("pv-headline").textContent = d.headline;
      document.getElementById("pv-skills").innerHTML = d.skills.map(function (s) { return "<li><strong>" + s + "</strong></li>"; }).join("");
      document.getElementById("pv-proof").textContent = d.proof;
      document.getElementById("pv-next").textContent = d.next;
    };
    document.getElementById("pv-path").addEventListener("change", renderPivot);
    renderPivot();
  }

  // 3) UG / PG / Masters Decision Helper
  var eduEl = document.getElementById("tool-edu");
  if (eduEl) {
    var calcEdu = function () {
      var stage = document.getElementById("ed-stage").value;
      var goal = document.getElementById("ed-goal").value;
      var budget = document.getElementById("ed-budget").value;
      var title = "", why = "", actions = [];
      if (goal === "govt") {
        title = "Keep fees low & start exam prep alongside UG";
        why = "Most Indian government roles (SSC CGL, IBPS PO, State PSC) require a recognized bachelor's degree. A high-fee postgraduate degree rarely gives extra exam eligibility.";
        actions = ["Finish UG with consistent marks and zero backlogs.", "Start daily quantitative + reasoning practice 12 months before final semester.", "Keep a backup private-sector resume ready using our free Resume Builder."];
      } else if (goal === "ai-research") {
        title = budget === "high" ? "Targeted Master's (M.Tech / MS) with real thesis output" : "GATE-funded M.Tech or 1-year work + part-time specialization";
        why = "Deep ML research, robotics, and chip-design roles often prefer postgraduate depth, published projects, or strong labs.";
        actions = ["Build 2 reproducible open-source projects before applying to any PG program.", "Compare placement median salaries, not highest-package banners.", "Verify alumni outcomes in target companies over the last 24 months."];
      } else if (stage === "ug-final" && goal === "job-fast") {
        title = "Go straight to work (or internship-to-PPO) before any PG";
        why = "In 2026 hiring, 12–18 months of paid project experience usually beats a generic Master's without work history — and lets you fund a future degree later if you actually need one.";
        actions = ["Target internships, GCC analyst roles, and startups alongside campus drives.", "Tailor one clean single-column resume per role family (never send one generic PDF everywhere).", "Review role readiness with the free ATS Checker before applying."];
      } else {
        title = "Gain 1–2 years of signal, then decide on PG/MBA";
        why = "Postgraduate degrees pay off fastest when they solve a specific bottleneck: switching countries, entering regulated fields, or jumping into specialized leadership tracks.";
        actions = ["Write down the exact role title you want after graduation.", "Check 20 live job descriptions to see whether that degree is listed as required or optional.", "Calculate break-even months: (tuition + lost salary) ÷ expected annual pay bump."];
      }
      document.getElementById("ed-title").textContent = title;
      document.getElementById("ed-why").textContent = why;
      document.getElementById("ed-actions").innerHTML = actions.map(function (a) { return "<li>" + a + "</li>"; }).join("");
    };
    eduEl.querySelectorAll("select").forEach(function (s) { s.addEventListener("change", calcEdu); });
    calcEdu();
  }

  // 4) Cover Letter Hook & Opening Builder
  var clEl = document.getElementById("tool-cl");
  if (clEl) {
    var buildCl = function () {
      var persona = document.getElementById("cl-persona").value;
      var role = (document.getElementById("cl-role").value || "Software Engineer").trim();
      var company = (document.getElementById("cl-company").value || "Acme Corp").trim();
      var proof = (document.getElementById("cl-proof").value || "built a REST API with automated tests that reduced manual QA checks by 40%").trim();
      var text = "";
      if (persona === "fresher") {
        text = "Hi Hiring Team at " + company + ",\n\n" +
          "I am applying for the " + role + " role. Even as a recent graduate, I focused on shipping working projects instead of sticking to coursework alone. Most recently, I " + proof + ".\n\n" +
          "What drew me to " + company + " is how clearly this role maps to the fundamentals I have practiced. I would welcome a short conversation about how I can contribute quickly while learning from your team.\n\n" +
          "Best regards,\n[Your Name] | [Portfolio / GitHub / LinkedIn]";
      } else if (persona === "changer") {
        text = "Hi Hiring Team at " + company + ",\n\n" +
          "I am making an intentional move into " + role + " at " + company + " after building transferable problem-solving habits in my previous field. To bridge the technical gap directly, I recently " + proof + ".\n\n" +
          "I bring the calm stakeholder judgment of an experienced professional plus fresh hands-on execution tailored to this role. Happy to walk through the work behind my portfolio anytime.\n\n" +
          "Best regards,\n[Your Name] | [Portfolio / LinkedIn]";
      } else {
        text = "Hi Hiring Team at " + company + ",\n\n" +
          "I noticed " + company + " is hiring a " + role + ". Following a recent team restructuring, I am looking for a high-ownership team where I can ship reliably from week one. In my last role, I " + proof + ".\n\n" +
          "I am available to interview right away and can start without a long notice delay. Thank you for considering my application.\n\n" +
          "Best regards,\n[Your Name] | [Portfolio / LinkedIn]";
      }
      document.getElementById("cl-output").textContent = text;
    };
    clEl.querySelectorAll("input,select").forEach(function (i) { i.addEventListener("input", buildCl); });
    var clCopy = document.getElementById("cl-copy-btn");
    if (clCopy) clCopy.addEventListener("click", function () { copyText(document.getElementById("cl-output").textContent, clCopy); });
    buildCl();
  }

  // 5) AI-Era Private Tech vs Government Exam Track Matcher
  var trEl = document.getElementById("tool-track");
  if (trEl) {
    var calcTrack = function () {
      var pref = document.getElementById("tr-pref").value;
      var risk = document.getElementById("tr-risk").value;
      var hours = Number(document.getElementById("tr-hours").value) || 4;
      var primary = "", split = "", tip = "";
      if (pref === "stability" && risk === "low") {
        primary = "Primary: Government Exams (SSC CGL / IBPS PO)";
        split = "Recommended Split: 80% exam prep · 20% skill backup";
        tip = "With " + hours + " hrs/day, anchor on syllabus mastery and timed mocks. Use a parallel private resume only as a low-stress safety net.";
      } else if (pref === "growth" && risk === "high") {
        primary = "Primary: Private Tech / GCC / AI-Adjacent Roles";
        split = "Recommended Split: 85% portfolio & applications · 15% aptitude";
        tip = "Use your " + hours + " hrs/day to build 2 verifiable portfolio projects, match keywords with the ATS Checker, and apply consistently to product/GCC teams.";
      } else {
        primary = "Hybrid Dual-Track (Smartest hedge in 2026)";
        split = "Recommended Split: 55% private skills & roles · 45% exam mocks";
        tip = "Quantitative aptitude overlaps cleanly with data/analyst interviews. Prepare for one flagship exam cycle (SSC/IBPS) while sending 5–8 targeted private applications each week.";
      }
      document.getElementById("tr-primary").textContent = primary;
      document.getElementById("tr-split").textContent = split;
      document.getElementById("tr-tip").textContent = tip;
    };
    trEl.querySelectorAll("select,input").forEach(function (i) { i.addEventListener("input", calcTrack); });
    calcTrack();
  }

  // 6) Deterministic ATS Resume Bullet Upgrader
  var bulEl = document.getElementById("tool-bullet");
  if (bulEl) {
    var buildBullet = function () {
      var verb = document.getElementById("bl-verb").value;
      var task = (document.getElementById("bl-task").value || "an internal reporting script").trim();
      var tool = (document.getElementById("bl-tool").value || "Python and SQL").trim();
      var impact = (document.getElementById("bl-impact").value || "cut weekly manual work from 4 hours to 25 minutes").trim();
      var weak = "Responsible for " + task + " using " + tool + ".";
      var strong = verb + " " + task + " using " + tool + ", which " + impact + ".";
      document.getElementById("bl-weak").textContent = weak;
      document.getElementById("bl-strong").textContent = strong;
    };
    bulEl.querySelectorAll("input,select").forEach(function (i) { i.addEventListener("input", buildBullet); });
    var blCopy = document.getElementById("bl-copy-btn");
    if (blCopy) blCopy.addEventListener("click", function () { copyText(document.getElementById("bl-strong").textContent, blCopy); });
    buildBullet();
  }
})();
