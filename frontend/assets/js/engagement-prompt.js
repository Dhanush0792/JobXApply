/* JobXApply Zero-Storage, No-Login Tailored Feedback & Invite Prompt
   - Never blocks reading or tool usage.
   - Stores nothing in localStorage/cookies/profile about the user's files or inputs.
   - Appears only after real value (download, PDF build, copy, or reading past 55%).
   - Sends optional feedback / email update requests through existing anonymous POST /api/feedback. */
(function () {
  "use strict";

  var API_BASE = (location.hostname === "localhost" || location.hostname === "127.0.0.1")
    ? "http://localhost:3000"
    : "https://jobxapply-backend.onrender.com";

  var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();

  var CONFIGS = {
    "tool-bg-remover.html": {
      kind: "tool",
      label: "Background Remover",
      badge: "100% private • nothing uploaded",
      title: "Did your photo turn out clean?",
      msg: "Your photo never left your browser. Want free autofill for job portals and an ATS checker when you're ready to apply?",
      ctaLabel: "Try Free ATS Checker",
      ctaHref: "ats-checker.html",
      signupLabel: "Free Account (₹0)",
      triggers: ["#dlBtn"]
    },
    "tool-doc-resizer.html": {
      kind: "tool",
      label: "Document Resizer & PDF Builder",
      badge: "Zero upload • safe for IDs",
      title: "Got your document under the KB limit?",
      msg: "Everything was compressed locally on your device. Preparing applications next? Check your resume keywords free.",
      ctaLabel: "Check Resume vs JD",
      ctaHref: "ats-checker.html",
      signupLabel: "Save Profile Free",
      triggers: ["#dc-dl", "#pdf-build-btn"]
    },
    "tool-exam-studio.html": {
      kind: "tool",
      label: "Exam Photo & Signature Studio",
      badge: "SSC / IBPS / UPSC helper",
      title: "Saved you a trip to the cyber café?",
      msg: "Tell us if this worked on your exam portal, or drop your email if you want alerts when we add more free India exam tools.",
      ctaLabel: "Open Photo Resizer",
      ctaHref: "gov-resizer.html",
      signupLabel: "Free Account (₹0)",
      triggers: ["#nd-dl", "#sg-dl"]
    },
    "tool-cgpa-converter.html": {
      kind: "tool",
      label: "CGPA Converter & Text Cleaner",
      badge: "Student utility pack",
      title: "Form numbers sorted?",
      msg: "If your university uses a different formula, tell us below so we can add it! Also try our free ATS checker before applying.",
      ctaLabel: "Run Free ATS Check",
      ctaHref: "ats-checker.html",
      signupLabel: "Free Account (₹0)",
      triggers: ["#tx-clean-btn", "#tx-copy-btn"]
    },
    "gov-resizer.html": {
      kind: "tool",
      label: "Exam Photo & Sign Resizer",
      badge: "Zero upload • ₹0 forever",
      title: "Did that pass your portal upload?",
      msg: "No signup needed to resize files. If you want one free place to track exam & job applications, JobXApply is free forever.",
      ctaLabel: "Try Doc Compressor",
      ctaHref: "tool-doc-resizer.html",
      signupLabel: "Create Free Account",
      triggers: ["#dl"]
    },
    "blog-2026-layoffs-recovery-playbook.html": {
      kind: "article",
      label: "2026 Layoff Recovery Playbook",
      badge: "Free reader • no login",
      title: "Hope this gave you a calmer next step.",
      msg: "Restarting is heavy enough without retyping Workday forms. Get free ATS checks & application tracking whenever you're ready.",
      ctaLabel: "Open ATS Checker",
      ctaHref: "ats-checker.html",
      signupLabel: "Start Free (₹0)"
    },
    "blog-career-change-roadmap.html": {
      kind: "article",
      label: "Career Change Roadmap",
      badge: "Free reader • no login",
      title: "Planning a career shift?",
      msg: "Test your updated resume against real job descriptions to see which transferable keywords are already coming through.",
      ctaLabel: "Check Resume Match",
      ctaHref: "ats-checker.html",
      signupLabel: "Start Free (₹0)"
    },
    "blog-ug-pg-masters-career-guide.html": {
      kind: "article",
      label: "UG / PG / Masters Guide",
      badge: "Free reader • no login",
      title: "Was this honest enough to help?",
      msg: "Tell us what degree or exam you're weighing — or subscribe for new zero-fluff student & fresher guides.",
      ctaLabel: "CGPA Converter",
      ctaHref: "tool-cgpa-converter.html",
      signupLabel: "Start Free (₹0)"
    },
    "blog-cover-letter-that-gets-replies.html": {
      kind: "article",
      label: "Cover Letter Guide",
      badge: "Free reader • no login",
      title: "Ready to pair your note with a clean PDF?",
      msg: "Check your cover letter feedback or open the free Cover Letter Studio to format clean PDFs with zero AI fluff.",
      ctaLabel: "Cover Letter Studio",
      ctaHref: "cover-letter-info.html",
      signupLabel: "Start Free (₹0)",
      triggers: ["#cl-copy-btn"]
    },
    "blog-ai-jobs-and-govt-exams-2026.html": {
      kind: "article",
      label: "AI Jobs vs Govt Exams Guide",
      badge: "Free reader • no login",
      title: "Running a dual-track prep plan?",
      msg: "Keep our free exam photo resizer, signature cleaner, and ATS checker bookmarked — or get updates when new exam guides drop.",
      ctaLabel: "Exam Photo Studio",
      ctaHref: "tool-exam-studio.html",
      signupLabel: "Start Free (₹0)"
    },
    "blog-ai-ats-screening-truth.html": {
      kind: "article",
      label: "AI & ATS Screening Truth",
      badge: "Free reader • no login",
      title: "Want to see what a parser finds in your PDF?",
      msg: "Run a free advisory check against any real job description — no credit card, no signup required to read our guides.",
      ctaLabel: "Run Free ATS Check",
      ctaHref: "ats-checker.html",
      signupLabel: "Start Free (₹0)",
      triggers: ["#bl-copy-btn"]
    }
  };

  var cfg = CONFIGS[page];
  if (!cfg) return;

  var shown = false;
  var dismissed = false;
  var host = null;

  function injectStyles() {
    if (document.getElementById("jx-eng-css")) return;
    var st = document.createElement("style");
    st.id = "jx-eng-css";
    st.textContent =
      ".jx-eng{position:fixed;right:20px;bottom:20px;z-index:90;width:min(380px,calc(100vw - 24px));background:#fff;border:1px solid #E3E8EE;border-top:3px solid #635BFF;border-radius:18px;box-shadow:0 24px 60px -24px rgba(10,37,64,.38);padding:18px 18px 16px;font:400 14px/1.5 'Geist',system-ui,-apple-system,sans-serif;color:#0A2540;transform:translateY(24px);opacity:0;transition:transform .3s cubic-bezier(.2,1,.2,1),opacity .25s;}" +
      ".jx-eng.in{transform:translateY(0);opacity:1}" +
      ".jx-eng-x{position:absolute;top:10px;right:10px;width:28px;height:28px;border:0;background:transparent;border-radius:50%;cursor:pointer;font-size:18px;color:#5C6E82;line-height:1}.jx-eng-x:hover{background:#F6F9FC;color:#0A2540}" +
      ".jx-eng-badge{font:600 10.5px/1.2 'Geist Mono',ui-monospace,monospace;text-transform:uppercase;letter-spacing:.05em;color:#635BFF;margin-bottom:6px;padding-right:26px}" +
      ".jx-eng-title{font-weight:600;font-size:16px;letter-spacing:-.015em;margin:0 0 4px;padding-right:22px;color:#0A2540}" +
      ".jx-eng-msg{margin:0 0 12px;color:#33465C;font-size:13.5px}" +
      ".jx-eng-votes{display:flex;gap:8px;margin-bottom:10px}" +
      ".jx-eng-vbtn{flex:1;height:34px;border:1px solid #E3E8EE;background:#F6F9FC;border-radius:10px;font-size:13px;font-weight:500;cursor:pointer;color:#0A2540}.jx-eng-vbtn:hover,.jx-eng-vbtn.on{border-color:#635BFF;background:#F4F2FF;color:#635BFF}" +
      ".jx-eng-tabs{display:flex;gap:12px;margin:6px 0 10px;font-size:12.5px}" +
      ".jx-eng-link{background:none;border:0;padding:0;color:#635BFF;font-weight:500;cursor:pointer;text-decoration:underline;font-size:12.5px}" +
      ".jx-eng-form{display:none;flex-direction:column;gap:8px;margin-bottom:10px}.jx-eng-form.on{display:flex}" +
      ".jx-eng-form input[type='email'],.jx-eng-form textarea{width:100%;border:1px solid #CBD5E1;border-radius:9px;padding:8px 10px;font-size:13px;font-family:inherit;color:#0A2540}" +
      ".jx-eng-form textarea{resize:vertical;min-height:58px}" +
      ".jx-eng-opt{display:flex;align-items:flex-start;gap:6px;font-size:11.5px;color:#5C6E82;line-height:1.35}" +
      ".jx-eng-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}" +
      ".jx-eng-btn{flex:1;min-width:120px;height:34px;padding:0 12px;border-radius:99px;font-size:12.5px;font-weight:500;display:inline-flex;align-items:center;justify-content:center;text-decoration:none !important;border:0;cursor:pointer}" +
      ".jx-eng-btn.p{background:#635BFF;color:#fff !important}.jx-eng-btn.p:hover{background:#5249F0}" +
      ".jx-eng-btn.g{background:#fff;color:#0A2540 !important;border:1px solid #E3E8EE}.jx-eng-btn.g:hover{background:#F6F9FC}" +
      ".jx-eng-note{font-size:12px;color:#0E8A3B;font-weight:500;margin-top:6px;display:none}.jx-eng-note.err{color:#BE123C}" +
      "@media(max-width:520px){.jx-eng{right:12px;bottom:12px;width:calc(100vw - 24px)}}";
    document.head.appendChild(st);
  }

  async function sendAnonymousFeedback(category, subject, message) {
    var res = await fetch(API_BASE + "/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category: category, subject: subject, message: message })
    });
    if (!res.ok) throw new Error("Request failed");
    return res.json();
  }

  function showPrompt() {
    if (shown || dismissed) return;
    shown = true;
    injectStyles();

    host = document.createElement("aside");
    host.className = "jx-eng";
    host.setAttribute("role", "dialog");
    host.setAttribute("aria-label", "Quick feedback and updates");
    host.innerHTML =
      '<button type="button" class="jx-eng-x" aria-label="Close">&times;</button>' +
      '<div class="jx-eng-badge">' + cfg.badge + '</div>' +
      '<h3 class="jx-eng-title">' + cfg.title + '</h3>' +
      '<p class="jx-eng-msg">' + cfg.msg + '</p>' +
      '<div class="jx-eng-votes">' +
      '  <button type="button" class="jx-eng-vbtn" data-vote="helpful">👍 Helpful</button>' +
      '  <button type="button" class="jx-eng-vbtn" data-vote="needs_work">👎 Needs work</button>' +
      '</div>' +
      '<div class="jx-eng-tabs">' +
      '  <button type="button" class="jx-eng-link" data-open="fb">Send quick note</button>' +
      '  <button type="button" class="jx-eng-link" data-open="em">Get free updates by email</button>' +
      '</div>' +
      '<form class="jx-eng-form" data-form="fb">' +
      '  <textarea placeholder="What worked or what should we add next?" required minlength="5"></textarea>' +
      '  <button type="submit" class="jx-eng-btn p">Send Anonymous Feedback</button>' +
      '</form>' +
      '<form class="jx-eng-form" data-form="em">' +
      '  <input type="email" placeholder="you@example.com" required>' +
      '  <label class="jx-eng-opt"><input type="checkbox" required> Send me occasional free tools &amp; career guides. No spam.</label>' +
      '  <button type="submit" class="jx-eng-btn p">Request Email Updates</button>' +
      '</form>' +
      '<div class="jx-eng-note"></div>' +
      '<div class="jx-eng-actions">' +
      '  <a class="jx-eng-btn p" href="' + cfg.ctaHref + '">' + cfg.ctaLabel + '</a>' +
      '  <a class="jx-eng-btn g" href="auth.html">' + cfg.signupLabel + '</a>' +
      '</div>';

    document.body.appendChild(host);
    requestAnimationFrame(function () { host.classList.add("in"); });

    var note = host.querySelector(".jx-eng-note");
    var setNote = function (txt, isErr) {
      note.textContent = txt;
      note.className = "jx-eng-note" + (isErr ? " err" : "");
      note.style.display = "block";
    };

    host.querySelector(".jx-eng-x").addEventListener("click", function () {
      dismissed = true;
      host.classList.remove("in");
      setTimeout(function () { if (host && host.parentNode) host.parentNode.removeChild(host); }, 260);
    });

    var currentVote = "";
    host.querySelectorAll("[data-vote]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        currentVote = btn.dataset.vote;
        host.querySelectorAll("[data-vote]").forEach(function (b) { b.classList.toggle("on", b === btn); });
        if (currentVote === "needs_work") {
          host.querySelector("[data-form='fb']").classList.add("on");
          host.querySelector("[data-form='em']").classList.remove("on");
          setNote("Thanks! Tell us what to fix below.", false);
        } else {
          sendAnonymousFeedback("ui_ux", "Helpful: " + cfg.label, "Quick vote: helpful on " + page)
            .then(function () { setNote("Thanks for the vote! Zero personal data was stored.", false); })
            .catch(function () { setNote("Thanks for the vote!", false); });
        }
      });
    });

    host.querySelectorAll("[data-open]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = btn.dataset.open;
        host.querySelectorAll("[data-form]").forEach(function (f) {
          f.classList.toggle("on", f.dataset.form === target);
        });
      });
    });

    host.querySelector("[data-form='fb']").addEventListener("submit", function (e) {
      e.preventDefault();
      var ta = e.target.querySelector("textarea");
      var val = ta.value.trim();
      if (val.length < 5) return;
      var submitBtn = e.target.querySelector("button");
      submitBtn.disabled = true;
      sendAnonymousFeedback(
        currentVote === "needs_work" ? "bug" : "feature_request",
        "Feedback: " + cfg.label,
        "Page: " + page + "\nVote: " + (currentVote || "note_only") + "\n\n" + val
      ).then(function () {
        ta.value = "";
        e.target.classList.remove("on");
        setNote("Sent! Thanks for helping us improve this free tool.", false);
      }).catch(function () {
        setNote("Could not reach the server right now. Try the Contact page anytime.", true);
      }).finally(function () { submitBtn.disabled = false; });
    });

    host.querySelector("[data-form='em']").addEventListener("submit", function (e) {
      e.preventDefault();
      var em = e.target.querySelector("input[type='email']").value.trim();
      if (!em) return;
      var submitBtn = e.target.querySelector("button");
      submitBtn.disabled = true;
      sendAnonymousFeedback(
        "feature_request",
        "Email updates opt-in: " + cfg.label,
        "Opt-in email: " + em + "\nSource page: " + page + "\nExplicit consent checkbox checked."
      ).then(function () {
        e.target.classList.remove("on");
        setNote("Got it! We logged your email update request.", false);
      }).catch(function () {
        setNote("Could not save right now. You can also sign in free with Google anytime.", true);
      }).finally(function () { submitBtn.disabled = false; });
    });
  }

  // Trigger 1: Clicking a value-action button (Download / Build PDF / Copy)
  if (cfg.triggers && cfg.triggers.length) {
    cfg.triggers.forEach(function (sel) {
      document.addEventListener("click", function (e) {
        if (e.target && e.target.closest && e.target.closest(sel)) {
          setTimeout(showPrompt, 1200);
        }
      });
    });
  }

  // Trigger 2: Reading past 55% of an article
  if (cfg.kind === "article") {
    var onScroll = function () {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      if (h > 200 && (window.scrollY / h) >= 0.55) {
        window.removeEventListener("scroll", onScroll);
        showPrompt();
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  // Trigger 3: Soft fallback on tools after user interacts with an input for 14s
  if (cfg.kind === "tool") {
    var interacted = false;
    var mark = function () {
      if (interacted) return;
      interacted = true;
      setTimeout(showPrompt, 14000);
    };
    document.addEventListener("change", mark, { once: true });
    document.addEventListener("input", mark, { once: true });
  }
})();
