/* Shared PDF flow and measurement. The four width tables are Standard-14 font advances in thousandths of an em. */
(function (root) {
"use strict";
const fonts = typeof module === "object" && module.exports
  ? require("./resume-pdf-fonts") : root.JobXApplyResumePdfFonts;

function fontName(isSerif, isBold) {
  return `Liberation${isSerif ? "Serif" : "Sans"}-${isBold ? "Bold" : "Regular"}`;
}

function hexToPdfRgb(hex) {
  const m = String(hex || "").match(/^#([0-9a-f]{6})$/i);
  if (!m) return "0 0 0";
  const r = parseInt(m[1].slice(0, 2), 16) / 255;
  const g = parseInt(m[1].slice(2, 4), 16) / 255;
  const b = parseInt(m[1].slice(4, 6), 16) / 255;
  return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)}`;
}

function measureWidth(text, fontSize, isBold = false, isSerif = false) {
  const { chars } = fonts[fontName(isSerif, isBold)];
  let units = 0;
  for (const char of String(text || "")) units += chars[char.codePointAt(0)]?.[1] ?? 750;
  return units * fontSize / 1000;
}

function wrapLines(text, fontSize, maxWidth, isBold = false, isSerif = false) {
  const lines = [];
  let current = "";
  for (const word of String(text || "").trim().split(/\s+/).filter(Boolean)) {
    const candidate = current ? current + " " + word : word;
    if (measureWidth(candidate, fontSize, isBold, isSerif) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);
    current = "";
    // Unbroken links and identifiers must also stay within the page.
    for (const char of word) {
      if (current && measureWidth(current + char, fontSize, isBold, isSerif) > maxWidth) {
        lines.push(current);
        current = "";
      }
      current += char;
    }
  }
  if (current) lines.push(current);
  return lines;
}

// Emphasize quantities only when their text already names a measured outcome.
function evidenceParts(text) {
  const pattern = /(\b\d+(?:[,.]\d+)*%\s+(?:(?:organic\s+)?(?:follower\s+)?growth|reduction|increase|decrease)\b|\b\d[\d,]*\+?\s+(?:empirical studies|state budgets|household-quarter observations|survey responses)\b)/gi;
  return String(text).split(pattern);
}

function formatDateRangePdf(start, end, isCurrent) {
  const s = String(start || "").replace(/--+/g, "\u2013").trim();
  const e = isCurrent ? "Present" : String(end || "").replace(/--+/g, "\u2013").trim();
  if (s && e) return `${s} \u2013 ${e}`;
  return s || e || "";
}

function educationDate(entry) {
  if (!entry.pursuing) return formatDateRangePdf(entry.startDate, entry.endDate, false);
  const expected = String(entry.endDate || "").replace(/^(?:expected|pursuing|present|current)\s*/i, "").trim();
  return formatDateRangePdf(entry.startDate, expected ? "Expected " + expected : "Present", false);
}

function projectLinks(project) {
  return [{ label: "Demo", url: project.liveUrl }, { label: "GitHub", url: project.githubUrl }]
    .filter((link, i, values) => link.url && values.findIndex(value => value.url === link.url) === i);
}

function renderPass(normalized, tpl, layout, measureOnly = false) {
  const PAGE_W = layout.pageSize === "LETTER" ? 612.0 : 595.28;
  const PAGE_H = layout.pageSize === "LETTER" ? 792.0 : 841.89;
  const MARGIN = layout.marginIn * 72;
  const VERTICAL = (layout.verticalMarginIn ?? layout.marginIn) * 72;
  const USABLE_WIDTH = PAGE_W - MARGIN * 2;
  const isSerif = layout.fontFamily !== "sans";
  const headRgb = hexToPdfRgb(layout.accentColor || tpl.headingColor);
  const bodySize = layout.bodySizePt;
  const lineH = bodySize * layout.lineHeight;
  const bulletGlyph = layout.bulletStyle === "none" ? "" : "\u2022";
  const pageBreaks = normalized.manualPageBreaks || {};

  const pages = [];
  let curOps = [];
  let curAnnots = [];
  let y = PAGE_H - VERTICAL;
  let lowest = y, highest = 0, textCount = 0;

  const newPage = () => {
    if (textCount) pages.push({ ops: curOps, annots: curAnnots, usedPt: highest - lowest, textCount });
    curOps = [];
    curAnnots = [];
    y = PAGE_H - VERTICAL;
    lowest = y;
    highest = 0;
    textCount = 0;
  };

  const ensureSpace = (neededPt) => {
    if (textCount && y - neededPt < VERTICAL) newPage();
  };

  const drawText = (text, x, yPos, fontRef, size, rgb = tpl.collection === "professional" ? hexToPdfRgb("#292929") : "0 0 0") => {
    if (!text) return;
    lowest = Math.min(lowest, yPos - size * 0.2);
    highest = Math.max(highest, yPos + size * 0.82);
    textCount++;
    if (measureOnly) return;
    curOps.push({ text, x, y: yPos, fontRef, size, rgb });
  };

  const addLinkAnnot = (x, yPos, width, height, url) => {
    if (measureOnly || !url || width <= 0) return;
    curAnnots.push({
      rect: [x, yPos - 2, x + width, yPos + height],
      uri: url
    });
  };

  // ── Header ──
  const fullName = String(normalized.contact.fullName || "").trim();
  const headerMetadata = tpl.splitHeader && layout.headerAlign === "left" ? normalized.contact.headerMetadata || [] : [];
  const headerWidth = USABLE_WIDTH * (headerMetadata.length ? 0.59 : 1);
  const headerTop = y;
  if (fullName) {
    const nameSize = layout.nameSizePt;
    // PDF text coordinates use a baseline. Keep the top of the name inside the page margin.
    y -= nameSize;
    const names = wrapLines(fullName, nameSize, headerWidth, true, isSerif);
    names.forEach((name, index) => {
      if (index) y -= nameSize * 1.18;
      const width = measureWidth(name, nameSize, true, isSerif);
      drawText(name, layout.headerAlign === "left" ? MARGIN : (PAGE_W - width) / 2, y, "F2", nameSize, tpl.collection === "professional" ? headRgb : undefined);
    });
    y -= tpl.showHeadline && normalized.professional.headline ? (nameSize * 0.85) : (nameSize * 0.95);
  }

  if (tpl.showHeadline && normalized.professional.headline) {
    for (const line of wrapLines(normalized.professional.headline, layout.headlineSizePt, headerWidth, false, isSerif)) {
      const width = measureWidth(line, layout.headlineSizePt, false, isSerif);
      drawText(line, layout.headerAlign === "left" ? MARGIN : (PAGE_W - width) / 2, y, "F1", layout.headlineSizePt, "0.18 0.18 0.18");
      y -= layout.headlineSizePt * 1.3;
    }
  }

  const contactItems = [];
  if (normalized.contact.email) contactItems.push({ text: normalized.contact.email, url: `mailto:${normalized.contact.email}` });
  if (normalized.contact.phone) contactItems.push({ text: normalized.contact.phone, url: "" });
  if (normalized.contact.location) contactItems.push({ text: normalized.contact.location, url: "" });
  for (const l of (normalized.contact.links || [])) {
    contactItems.push({ text: l.label, url: l.url });
  }

  if (contactItems.length) {
    const cSize = layout.contactSizePt;
    const sep = " | ";
    const sepW = measureWidth(sep, cSize, false, isSerif);
    const rows = [];
    let row = [];
    let rowW = 0;
    for (const item of contactItems.flatMap(item => wrapLines(item.text, cSize, headerWidth, false, isSerif).map(text => ({...item, text})))) {
      const iw = measureWidth(item.text, cSize, false, isSerif);
      const addW = row.length ? sepW + iw : iw;
      if (row.length && rowW + addW > headerWidth) {
        rows.push({ items: row, width: rowW });
        row = [{ ...item, w: iw }];
        rowW = iw;
      } else {
        row.push({ ...item, w: iw });
        rowW += addW;
      }
    }
    if (row.length) rows.push({ items: row, width: rowW });

    for (const r of rows) {
      let cx = layout.headerAlign === "left" ? MARGIN : Math.max(MARGIN, (PAGE_W - r.width) / 2);
      r.items.forEach((it, idx) => {
        if (idx > 0) {
          drawText(sep, cx, y, "F1", cSize);
          cx += sepW;
        }
        drawText(it.text, cx, y, "F1", cSize);
        if (it.url) addLinkAnnot(cx, y, it.w, cSize, it.url);
        cx += it.w;
      });
      y -= cSize * 1.35;
    }
  }
  if (headerMetadata.length) {
    let metaY = headerTop - layout.contactSizePt;
    const metaX = MARGIN + USABLE_WIDTH * 0.62;
    for (const text of headerMetadata) {
      for (const line of wrapLines(text, layout.contactSizePt, USABLE_WIDTH * 0.38, false, isSerif)) {
        drawText(line, metaX, metaY, "F1", layout.contactSizePt, hexToPdfRgb("#626262"));
        metaY -= layout.contactSizePt * 1.25;
      }
    }
    y = Math.min(y, metaY);
  }
  y -= layout.headerGapPt;

  const drawSectionHeading = (title, minBodySpace = 22) => {
    // Keep-with-next: ensure heading + first body line/entry fit on current page
    ensureSpace(layout.headingSizePt + layout.headingGapPt + minBodySpace + layout.sectionSpacingPt);
    if (textCount) y -= layout.sectionSpacingPt;
    const label = tpl.sectionUppercase ? title.toUpperCase() : title;
    drawText(label, MARGIN, y, "F2", layout.headingSizePt, headRgb);
    if (layout.sectionRule) {
      const ruleY = y - 3;
      if (!measureOnly) curOps.push(`${tpl.collection === "professional" ? hexToPdfRgb("#D0D2D4") : headRgb} RG ${tpl.collection === "professional" ? 0.45 : 0.7} w ${MARGIN.toFixed(2)} ${ruleY.toFixed(2)} m ${(PAGE_W - MARGIN).toFixed(2)} ${ruleY.toFixed(2)} l S`);
      y -= (layout.headingSizePt + layout.headingGapPt);
    } else {
      y -= (layout.headingSizePt + layout.headingGapPt);
    }
  };

  const drawWrappedParagraph = (text, x, fontSize, maxW, fontRef = "F1", lh = lineH) => {
    const lines = wrapLines(text, fontSize, maxW, fontRef === "F2", isSerif);
    for (const ln of lines) {
      ensureSpace(lh);
      drawText(ln, x, y, fontRef, fontSize);
      y -= lh;
    }
  };

  const drawBullet = (text, indent = 12, fontSize = bodySize, bulletChar = bulletGlyph, url = "") => {
    const bx = MARGIN + indent;
    const tx = bulletChar ? bx + 9 : bx;
    const maxW = USABLE_WIDTH - indent - (bulletChar ? 9 : 0);
    const useEmphasis = tpl.collection === "professional" && evidenceParts(text).length > 1;
    const lines = wrapLines(text, fontSize, maxW, useEmphasis, isSerif);
    if (!lines.length) return;
    const paintLine = line => {
      let x = tx;
      for (const [index, part] of (useEmphasis ? evidenceParts(line) : [line]).entries()) {
        if (!part) continue;
        const bold = index % 2 === 1;
        drawText(part, x, y, bold ? "F2" : "F1", fontSize);
        x += measureWidth(part, fontSize, bold, isSerif);
      }
    };
    ensureSpace(lineH * Math.min(lines.length, 2));
    if (bulletChar) drawText(bulletChar, bx, y, "F1", fontSize);
    paintLine(lines[0]);
    if (url) addLinkAnnot(tx, y, measureWidth(lines[0], fontSize, false, isSerif), fontSize, url);
    y -= lineH;
    for (let i = 1; i < lines.length; i++) {
      ensureSpace(lineH);
      paintLine(lines[i]);
      if (url) addLinkAnnot(tx, y, measureWidth(lines[i], fontSize, false, isSerif), fontSize, url);
      y -= lineH;
    }
    y -= layout.bulletGapPt;
  };

  const pair = (text, right = "", bold = true) => {
    const labelSize = Math.max(9, bodySize - 0.5);
    const rightWidth = measureWidth(right, labelSize, false, isSerif);
    const separate = rightWidth > USABLE_WIDTH * 0.36;
    const width = separate ? USABLE_WIDTH : USABLE_WIDTH - (right ? rightWidth + 12 : 0);
    const rows = wrapLines(text, bodySize, width, bold, isSerif).map(value => ({ text: value, bold, size: bodySize }));
    if (separate) rows.push(...wrapLines(right, labelSize, USABLE_WIDTH, false, isSerif).map(value => ({text: value, size: labelSize})));
    else if (right) {
      if (!rows.length) rows.push({ text: "", size: bodySize });
      rows[0].right = right;
      rows[0].rightWidth = rightWidth;
    }
    return rows;
  };

  const educationRecord = item => ({
    rows: [...pair(item.degree, educationDate(item)), ...pair([item.institution, item.board].filter(Boolean).join(" | "), item.grade, false)],
    bullets: item.achievements || []
  });
  const employmentRecord = item => ({
    rows: pair([item.role, item.organization].filter(Boolean).join(" – ") +
      (item.employmentType && !String(item.role).toLowerCase().includes(item.employmentType.toLowerCase()) ? ` (${item.employmentType})` : ""),
    formatDateRangePdf(item.startDate, item.endDate, item.current)),
    bullets: item.bullets || []
  });
  const projectRecord = item => {
    const links = projectLinks(item);
    const labelSize = Math.max(9, bodySize - 0.5);
    const stack = (item.technologies || []).join(", ");
    const rows = pair(item.name, item.duration);
    if (links.length) rows.push({ text: "", links, size: labelSize });
    if (stack) rows.push(...wrapLines(stack, labelSize, USABLE_WIDTH, false, isSerif).map(text => ({ text, size: labelSize, secondary: true })));
    return { rows, bullets: item.bullets || [] };
  };
  const drawRecords = (heading, records) => {
    if (!records.length) return;
    const required = record => {
      const first = record.bullets[0];
      const bulletLines = first ? wrapLines(first, bodySize, USABLE_WIDTH - 10 - (bulletGlyph ? 9 : 0), false, isSerif).length : 0;
      return lineH * (record.rows.length + Math.min(2, bulletLines));
    };
    drawSectionHeading(heading, required(records[0]));
    records.forEach((record, index) => {
      if (index) ensureSpace(required(record));
      for (const row of record.rows) {
        ensureSpace(lineH);
        drawText(row.text, MARGIN, y, row.bold ? "F2" : "F1", row.size, tpl.collection === "professional" ? (row.bold ? headRgb : hexToPdfRgb("#626262")) : (row.secondary ? "0.25 0.25 0.25" : "0 0 0"));
        if (row.right) drawText(row.right, PAGE_W - MARGIN - row.rightWidth, y, "F1", Math.max(9, bodySize - 0.5));
        let x = MARGIN;
        for (const link of row.links || []) {
          const width = measureWidth(link.label, row.size, false, isSerif);
          drawText(link.label, x, y, "F1", row.size);
          addLinkAnnot(x, y, width, row.size, link.url);
          x += width + 12;
        }
        y -= lineH;
      }
      for (const bullet of record.bullets) drawBullet(bullet, 10);
      y -= layout.entrySpacingPt;
    });
  };

  const vis = normalized.sectionVisibility || {};
  const customById = new Map((normalized.customSections || []).map(cs => [cs.id, cs]));

  for (const key of (normalized.sectionOrder || tpl.defaultSectionOrder)) {
    if (vis[key] === false) continue;
    if (pageBreaks[key] && textCount) newPage();

    if (key === "summary" && normalized.professional.summary) {
      if (tpl.collection !== "professional") drawSectionHeading("Summary", lineH * 2);
      drawWrappedParagraph(normalized.professional.summary, MARGIN, bodySize, USABLE_WIDTH, "F1", lineH);
    } else if (key === "education") {
      drawRecords("Education", (normalized.education || []).filter(item => item.selected !== false).map(educationRecord));
    } else if (key === "experience") {
      drawRecords(tpl.sectionTitles?.experience || "Experience", (normalized.experience || []).filter(item => item.selected !== false).map(employmentRecord));
    } else if (key === "projects") {
      drawRecords(tpl.sectionTitles?.projects || "Projects", (normalized.projects || []).filter(item => item.selected !== false).map(projectRecord));
    } else if (key === "skills" && (normalized.skillGroups || []).length) {
      const groups = normalized.skillGroups.filter(g => g.items && g.items.length > 0);
      if (groups.length) {
        drawSectionHeading(tpl.sectionTitles?.skills || "Skills", lineH * 1.5);
        if (groups.length === 1 && groups[0].category === "Skills") {
          drawWrappedParagraph(groups[0].items.join(", "), MARGIN, bodySize, USABLE_WIDTH, "F1", lineH);
        } else {
          for (const g of groups) {
            const label = `${g.category}: `;
            const full = `${label}${g.items.join(", ")}`;
            const lines = wrapLines(full, bodySize, USABLE_WIDTH, false, isSerif);
            if (lines.length) {
              ensureSpace(lineH);
              if (lines[0].startsWith(label)) {
                const lw = measureWidth(label, bodySize, true, isSerif);
                drawText(label, MARGIN, y, "F2", bodySize);
                drawText(lines[0].slice(label.length), MARGIN + lw, y, "F1", bodySize);
              } else {
                drawText(lines[0], MARGIN, y, "F1", bodySize);
              }
              y -= lineH;
              for (let i = 1; i < lines.length; i++) {
                ensureSpace(lineH);
                drawText(lines[i], MARGIN, y, "F1", bodySize);
                y -= lineH;
              }
            }
          }
        }
      }
    } else if (key === "certifications") {
      const certs = (normalized.certifications || []).filter(c => c.selected !== false);
      if (certs.length) {
        drawSectionHeading("Certifications", lineH * 1.5);
        for (const c of certs) {
          const text = [c.name, c.issuer, c.issueDate].filter(Boolean).join(" \u2013 ");
          drawBullet(text, 8, bodySize, bulletGlyph, c.credentialUrl);
        }
      }
    } else if (key === "achievements" && (normalized.achievements || []).length) {
      drawSectionHeading(tpl.sectionTitles?.achievements || "Achievements", lineH * 1.5);
      for (const a of normalized.achievements) drawBullet(a, 8, bodySize, bulletGlyph);
    } else if (key === "additional" && (normalized.additionalInformation || []).length) {
      drawSectionHeading("Additional Information", lineH * 1.5);
      for (const a of normalized.additionalInformation) drawBullet(a, 8, bodySize, bulletGlyph);
    } else if (key === "languages" && (normalized.languages || []).length) {
      drawSectionHeading("Languages", lineH * 1.5);
      const line = normalized.languages.map(l => l.proficiency ? `${l.name} (${l.proficiency})` : l.name).join(", ");
      drawWrappedParagraph(line, MARGIN, bodySize, USABLE_WIDTH, "F1", lineH);
    } else if (customById.has(key)) {
      const cs = customById.get(key);
      if (cs.selected !== false && (cs.paragraphs || (cs.items || []).length)) {
        drawSectionHeading(cs.title, lineH * 1.8);
        if (cs.paragraphs) drawWrappedParagraph(cs.paragraphs, MARGIN, bodySize, USABLE_WIDTH, "F1", lineH);
        for (const it of (cs.items || [])) drawBullet(it, 8, bodySize, bulletGlyph);
      }
    }
  }

  if (textCount || pages.length === 0) pages.push({ ops: curOps, annots: curAnnots, usedPt: textCount ? highest - lowest : 0, textCount });
  return { pages, PAGE_W, PAGE_H, isSerif };
}

const api = { renderPass, wrapLines, measureWidth, educationDate, projectLinks, evidenceParts };
if (typeof module === "object" && module.exports) module.exports = api;
else root.JobXApplyResumeLayoutFlow = api;
})(globalThis);
