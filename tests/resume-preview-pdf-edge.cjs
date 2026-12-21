const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");
const engine = require("../backend/resume-engine");
const { generateResumePdfBuffer } = require("../backend/resume-pdf");

const root = path.resolve("frontend");
const origin = "http://127.0.0.1:8778";
const output = process.env.JXA_RESUME_ARTIFACTS;
const name = "Amélie Núñez Sørensen";
const summary = "Prepared project documentation and validated sample workflow records.";

(async () => {
  const browser = await chromium.launch({ channel: "msedge" });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
    let lastRequest, lastPdf, returnWrongTemplate = false, baseline = false;
    await context.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.hostname === "cdnjs.cloudflare.com" || url.hostname === "cdn.jsdelivr.net") {
        return route.fulfill({ response: await route.fetch({ timeout: 15000, maxRedirects: 0 }) });
      }
      if (url.pathname === "/api/resume/generate") {
        lastRequest = route.request().postDataJSON();
        assert.equal(lastRequest.useProfile, false);
        const templateId = returnWrongTemplate ? "J02" : lastRequest.templateId;
        const model = engine.normalizeProfileToResume({}, lastRequest.draft, {
          templateId, careerLevel: lastRequest.careerLevel, targetRole: lastRequest.targetRole
        });
        lastPdf = generateResumePdfBuffer(model, templateId);
        return route.fulfill({ body: lastPdf, contentType: "application/pdf" });
      }
      if (url.pathname.startsWith("/api/")) {
        return route.fulfill({ json: { ok: true, profile: null, applications: [] } });
      }
      if (baseline && url.origin === origin && ["/resume-builder.html", "/assets/js/pages/resume-builder-3.js"].includes(url.pathname)) {
        return route.fulfill({
          body: execFileSync("git", ["show", "HEAD:frontend" + url.pathname]),
          contentType: url.pathname.endsWith(".js") ? "application/javascript" : "text/html"
        });
      }
      const file = path.resolve(root, "." + url.pathname);
      if (url.origin === origin && file.startsWith(root + path.sep) && fs.statSync(file, {throwIfNoEntry:false})?.isFile()) {
        return route.fulfill({ path: file });
      }
      return route.fulfill({ status: 404, body: "" });
    });
    await context.addInitScript(() => {
      const claims = btoa(JSON.stringify({ sub: "fixture", email: "fixture@example.test", exp: Date.now()/1000+3600 }));
      localStorage.setItem("jxa_token", btoa(JSON.stringify({alg:"HS256"}))+"."+claims+".fixture");
      localStorage.setItem("jxa_user_email", "fixture@example.test");
      localStorage.setItem("jxa_last_active", String(Date.now()));
    });
    const page = await context.newPage();
    await page.goto(origin + "/resume-builder.html");
    await page.getByRole("button", { name: "Open current draft" }).click();
    await page.locator("#res-name").fill(name);
    await page.locator("#res-summary").fill(summary);
    await page.locator("#res-email").fill("fixture@example.test");
    await page.locator("#res-portfolio").fill("https://example.test/" + "portfolio-".repeat(20));
    const sheet = page.locator("#live-preview-sheet");

    async function compareDownload(id) {
      await page.waitForFunction(id => document.querySelector("#preview-tpl-pill")?.textContent === id &&
        !document.querySelector("#live-preview-sheet").hasAttribute("aria-busy") &&
        document.querySelector("#live-preview-sheet canvas"), id);
      const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#btn-export-pdf").click()]);
      assert.equal(lastRequest.templateId, id);
      const filename = await download.path();
      assert.deepEqual(fs.readFileSync(filename), lastPdf);
      await page.waitForFunction(() => !document.querySelector("#live-preview-sheet").hasAttribute("aria-busy"));
      const compared = await page.evaluate(async bytes => {
        const task = pdfjsLib.getDocument({data: new Uint8Array(bytes), isEvalSupported:false});
        try {
          const pdf = await task.promise;
          const previews = [...document.querySelectorAll("#live-preview-sheet canvas")];
          const texts = [];
          let matches = previews.length === pdf.numPages;
          for (let n=1; n<=pdf.numPages; n++) {
            const p = await pdf.getPage(n);
            const viewport = p.getViewport({scale:4/3});
            const expected = document.createElement("canvas");
            expected.width = previews[n-1].width;
            expected.height = previews[n-1].height;
            await p.render({canvasContext:expected.getContext("2d"),viewport}).promise;
            matches &&= expected.toDataURL() === previews[n-1].toDataURL();
            texts.push(...(await p.getTextContent()).items.map(item=>item.str));
          }
          const first = await pdf.getPage(1);
          const links = (await first.getAnnotations()).map(a => a.url).filter(Boolean);
          return {matches, pages: pdf.numPages, text:texts.join(" "), links};
        } finally { await task.destroy(); }
      }, [...lastPdf]);
      assert.ok(compared.matches, id + " preview pixel mismatch");

      assert.ok(compared.text.includes(name), id + " name extraction");
      assert.ok(compared.links.some(url => url.startsWith("https://example.test/portfolio-")), id + " long link missing");
      return { compared, download };
    }

    for (const id of Object.keys(engine.TEMPLATE_REGISTRY)) {
      await page.locator("#res-template-id").selectOption(id);
      const { compared, download } = await compareDownload(id);
      assert.equal(compared.pages, 1, id);
      if (output) {
        fs.mkdirSync(output, {recursive:true});
        if (["F01", "J02"].includes(id)) await sheet.screenshot({path:path.join(output,id+"-preview.png")});
        await download.saveAs(path.join(output,id+".pdf"));
      }
    }

    if (output) {
      baseline = true;
      const before = await context.newPage();
      await before.goto(origin + "/resume-builder.html");
      await before.getByRole("button", {name:"Open current draft"}).click();
      await before.locator("#res-name").fill(name);
      await before.locator("#res-summary").fill(summary);
      await before.locator("#res-email").fill("fixture@example.test");
      await before.locator("#res-portfolio").fill("https://example.test/" + "portfolio-".repeat(20));
      await before.locator("#res-template-id").selectOption("J02");
      await before.locator("#preview-tpl-pill").getByText("J02").waitFor();
      await before.locator("#live-preview-sheet").screenshot({path:path.join(output,"J02-before-preview.png")});
      await before.close();
      baseline = false;
    }

    await page.locator("#res-template-id").selectOption("F01");
    await page.locator('[data-rb-acc="acc-additional"]').click();
    await page.locator("#res-languages").fill("English, Français");
    await page.locator("#res-additional").fill("Open to relocation.");
    const short = await compareDownload("F01");
    assert.equal(short.compared.pages, 1);
    assert.match(short.compared.text, /Open to relocation/);
    assert.match(short.compared.text, /Français/);

    await page.locator("#res-additional").fill(Array.from({length:50}, (_, i) =>
      "Fictional transferable activity " + (i+1) + ": prepared documentation and checked workflow records for the team.").join("\n"));
    await page.waitForFunction(() => document.querySelectorAll("#live-preview-sheet canvas").length > 1);
    const long = await compareDownload("F01");
    assert.ok(long.compared.pages > 1);
    if (output) {
      await long.download.saveAs(path.join(output,"F01-multipage.pdf"));
      await sheet.screenshot({path:path.join(output,"F01-multipage-preview.png")});
    }
    returnWrongTemplate = true;
    await page.locator("#btn-export-pdf").click();
    await page.getByText("The export service returned a PDF that differs from this preview. Your draft is intact.",{exact:true}).waitFor();
    returnWrongTemplate = false;
    await page.locator("#res-template-id").selectOption("E01");
    await page.getByRole("button", { name: "Save Draft", exact: true }).click();
    await page.reload();
    await page.getByRole("button", { name: "Open current draft" }).click();
    assert.equal(await page.locator("#res-template-id").inputValue(), "E01");
    assert.equal(await page.locator("#res-name").inputValue(), name);
    await compareDownload("E01");
    console.log("PASS all 16 template downloads, preview pixels, pagination, long links, accented names, saved draft restoration and divergent export rejection.");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
