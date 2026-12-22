/* JobXApply Client-Side Background Remover & Replacer (Zero Server Upload) */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var srcCanvas = $("srcCanvas");
  var outCanvas = $("outCanvas");
  var srcCtx = srcCanvas.getContext("2d", { willReadFrequently: true });
  var outCtx = outCanvas.getContext("2d");

  var state = {
    img: null,
    keyRgb: [255, 255, 255],
    bgFill: "transparent",
    tol: 42,
    feather: 18,
    format: "png",
    kbLimit: 0,
    fileUrl: null
  };

  function kb(n) { return (n / 1024).toFixed(n < 10240 ? 1 : 0) + " KB"; }

  function sampleCorners() {
    var w = srcCanvas.width, h = srcCanvas.height;
    var pts = [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]];
    var r = 0, g = 0, b = 0, n = 0;
    pts.forEach(function (p) {
      var d = srcCtx.getImageData(Math.max(0, p[0]), Math.max(0, p[1]), 1, 1).data;
      r += d[0]; g += d[1]; b += d[2]; n++;
    });
    state.keyRgb = [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
    updateKeyLabel();
  }

  function updateKeyLabel() {
    var hex = "#" + state.keyRgb.map(function (c) { return c.toString(16).padStart(2, "0"); }).join("");
    $("keyColorSwatch").style.background = hex;
    $("keyColorText").textContent = hex.toUpperCase();
  }

  function processImage() {
    if (!state.img) return;
    var w = srcCanvas.width, h = srcCanvas.height;
    outCanvas.width = w;
    outCanvas.height = h;
    var imgData = srcCtx.getImageData(0, 0, w, h);
    var d = imgData.data;
    var kr = state.keyRgb[0], kg = state.keyRgb[1], kbVal = state.keyRgb[2];
    var tol = state.tol * 2.4;
    var soft = Math.max(1, state.feather * 2.2);

    // Optional solid background color
    var fill = null;
    if (state.bgFill !== "transparent") {
      var cHex = state.bgFill.replace("#", "");
      fill = [parseInt(cHex.slice(0, 2), 16), parseInt(cHex.slice(2, 4), 16), parseInt(cHex.slice(4, 6), 16)];
    }

    // Flood-fill mask from edges so white shirts/teeth inside the subject are protected
    var total = w * h;
    var visited = new Uint8Array(total);
    var queue = new Int32Array(total);
    var head = 0, tail = 0;

    function colorDist(idx) {
      var o = idx * 4;
      var dr = d[o] - kr, dg = d[o + 1] - kg, db = d[o + 2] - kbVal;
      return Math.sqrt(dr * dr + dg * dg + db * db);
    }

    function tryPush(x, y) {
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      var idx = y * w + x;
      if (visited[idx]) return;
      if (colorDist(idx) <= tol + soft) {
        visited[idx] = 1;
        queue[tail++] = idx;
      }
    }

    // Seed edges
    for (var x = 0; x < w; x++) { tryPush(x, 0); tryPush(x, h - 1); }
    for (var y = 0; y < h; y++) { tryPush(0, y); tryPush(w - 1, y); }

    while (head < tail) {
      var cur = queue[head++];
      var cx = cur % w, cy = (cur - cx) / w;
      tryPush(cx + 1, cy);
      tryPush(cx - 1, cy);
      tryPush(cx, cy + 1);
      tryPush(cx, cy - 1);
    }

    for (var i = 0; i < total; i++) {
      var o = i * 4;
      if (visited[i]) {
        var dist = colorDist(i);
        var alpha = dist <= tol ? 0 : Math.min(1, (dist - tol) / soft);
        if (fill) {
          d[o] = Math.round(d[o] * alpha + fill[0] * (1 - alpha));
          d[o + 1] = Math.round(d[o + 1] * alpha + fill[1] * (1 - alpha));
          d[o + 2] = Math.round(d[o + 2] * alpha + fill[2] * (1 - alpha));
          d[o + 3] = 255;
        } else {
          d[o + 3] = Math.round(alpha * 255);
        }
      } else if (fill && state.format === "jpeg") {
        d[o + 3] = 255;
      }
    }

    outCtx.putImageData(imgData, 0, 0);
    renderDownload();
  }

  function renderDownload() {
    var mime = state.format === "jpeg" ? "image/jpeg" : "image/png";
    var ext = state.format === "jpeg" ? "jpg" : "png";
    var dl = $("dlBtn");
    var status = $("outStatus");

    var toBlobP = function (q) {
      return new Promise(function (resolve) { outCanvas.toBlob(resolve, mime, q); });
    };

    (async function () {
      var blob = await toBlobP(0.92);
      if (mime === "image/jpeg" && state.kbLimit > 0 && blob.size > state.kbLimit * 1024) {
        var lo = 0.08, hi = 0.92, best = null;
        for (var i = 0; i < 8; i++) {
          var mid = (lo + hi) / 2;
          var b = await toBlobP(mid);
          if (b.size <= state.kbLimit * 1024) { best = b; lo = mid; } else hi = mid;
        }
        if (best) blob = best;
      }
      if (!blob) return;
      if (state.fileUrl) URL.revokeObjectURL(state.fileUrl);
      state.fileUrl = URL.createObjectURL(blob);
      dl.href = state.fileUrl;
      dl.download = "jobxapply-photo-bg." + ext;
      dl.style.pointerEvents = "auto";
      dl.classList.remove("disabled");
      dl.removeAttribute("aria-disabled");
      status.innerHTML = outCanvas.width + "×" + outCanvas.height + " px &bull; <span class='status-ok'>" + kb(blob.size) + " " + ext.toUpperCase() + " ready</span>";
    })();
  }

  function loadFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      $("srcStatus").textContent = "Please choose a valid PNG, JPEG, or WebP image.";
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      $("srcStatus").textContent = "Image must be under 20 MB.";
      return;
    }
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      var maxSide = 1200;
      var scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      var w = Math.max(1, Math.round(img.width * scale));
      var h = Math.max(1, Math.round(img.height * scale));
      srcCanvas.width = w;
      srcCanvas.height = h;
      srcCtx.drawImage(img, 0, 0, w, h);
      state.img = img;
      $("stageWrap").hidden = false;
      $("srcStatus").textContent = w + "×" + h + " px • " + kb(file.size) + " (click image to pick bg color)";
      sampleCorners();
      processImage();
    };
    img.src = url;
  }

  // Click eyedropper on source canvas
  srcCanvas.style.cursor = "crosshair";
  srcCanvas.addEventListener("click", function (e) {
    if (!state.img) return;
    var rect = srcCanvas.getBoundingClientRect();
    var sx = Math.round(((e.clientX - rect.left) / rect.width) * srcCanvas.width);
    var sy = Math.round(((e.clientY - rect.top) / rect.height) * srcCanvas.height);
    var d = srcCtx.getImageData(sx, sy, 1, 1).data;
    state.keyRgb = [d[0], d[1], d[2]];
    updateKeyLabel();
    processImage();
  });

  // Upload & Drag/Drop
  var dz = $("dz"), fi = $("fi");
  dz.addEventListener("click", function () { fi.click(); });
  dz.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fi.click(); } });
  fi.addEventListener("change", function (e) { loadFile(e.target.files[0]); });
  ["dragover", "dragenter"].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add("ov"); }); });
  ["dragleave", "drop"].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove("ov"); }); });
  dz.addEventListener("drop", function (e) { loadFile(e.dataTransfer.files[0]); });

  // Controls
  $("tolRange").addEventListener("input", function (e) {
    state.tol = Number(e.target.value);
    $("tolVal").textContent = state.tol;
    processImage();
  });
  $("featherRange").addEventListener("input", function (e) {
    state.feather = Number(e.target.value);
    $("featherVal").textContent = state.feather;
    processImage();
  });
  $("fmtSel").addEventListener("change", function (e) {
    state.format = e.target.value;
    if (state.format === "jpeg" && state.bgFill === "transparent") {
      state.bgFill = "#FFFFFF";
      document.querySelectorAll(".swatch").forEach(function (s) { s.classList.toggle("active", s.dataset.bg === "#FFFFFF"); });
    }
    processImage();
  });
  $("kbLimit").addEventListener("input", function (e) {
    state.kbLimit = Math.max(0, Number(e.target.value) || 0);
    renderDownload();
  });
  document.querySelectorAll(".swatch").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".swatch").forEach(function (s) { s.classList.remove("active"); });
      btn.classList.add("active");
      state.bgFill = btn.dataset.bg;
      if (state.bgFill === "transparent") {
        state.format = "png";
        $("fmtSel").value = "png";
      }
      processImage();
    });
  });
  $("customBg").addEventListener("input", function (e) {
    document.querySelectorAll(".swatch").forEach(function (s) { s.classList.remove("active"); });
    state.bgFill = e.target.value;
    processImage();
  });
  $("resetSample").addEventListener("click", function () {
    if (!state.img) return;
    sampleCorners();
    processImage();
  });
})();
