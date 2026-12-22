/* JobXApply CGPA <-> Percentage Converter & Resume Text Cleaner (100% Client-Side) */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };

  document.querySelectorAll(".tab-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".tab-btn").forEach(function (b) { b.classList.remove("active"); });
      document.querySelectorAll(".tab-pane").forEach(function (p) { p.classList.remove("active"); });
      btn.classList.add("active");
      $(btn.dataset.tab).classList.add("active");
    });
  });

  /* ================= TAB 1: CGPA <-> Percentage ================= */
  var formulas = {
    cbse: { label: "CGPA × 9.5", toPct: function (c) { return c * 9.5; }, toCgpa: function (p) { return p / 9.5; } },
    ten: { label: "CGPA × 10", toPct: function (c) { return c * 10; }, toCgpa: function (p) { return p / 10; } },
    vtu: { label: "(CGPA − 0.75) × 10", toPct: function (c) { return (c - 0.75) * 10; }, toCgpa: function (p) { return (p / 10) + 0.75; } },
    gtu: { label: "(CGPA − 0.50) × 10", toPct: function (c) { return (c - 0.5) * 10; }, toCgpa: function (p) { return (p / 10) + 0.5; } },
    mu: { label: "7.1 × CGPA + 11", toPct: function (c) { return 7.1 * c + 11; }, toCgpa: function (p) { return (p - 11) / 7.1; } }
  };

  function calcCgpa() {
    var key = $("cg-uni").value;
    var f = formulas[key] || formulas.cbse;
    var val = Math.max(0, Number($("cg-val").value) || 0);
    var mode = $("cg-mode").value;
    $("cg-formula").textContent = f.label;
    if (mode === "to-pct") {
      var clamped = Math.min(10, val);
      var pct = Math.max(0, Math.min(100, f.toPct(clamped)));
      $("cg-out-label").textContent = "Equivalent Percentage";
      $("cg-out").textContent = pct.toFixed(2) + "%";
      $("cg-div").textContent = pct >= 75 ? "First Class with Distinction" : pct >= 60 ? "First Class" : pct >= 50 ? "Second Class" : "Pass";
    } else {
      var pClamped = Math.min(100, val);
      var cg = Math.max(0, Math.min(10, f.toCgpa(pClamped)));
      $("cg-out-label").textContent = "Estimated CGPA (10-pt)";
      $("cg-out").textContent = cg.toFixed(2);
      $("cg-div").textContent = pClamped >= 75 ? "First Class with Distinction" : pClamped >= 60 ? "First Class" : "Verify with official marksheet";
    }
  }
  ["cg-uni", "cg-val", "cg-mode"].forEach(function (id) {
    $(id).addEventListener("input", calcCgpa);
    $(id).addEventListener("change", calcCgpa);
  });
  calcCgpa();

  /* ================= TAB 2: ATS Resume Text Cleaner & Counter ================= */
  function analyzeText() {
    var raw = $("tx-in").value || "";
    var words = raw.trim() ? raw.trim().split(/\s+/).length : 0;
    var chars = raw.length;
    var lines = raw ? raw.split(/\r?\n/).length : 0;
    var smartMatches = (raw.match(/[\u2018\u2019\u201C\u201D\u2013\u2014\u2022\u00A0\u200B-\u200D\uFEFF]/g) || []).length;
    $("tx-words").textContent = words;
    $("tx-chars").textContent = chars;
    $("tx-lines").textContent = lines;
    $("tx-hidden").textContent = smartMatches;
  }

  $("tx-in").addEventListener("input", analyzeText);
  $("tx-clean-btn").addEventListener("click", function () {
    var cleaned = ($("tx-in").value || "")
      .replace(/[\u200B-\u200D\uFEFF]/g, "")
      .replace(/\u00A0/g, " ")
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, "-")
      .replace(/\u2022/g, "- ")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    $("tx-in").value = cleaned;
    analyzeText();
  });
  $("tx-copy-btn").addEventListener("click", function () {
    var btn = $("tx-copy-btn");
    navigator.clipboard.writeText($("tx-in").value || "").catch(function () {});
    btn.textContent = "Copied!";
    setTimeout(function () { btn.textContent = "Copy Clean Text"; }, 1500);
  });
  analyzeText();
})();
