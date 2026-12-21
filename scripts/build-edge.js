/**
 * scripts/build-edge.js
 * Builds a clean Microsoft Edge Add-ons store package in dist/edge/
 * without modifying extension/manifest.json.
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "extension");
const DIST_ROOT = path.join(ROOT, "dist");
const DIST_EDGE = path.join(DIST_ROOT, "edge");

const EXCLUDE_FILES = new Set([
  "manifest.dev.json",
  "test-verifier.js"
]);

const EXCLUDE_PATTERNS = [
  /\.map$/i,
  /\.env/i,
  /\.md$/i,
  /\.test\.js$/i,
  /\.spec\.js$/i,
  /\.bak$/i,
  /\.tmp$/i
];

function shouldExclude(relPath) {
  const base = path.basename(relPath);
  if (EXCLUDE_FILES.has(base)) return true;
  if (EXCLUDE_PATTERNS.some(re => re.test(base))) return true;
  return false;
}

function copyTree(srcDir, dstDir, relBase = "", files = []) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const relPath = relBase ? `${relBase}/${entry.name}` : entry.name;
    const dstPath = path.join(dstDir, entry.name);
    if (shouldExclude(relPath)) continue;
    if (entry.isDirectory()) {
      copyTree(srcPath, dstPath, relPath, files);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, dstPath);
      files.push(relPath);
    }
  }
  return files;
}

if (fs.existsSync(DIST_EDGE)) {
  fs.rmSync(DIST_EDGE, { recursive: true, force: true });
}
const copied = copyTree(SRC, DIST_EDGE);

const manifestPath = path.join(DIST_EDGE, "manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const removedKey = Boolean(manifest.key);
delete manifest.key;
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");

const zipName = `jobxapply-edge-${manifest.version}.zip`;
const zipPath = path.join(DIST_ROOT, zipName);
if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);

execFileSync(
  "python",
  [
    "-c",
    `import os, zipfile; src=r'''${DIST_EDGE}'''; out=r'''${zipPath}'''; ` +
    `zf=zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED); ` +
    `[zf.write(os.path.join(r,f), os.path.relpath(os.path.join(r,f), src).replace('\\\\','/')) for r,_,fs in os.walk(src) for f in sorted(fs)]; ` +
    `zf.close()`
  ],
  { stdio: "inherit" }
);

const stat = fs.statSync(zipPath);
console.log(`Built ${zipPath} (${stat.size} bytes), removed manifest.key=${removedKey}, files=${copied.length}`);
for (const f of copied.sort()) {
  console.log("  " + f);
}
