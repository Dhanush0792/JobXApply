/* JobXApply Document Compressor & Zero-Dependency Multi-Image PDF Builder (100% Client-Side) */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var kb = function (n) { return (n / 1024).toFixed(n < 10240 ? 1 : 0) + " KB"; };

  // Tabs
  document.querySelectorAll(".tab-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".tab-btn").forEach(function (b) { b.classList.remove("active"); });
      document.querySelectorAll(".tab-pane").forEach(function (p) { p.classList.remove("active"); });
      btn.classList.add("active");
      $(btn.dataset.tab).classList.add("active");
    });
  });

  /* ================= TAB 1: Document / Scan Compressor ================= */
  var docFile = null, docUrl = null, docOutUrl = null;
  var dCanvas = document.createElement("canvas");
  var dCtx = dCanvas.getContext("2d");

  async function compressDoc() {
    if (!docFile) return;
    var bm = await createImageBitmap(docFile);
    var maxW = Math.max(200, Number($("dc-maxw").value) || bm.width);
    var scale = Math.min(1, maxW / bm.width);
    var w = Math.round(bm.width * scale);
    var h = Math.round(bm.height * scale);
    dCanvas.width = w; dCanvas.height = h;
    dCtx.fillStyle = "#FFFFFF";
    dCtx.fillRect(0, 0, w, h);
    if ($("dc-gray").checked) {
      dCtx.filter = "grayscale(100%) contrast(112%)";
    } else {
      dCtx.filter = "none";
    }
    dCtx.drawImage(bm, 0, 0, w, h);
    dCtx.filter = "none";

    var lim = Math.max(10, Number($("dc-kb").value) || 200) * 1024;
    var toBlob = function (q) { return new Promise(function (r) { dCanvas.toBlob(r, "image/jpeg", q); }); };
    var blob = await toBlob(0.92);
    if (blob.size > lim) {
      var lo = 0.08, hi = 0.92, best = null;
      for (var i = 0; i < 8; i++) {
        var m = (lo + hi) / 2;
        var b = await toBlob(m);
        if (b.size <= lim) { best = b; lo = m; } else hi = m;
      }
      blob = best || await toBlob(0.08);
    }

    if (docOutUrl) URL.revokeObjectURL(docOutUrl);
    docOutUrl = URL.createObjectURL(blob);
    $("dc-out-img").src = docOutUrl;
    $("dc-stage").hidden = false;
    var ratio = Math.max(0, Math.round((1 - blob.size / docFile.size) * 100));
    var under = blob.size <= lim;
    $("dc-out-status").innerHTML = w + "×" + h + " px &bull; <span class='" + (under ? "status-ok" : "status-warn") + "'>" + kb(blob.size) + (ratio > 0 ? " (−" + ratio + "%)" : "") + "</span>" + (under ? " ✓ Under limit" : " — lower Max Width");
    var dl = $("dc-dl");
    dl.href = docOutUrl;
    dl.download = (docFile.name.replace(/\.[^.]+$/, "") || "document") + "-compressed.jpg";
    dl.hidden = false;
  }

  function loadDocFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      $("dc-orig-status").textContent = "Please upload a PNG, JPEG, or WebP scan/photo.";
      return;
    }
    docFile = file;
    if (docUrl) URL.revokeObjectURL(docUrl);
    docUrl = URL.createObjectURL(file);
    $("dc-orig-img").src = docUrl;
    $("dc-orig-status").textContent = "Original • " + kb(file.size);
    compressDoc();
  }

  var dz1 = $("dc-dz"), fi1 = $("dc-fi");
  dz1.addEventListener("click", function () { fi1.click(); });
  fi1.addEventListener("change", function (e) { loadDocFile(e.target.files[0]); });
  ["dragover", "dragenter"].forEach(function (ev) { dz1.addEventListener(ev, function (e) { e.preventDefault(); dz1.classList.add("ov"); }); });
  ["dragleave", "drop"].forEach(function (ev) { dz1.addEventListener(ev, function (e) { e.preventDefault(); dz1.classList.remove("ov"); }); });
  dz1.addEventListener("drop", function (e) { loadDocFile(e.dataTransfer.files[0]); });

  document.querySelectorAll("[data-dc-preset]").forEach(function (chip) {
    chip.addEventListener("click", function () {
      document.querySelectorAll("[data-dc-preset]").forEach(function (c) { c.classList.remove("active"); });
      chip.classList.add("active");
      $("dc-kb").value = chip.dataset.kb;
      $("dc-maxw").value = chip.dataset.maxw;
      compressDoc();
    });
  });
  ["dc-kb", "dc-maxw", "dc-gray"].forEach(function (id) {
    $(id).addEventListener("input", compressDoc);
    $(id).addEventListener("change", compressDoc);
  });

  /* ================= TAB 2: Multi-Image → PDF Builder (Pure Vanilla JS) ================= */
  var pages = []; // [{name, url, file}]

  function renderPageList() {
    var list = $("pdf-list");
    list.innerHTML = "";
    pages.forEach(function (p, idx) {
      var card = document.createElement("div");
      card.className = "page-card";
      card.innerHTML = "<img src='" + p.url + "' alt='Page " + (idx + 1) + "'>" +
        "<div class='pname'>" + (idx + 1) + ". " + p.name.replace(/</g, "&lt;") + "</div>" +
        "<div class='pacts'>" +
        "<button type='button' class='chip-btn' data-mv='-1' " + (idx === 0 ? "disabled" : "") + ">&larr;</button>" +
        "<button type='button' class='chip-btn' data-mv='1' " + (idx === pages.length - 1 ? "disabled" : "") + ">&rarr;</button>" +
        "<button type='button' class='chip-btn' data-rm='1'>&times;</button>" +
        "</div>";
      card.querySelectorAll("[data-mv]").forEach(function (b) {
        b.addEventListener("click", function () {
          var dir = Number(b.dataset.mv);
          var swap = idx + dir;
          if (swap < 0 || swap >= pages.length) return;
          var tmp = pages[idx]; pages[idx] = pages[swap]; pages[swap] = tmp;
          renderPageList();
        });
      });
      card.querySelector("[data-rm]").addEventListener("click", function () {
        URL.revokeObjectURL(p.url);
        pages.splice(idx, 1);
        renderPageList();
      });
      list.appendChild(card);
    });
    $("pdf-build-btn").disabled = pages.length === 0;
    $("pdf-status").textContent = pages.length ? pages.length + " page(s) ready to combine into one A4 PDF." : "Add one or more document images to generate a PDF.";
  }

  function addPdfFiles(fileList) {
    Array.from(fileList || []).forEach(function (file) {
      if (!file.type.startsWith("image/")) return;
      pages.push({ name: file.name, url: URL.createObjectURL(file), file: file });
    });
    renderPageList();
  }

  var dz2 = $("pdf-dz"), fi2 = $("pdf-fi");
  dz2.addEventListener("click", function () { fi2.click(); });
  fi2.addEventListener("change", function (e) { addPdfFiles(e.target.files); fi2.value = ""; });
  ["dragover", "dragenter"].forEach(function (ev) { dz2.addEventListener(ev, function (e) { e.preventDefault(); dz2.classList.add("ov"); }); });
  ["dragleave", "drop"].forEach(function (ev) { dz2.addEventListener(ev, function (e) { e.preventDefault(); dz2.classList.remove("ov"); }); });
  dz2.addEventListener("drop", function (e) { addPdfFiles(e.dataTransfer.files); });

  // Pure JS PDF 1.4 writer with DCTDecode JPEG streams (zero dependencies)
  function buildPdfBytes(jpegPages) {
    var enc = new TextEncoder();
    var chunks = [];
    var offsets = [0];
    var pos = 0;

    function pushStr(s) {
      var u = enc.encode(s);
      chunks.push(u); pos += u.length;
    }
    function pushBytes(u) {
      chunks.push(u); pos += u.length;
    }

    pushStr("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");

    // Object layout:
    // 1: Catalog, 2: Pages
    // For each page i (0..n-1): imgObj = 3 + i*3, contentObj = 4 + i*3, pageObj = 5 + i*3
    var pageObjIds = jpegPages.map(function (_, i) { return 5 + i * 3; });

    offsets[1] = pos;
    pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

    offsets[2] = pos;
    pushStr("2 0 obj\n<< /Type /Pages /Kids [" + pageObjIds.map(function (id) { return id + " 0 R"; }).join(" ") + "] /Count " + jpegPages.length + " >>\nendobj\n");

    var pageW = 595.28, pageH = 841.89, margin = 24;
    jpegPages.forEach(function (jp, i) {
      var imgId = 3 + i * 3;
      var cntId = 4 + i * 3;
      var pgId = 5 + i * 3;

      var availW = pageW - margin * 2;
      var availH = pageH - margin * 2;
      var ratio = Math.min(availW / jp.w, availH / jp.h);
      var drawW = (jp.w * ratio).toFixed(2);
      var drawH = (jp.h * ratio).toFixed(2);
      var drawX = ((pageW - jp.w * ratio) / 2).toFixed(2);
      var drawY = ((pageH - jp.h * ratio) / 2).toFixed(2);

      offsets[imgId] = pos;
      pushStr(imgId + " 0 obj\n<< /Type /XObject /Subtype /Image /Width " + jp.w + " /Height " + jp.h + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + jp.bytes.length + " >>\nstream\n");
      pushBytes(jp.bytes);
      pushStr("\nendstream\nendobj\n");

      var content = "q\n" + drawW + " 0 0 " + drawH + " " + drawX + " " + drawY + " cm\n/Im" + i + " Do\nQ\n";
      offsets[cntId] = pos;
      pushStr(cntId + " 0 obj\n<< /Length " + content.length + " >>\nstream\n" + content + "endstream\nendobj\n");

      offsets[pgId] = pos;
      pushStr(pgId + " 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + pageW + " " + pageH + "] /Resources << /XObject << /Im" + i + " " + imgId + " 0 R >> >> /Contents " + cntId + " 0 R >>\nendobj\n");
    });

    var xrefPos = pos;
    var count = offsets.length;
    pushStr("xref\n0 " + count + "\n0000000000 65535 f \n");
    for (var j = 1; j < count; j++) {
      var off = String(offsets[j]).padStart(10, "0");
      pushStr(off + " 00000 n \n");
    }
    pushStr("trailer\n<< /Size " + count + " /Root 1 0 R >>\nstartxref\n" + xrefPos + "\n%%EOF\n");
    return new Blob(chunks, { type: "application/pdf" });
  }

  $("pdf-build-btn").addEventListener("click", async function () {
    if (!pages.length) return;
    var quality = Number($("pdf-qual").value) || 0.72;
    var maxW = Number($("pdf-maxw").value) || 1240;
    var gray = $("pdf-gray").checked;
    var btn = $("pdf-build-btn");
    btn.disabled = true;
    btn.textContent = "Building PDF...";

    var jpegPages = [];
    for (var i = 0; i < pages.length; i++) {
      var bm = await createImageBitmap(pages[i].file);
      var sc = Math.min(1, maxW / bm.width);
      var w = Math.max(1, Math.round(bm.width * sc));
      var h = Math.max(1, Math.round(bm.height * sc));
      var cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      var cx = cv.getContext("2d");
      cx.fillStyle = "#FFFFFF"; cx.fillRect(0, 0, w, h);
      if (gray) cx.filter = "grayscale(100%) contrast(110%)";
      cx.drawImage(bm, 0, 0, w, h);
      cx.filter = "none";
      var blob = await new Promise(function (r) { cv.toBlob(r, "image/jpeg", quality); });
      var bytes = new Uint8Array(await blob.arrayBuffer());
      jpegPages.push({ w: w, h: h, bytes: bytes });
    }

    var pdfBlob = buildPdfBytes(jpegPages);
    var url = URL.createObjectURL(pdfBlob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "jobxapply-combined-document.pdf";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    $("pdf-status").innerHTML = "<span class='status-ok'>✓ Downloaded PDF (" + pages.length + " page(s), " + kb(pdfBlob.size) + ")</span>";
    btn.disabled = false;
    btn.textContent = "Generate & Download PDF";
  });
})();
