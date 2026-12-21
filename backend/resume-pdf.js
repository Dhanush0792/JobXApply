const fs = require("node:fs");
const path = require("node:path");

const { routeTemplate, computeAdaptiveLayout } = require("./resume-engine");

const { renderPass } = require("../frontend/assets/js/resume-layout-flow");

const writeResumePdf = require("../frontend/assets/js/resume-pdf-document");

const fontBytes = Object.fromEntries(Object.keys(require("../frontend/assets/js/resume-pdf-fonts")).map(name => [
  name, fs.readFileSync(path.join(__dirname, "../frontend/assets/fonts/resume", name + ".ttf"))
]));

function generateResumePdfBuffer(normalized, templateId) {
  const tpl = routeTemplate({ explicitTemplateId: templateId || normalized.templateId });
  const { layout } = computeAdaptiveLayout(normalized, tpl);
  const pass = renderPass(normalized, tpl, layout);

  return Buffer.from(writeResumePdf(pass, fontBytes));
}

function buildSanitizedPdfFilename(fullName, targetRole) {
  const safePart = (s) => String(s || "").replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);
  const parts = [safePart(fullName) || "Candidate", safePart(targetRole), "Resume"].filter(Boolean);
  return `${parts.join("_")}.pdf`;
}

module.exports = {
  generateResumePdfBuffer,
  buildSanitizedPdfFilename
};
