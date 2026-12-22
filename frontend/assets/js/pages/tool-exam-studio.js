/* JobXApply Exam Photo Name/Date Stamp & Signature Clean-Up Studio (100% Client-Side) */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var kb = function (n) { return (n / 1024).toFixed(n < 10240 ? 1 : 0) + " KB"; };

  document.querySelectorAll(".tab-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".tab-btn").forEach(function (b) { b.classList.remove("active"); });
      document.querySelectorAll(".tab-pane").forEach(function (p) { p.classList.remove("active"); });
      btn.classList.add("active");
      $(btn.dataset.tab).classList.add("active");
    });
  });

  /* ================= TAB 1: Name & Date on Passport Photo ================= */
  var ndImg = null, ndUrl = null;
  var ndCanvas = $("nd-canvas"), ndCtx = ndCanvas.getContext("2d");

  function drawNameDate() {
    if (!ndImg) return;
    var w = 400, h = 500;
    var bandPct = Number($("nd-band").value) || 20;
    var bandH = Math.round(h * (bandPct / 100));
    var photoH = h - bandH;
    ndCanvas.width = w; ndCanvas.height = h;
    ndCtx.fillStyle = "#FFFFFF";
    ndCtx.fillRect(0, 0, w, h);

    // Center-crop image into top photo area
    var imgRatio = ndImg.width / ndImg.height;
    var boxRatio = w / photoH;
    var sx = 0, sy = 0, sw = ndImg.width, sh = ndImg.height;
    if (imgRatio > boxRatio) {
      sw = ndImg.height * boxRatio;
      sx = (ndImg.width - sw) / 2;
    } else {
      sh = ndImg.width / boxRatio;
      sy = (ndImg.height - sh) / 2;
    }
    ndCtx.drawImage(ndImg, sx, sy, sw, sh, 0, 0, w, photoH);

    // Crisp bottom white label band
    ndCtx.fillStyle = "#FFFFFF";
    ndCtx.fillRect(0, photoH, w, bandH);
    ndCtx.strokeStyle = "#CBD5E1";
    ndCtx.lineWidth = 1;
    ndCtx.beginPath(); ndCtx.moveTo(0, photoH); ndCtx.lineTo(w, photoH); ndCtx.stroke();

    var name = ($("nd-name").value || "YOUR FULL NAME").trim().toUpperCase();
    var dateRaw = ($("nd-date").value || "").trim();
    ndCtx.fillStyle = "#000000";
    ndCtx.textAlign = "center";
    ndCtx.textBaseline = "middle";
    var fontSize = Math.max(14, Math.min(24, Math.round(w / Math.max(14, name.length * 0.72))));
    ndCtx.font = "700 " + fontSize + "px Arial, sans-serif";
    if (dateRaw) {
      ndCtx.fillText(name, w / 2, photoH + bandH * 0.34);
      ndCtx.font = "600 18px Arial, sans-serif";
      ndCtx.fillText("DOP: " + dateRaw, w / 2, photoH + bandH * 0.72);
    } else {
      ndCtx.fillText(name, w / 2, photoH + bandH * 0.5);
    }

    var lim = Math.max(10, Number($("nd-kb").value) || 50) * 1024;
    var toBlob = function (q) { return new Promise(function (r) { ndCanvas.toBlob(r, "image/jpeg", q); }); };
    (async function () {
      var b = await toBlob(0.92);
      if (b.size > lim) {
        var lo = 0.1, hi = 0.92, best = null;
        for (var i = 0; i < 8; i++) {
          var m = (lo + hi) / 2;
          var x = await toBlob(m);
          if (x.size <= lim) { best = x; lo = m; } else hi = m;
        }
        if (best) b = best;
      }
      if (ndUrl) URL.revokeObjectURL(ndUrl);
      ndUrl = URL.createObjectURL(b);
      var dl = $("nd-dl");
      dl.href = ndUrl;
      dl.download = "exam-photo-name-date.jpg";
      dl.hidden = false;
      $("nd-status").innerHTML = w + "×" + h + " px &bull; <span class='status-ok'>" + kb(b.size) + " JPEG ready</span>";
    })();
  }

  function loadNd(file) {
    if (!file || !file.type.startsWith("image/")) return;
    var u = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(u);
      ndImg = img;
      $("nd-stage").hidden = false;
      drawNameDate();
    };
    img.src = u;
  }

  $("nd-dz").addEventListener("click", function () { $("nd-fi").click(); });
  $("nd-fi").addEventListener("change", function (e) { loadNd(e.target.files[0]); });
  ["dragover", "dragenter"].forEach(function (ev) { $("nd-dz").addEventListener(ev, function (e) { e.preventDefault(); $("nd-dz").classList.add("ov"); }); });
  ["dragleave", "drop"].forEach(function (ev) { $("nd-dz").addEventListener(ev, function (e) { e.preventDefault(); $("nd-dz").classList.remove("ov"); }); });
  $("nd-dz").addEventListener("drop", function (e) { loadNd(e.dataTransfer.files[0]); });
  ["nd-name", "nd-date", "nd-band", "nd-kb"].forEach(function (id) {
    $(id).addEventListener("input", drawNameDate);
  });

  // Set default today date
  var now = new Date();
  $("nd-date").value = String(now.getDate()).padStart(2, "0") + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + now.getFullYear();

  /* ================= TAB 2: Signature Clean-Up & Paper Whitener ================= */
  var sgImg = null, sgUrl = null;
  var sgCanvas = $("sg-canvas"), sgCtx = sgCanvas.getContext("2d", { willReadFrequently: true });

  function drawSig() {
    if (!sgImg) return;
    var maxW = 720;
    var scale = Math.min(1, maxW / sgImg.width);
    var w = Math.round(sgImg.width * scale), h = Math.round(sgImg.height * scale);
    sgCanvas.width = w; sgCanvas.height = h;
    sgCtx.drawImage(sgImg, 0, 0, w, h);

    var thresh = Number($("sg-thresh").value) || 145;
    $("sg-thresh-val").textContent = thresh;
    var ink = $("sg-ink").value === "blue" ? [14, 56, 168] : [12, 16, 24];
    var imgData = sgCtx.getImageData(0, 0, w, h);
    var d = imgData.data;

    for (var i = 0; i < d.length; i += 4) {
      var lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      if (lum > thresh) {
        d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = 255;
      } else {
        var strength = Math.min(1, (thresh - lum) / 65);
        d[i] = Math.round(ink[0] * strength + 255 * (1 - strength));
        d[i + 1] = Math.round(ink[1] * strength + 255 * (1 - strength));
        d[i + 2] = Math.round(ink[2] * strength + 255 * (1 - strength));
        d[i + 3] = 255;
      }
    }
    sgCtx.putImageData(imgData, 0, 0);

    var lim = Math.max(5, Number($("sg-kb").value) || 20) * 1024;
    var toBlob = function (q) { return new Promise(function (r) { sgCanvas.toBlob(r, "image/jpeg", q); }); };
    (async function () {
      var b = await toBlob(0.9);
      if (b.size > lim) {
        var lo = 0.08, hi = 0.9, best = null;
        for (var j = 0; j < 8; j++) {
          var m = (lo + hi) / 2;
          var x = await toBlob(m);
          if (x.size <= lim) { best = x; lo = m; } else hi = m;
        }
        if (best) b = best;
      }
      if (sgUrl) URL.revokeObjectURL(sgUrl);
      sgUrl = URL.createObjectURL(b);
      var dl = $("sg-dl");
      dl.href = sgUrl;
      dl.download = "clean-signature.jpg";
      dl.hidden = false;
      $("sg-status").innerHTML = w + "×" + h + " px &bull; <span class='status-ok'>" + kb(b.size) + " JPEG ready</span>";
    })();
  }

  function loadSg(file) {
    if (!file || !file.type.startsWith("image/")) return;
    var u = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(u);
      sgImg = img;
      $("sg-stage").hidden = false;
      drawSig();
    };
    img.src = u;
  }

  $("sg-dz").addEventListener("click", function () { $("sg-fi").click(); });
  $("sg-fi").addEventListener("change", function (e) { loadSg(e.target.files[0]); });
  ["dragover", "dragenter"].forEach(function (ev) { $("sg-dz").addEventListener(ev, function (e) { e.preventDefault(); $("sg-dz").classList.add("ov"); }); });
  ["dragleave", "drop"].forEach(function (ev) { $("sg-dz").addEventListener(ev, function (e) { e.preventDefault(); $("sg-dz").classList.remove("ov"); }); });
  $("sg-dz").addEventListener("drop", function (e) { loadSg(e.dataTransfer.files[0]); });
  ["sg-thresh", "sg-ink", "sg-kb"].forEach(function (id) {
    $(id).addEventListener("input", drawSig);
    $(id).addEventListener("change", drawSig);
  });
})();
