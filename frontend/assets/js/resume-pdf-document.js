/* Serialize the shared layout pass for both the browser preview and API download. */
(function (root) {
"use strict";

const fonts = typeof module === "object" && module.exports
  ? require("./resume-pdf-fonts") : root.JobXApplyResumePdfFonts;

const hex = value => value.toString(16).padStart(4, "0");
const utf16 = char => Array.from({ length: char.length }, (_, index) => hex(char.charCodeAt(index))).join("");
const pdfString = value => String(value).replace(/[\\()]/g, "\\$&").replace(/\r/g, "\\r").replace(/\n/g, "\\n");
const stream = (data, extra = "") => `<< /Length ${data.length}${extra} >>\nstream\n${data}\nendstream`;

function writeResumePdf(pass, fontBytes) {
  const { pages, PAGE_W, PAGE_H, isSerif } = pass;
  const family = isSerif ? "LiberationSerif" : "LiberationSans";
  const faces = { F1: family + "-Regular", F2: family + "-Bold" };

  const objs = [];
  const addObj = (body) => {
    objs.push(body);
    return objs.length;
  };

  const catalogId = addObj("");
  const pagesId = addObj("");
  const cids = { F1: new Map(), F2: new Map() };
  const paint = operation => {
    if (typeof operation === "string") return operation;
    const { text, x, y, fontRef, size, rgb } = operation;
    const map = cids[fontRef];
    const font = fonts[faces[fontRef]];
    let encoded = "";
    for (const char of text) {
      const glyph = font.chars[char.codePointAt(0)];
      if (!glyph || !glyph[0]) {
        const error = new Error("The embedded fonts do not cover some characters in this resume. Your draft is intact.");
        error.code = "UNSUPPORTED_PDF_CHARACTERS";
        throw error;
      }
      if (!map.has(char)) map.set(char, { cid: map.size + 1, glyph });
      encoded += hex(map.get(char).cid);
    }
    return `BT /${fontRef} ${size.toFixed(2)} Tf ${rgb} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm <${encoded}> Tj ET`;
  };
  const content = pages.map(page => page.ops.map(paint).join("\n"));
  const resources = Object.entries(faces).filter(([ref]) => cids[ref].size).map(([ref, name]) => {
    const font = fonts[name];
    const bytes = fontBytes[name];
    let binary = "";
    for (let start = 0; start < bytes.length; start += 8192) {
      binary += String.fromCharCode(...bytes.subarray(start, start + 8192));
    }
    const fileId = addObj(stream(binary, ` /Length1 ${binary.length}`));
    const descriptor = addObj(`<< /Type /FontDescriptor /FontName /${name} /Flags ${isSerif ? 34 : 32} /FontBBox [${font.bbox.join(" ")}] /ItalicAngle 0 /Ascent ${font.ascent} /Descent ${font.descent} /CapHeight 700 /StemV ${ref === "F2" ? 120 : 80} /FontFile2 ${fileId} 0 R >>`);
    const entries = [...cids[ref]];
    const gidMap = "\0\0" + entries.map(([, { glyph: [gid] }]) => String.fromCharCode(gid >> 8, gid & 255)).join("");
    const gidId = addObj(stream(gidMap));
    const widths = entries.map(([, { glyph: [, width] }]) => width).join(" ");
    const cidFont = addObj(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${descriptor} 0 R /CIDToGIDMap ${gidId} 0 R /W [1 [${widths}]] >>`);
    const ranges = [];
    for (let start = 0; start < entries.length; start += 100) {
      const block = entries.slice(start, start + 100);
      ranges.push(`${block.length} beginbfchar\n${block.map(([char, { cid }]) => `<${hex(cid)}> <${utf16(char)}>`).join("\n")}\nendbfchar`);
    }
    const unicode = addObj(stream(`/CIDInit /ProcSet findresource begin
12 dict begin
begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /JobXApply-UCS def
/CMapType 2 def
1 begincodespacerange
<0000> <FFFF>
endcodespacerange
${ranges.join("\n")}
endcmap
CMapName currentdict /CMap defineresource pop
end
end`));
    const fontId = addObj(`<< /Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding /Identity-H /DescendantFonts [${cidFont} 0 R] /ToUnicode ${unicode} 0 R >>`);
    return `/${ref} ${fontId} 0 R`;
  }).join(" ");

  const pageIds = [];
  for (const [index, pg] of pages.entries()) {
    const contentId = addObj(stream(content[index]));
    const annotIds = [];
    for (const a of pg.annots) {
      const aid = addObj(`<< /Type /Annot /Subtype /Link /Rect [${a.rect.map(n => n.toFixed(2)).join(" ")}] /Border [0 0 0] /A << /S /URI /URI (${pdfString(a.uri)}) >> >>`);
      annotIds.push(aid);
    }
    const annotsEntry = annotIds.length ? ` /Annots [${annotIds.map(id => `${id} 0 R`).join(" ")}]` : "";
    const pageId = addObj(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << ${resources} >> >> /Contents ${contentId} 0 R${annotsEntry} >>`);
    pageIds.push(pageId);
  }

  objs[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objs[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

  const chunks = ["%PDF-1.4\n"];
  const offsets = [0];
  let bytePos = chunks[0].length;
  for (let i = 0; i < objs.length; i++) {
    offsets.push(bytePos);
    const entry = `${i + 1} 0 obj\n${objs[i]}\nendobj\n`;
    chunks.push(entry);
    bytePos += entry.length;
  }
  const xrefPos = bytePos;
  let xref = `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objs.length; i++) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${objs.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  chunks.push(xref, trailer);

  const result = new Uint8Array(chunks.reduce((length, chunk) => length + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    for (let index = 0; index < chunk.length; index++) result[offset++] = chunk.charCodeAt(index);
  }
  return result;
}

if (typeof module === "object" && module.exports) module.exports = writeResumePdf;
else root.JobXApplyWriteResumePdf = writeResumePdf;
})(globalThis);
