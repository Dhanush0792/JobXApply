/**
 * JobXApply Security Hardening Regression Suite (AUD-01 through AUD-11)
 * Offline, Rs.0, isolated temp JOBXAPPLY_DATA_DIR & ephemeral localhost ports.
 *
 * Run: node tests/security-hardening-regressions.js
 */
"use strict";

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");
const { spawn, spawnSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");

const jwt = require(path.join(__dirname, "../backend/node_modules/jsonwebtoken"));
const { chromium } = require("playwright");

const REPO = path.resolve(__dirname, "..");
const FRONTEND = path.join(REPO, "frontend");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8"
};

let total = 0;
let passed = 0;
let failed = 0;

function record(ok, label, detail = "") {
  total++;
  if (ok) {
    passed++;
    console.log(`  [PASS] ${label}${detail ? ` (${detail})` : ""}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${label}${detail ? ` (${detail})` : ""}`);
  }
}

async function check(label, fn) {
  try {
    await fn();
    record(true, label);
  } catch (err) {
    record(false, label, err && err.message ? err.message : String(err));
  }
}

function allocateFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
    srv.on("error", reject);
  });
}

function rawHttp(port, rawPayload) {
  return new Promise((resolve, reject) => {
    const sock = net.createConnection(port, "127.0.0.1", () => sock.write(rawPayload));
    let out = "";
    sock.setEncoding("utf8");
    sock.on("data", chunk => { out += chunk; });
    sock.on("end", () => resolve(out));
    sock.on("error", reject);
    sock.setTimeout(5000, () => sock.destroy(new Error("rawHttp timeout")));
  });
}

function httpRequest(port, { path: reqPath = "/", method = "GET", headers = {} }, body = null) {
  return new Promise((resolve, reject) => {
    const payload = body === null ? null : (typeof body === "string" ? body : JSON.stringify(body));
    const reqHeaders = { Connection: "close", ...headers };
    if (payload !== null && !reqHeaders["Content-Type"]) {
      reqHeaders["Content-Type"] = "application/json";
    }
    if (payload !== null) {
      reqHeaders["Content-Length"] = Buffer.byteLength(payload);
    }
    const req = http.request({
      hostname: "127.0.0.1",
      port,
      path: reqPath,
      method,
      headers: reqHeaders,
      agent: false,
      timeout: 8000
    }, (res) => {
      let data = "";
      res.on("data", c => { data += c; });
      res.on("end", () => {
        let json = null;
        try { json = JSON.parse(data); } catch {}
        resolve({ statusCode: res.statusCode, headers: res.headers, data, json });
      });
    });
    req.on("error", reject);
    req.on("timeout", () => req.destroy(new Error("HTTP timeout")));
    if (payload !== null) req.write(payload);
    req.end();
  });
}

function startIsolatedBackend(port, dataDir, jwtSecret) {
  return new Promise((resolve, reject) => {
    const cleanEnv = {
      PATH: process.env.PATH,
      SYSTEMROOT: process.env.SYSTEMROOT,
      ComSpec: process.env.ComSpec,
      TEMP: process.env.TEMP,
      TMP: process.env.TMP,
      HOME: process.env.HOME,
      USERPROFILE: process.env.USERPROFILE,
      PORT: String(port),
      NODE_ENV: "test",
      DATABASE_URL: "",
      JOBXAPPLY_DATA_DIR: dataDir,
      JWT_SECRET: jwtSecret,
      SUPABASE_JWT_SECRET: jwtSecret,
      ADMIN_EMAILS: "admin@jobxapply.app",
      ALLOWED_ORIGINS: "https://jobxapply.netlify.app,http://localhost:3000",
      ALLOWED_EXTENSION_IDS: "abcdefghijklmnopabcdefghijklmnop",
      ENFORCE_LEGAL_ACCEPTANCE: "true"
    };
    const proc = spawn("node", ["backend/sync-server.js"], {
      cwd: REPO,
      env: cleanEnv,
      stdio: ["ignore", "pipe", "pipe"]
    });
    let stderr = "";
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error(`Backend startup timeout. stderr=${stderr}`));
      }
    }, 10000);
    proc.stdout.on("data", chunk => {
      if (!settled && chunk.toString().includes("running on")) {
        settled = true;
        clearTimeout(timer);
        resolve(proc);
      }
    });
    proc.stderr.on("data", chunk => { stderr += chunk.toString(); });
    proc.on("exit", code => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(`Backend exited early with code ${code}: ${stderr}`));
      }
    });
  });
}

function startFrontendServer(port) {
  const srv = http.createServer((req, res) => {
    const reqPath = (req.url || "/").split("?")[0];
    const rel = reqPath === "/" ? "index.html" : reqPath.replace(/^\/+/, "");
    const filePath = path.join(FRONTEND, rel);
    if (!filePath.startsWith(FRONTEND) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404);
      return res.end("Not found");
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff"
    });
    fs.createReadStream(filePath).pipe(res);
  });
  return new Promise(resolve => srv.listen(port, "127.0.0.1", () => resolve(srv)));
}

function walkFiles(dir, exts, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, exts, out);
    } else if (exts.some(ext => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

function extractFunctionBlock(src, signaturePrefix) {
  const start = src.indexOf(signaturePrefix);
  assert(start !== -1, `Missing ${signaturePrefix}`);
  const braceStart = src.indexOf("{", start);
  assert(braceStart !== -1, `Missing opening brace for ${signaturePrefix}`);
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;
  let escaped = false;
  for (let i = braceStart; i < src.length; i++) {
    const ch = src[i];
    const next = src[i + 1];
    if (inLineComment) {
      if (ch === "\n") inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === "*" && next === "/") { inBlockComment = false; i++; }
      continue;
    }
    if (inSingle || inDouble || inTemplate) {
      if (escaped) { escaped = false; continue; }
      if (ch === "\\") { escaped = true; continue; }
      if (inSingle && ch === "'") inSingle = false;
      else if (inDouble && ch === '"') inDouble = false;
      else if (inTemplate && ch === "`") inTemplate = false;
      continue;
    }
    if (ch === "/" && next === "/") { inLineComment = true; i++; continue; }
    if (ch === "/" && next === "*") { inBlockComment = true; i++; continue; }
    if (ch === "'") { inSingle = true; continue; }
    if (ch === '"') { inDouble = true; continue; }
    if (ch === "`") { inTemplate = true; continue; }
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  throw new Error(`Unbalanced braces for ${signaturePrefix}`);
}

async function run() {
  console.log("======================================================");
  console.log("JOBXAPPLY SECURITY HARDENING REGRESSION SUITE (AUD-01..11)");
  console.log("======================================================");

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "jxa-hardening-reg-"));
  const jwtSecret = "jxa_hardening_regression_secret_2026_0123456789abcdef";
  const backendPort = await allocateFreePort();
  const frontendPort = await allocateFreePort();
  let backendProc = null;
  let frontendSrv = null;
  let browser = null;

  try {
    backendProc = await startIsolatedBackend(backendPort, tmpDir, jwtSecret);
    frontendSrv = await startFrontendServer(frontendPort);

    const adminToken = jwt.sign(
      { id: "admin_1", email: "admin@jobxapply.app", role: "admin" },
      jwtSecret,
      { expiresIn: "1h" }
    );
    const nonAdminForgedToken = jwt.sign(
      { id: "u_forged_1", email: "attacker@example.com", role: "admin", email_confirmed_at: "2026-01-01T00:00:00Z" },
      jwtSecret,
      { expiresIn: "1h" }
    );
    const userToken = jwt.sign(
      { sub: "u_norm_1", email: "user@example.com", role: "authenticated", email_confirmed_at: "2026-01-01T00:00:00Z", app_metadata: { provider: "google" } },
      jwtSecret,
      { expiresIn: "1h" }
    );

    const adminHdr = { Authorization: `Bearer ${adminToken}` };
    const userHdr = { Authorization: `Bearer ${userToken}` };

    // ------------------------------------------------------------------
    // AUD-01: jxa_at_ token logout & revocation + unit tests
    // ------------------------------------------------------------------
    console.log("\n--- [AUD-01] Extension jxa_at_ Logout & Revocation ---");
    await check("AUD-01.1: POST /api/auth/logout revokes jxa_at_ token (DB/in-memory) and rejects reuse", async () => {
      const sampleDeviceTok = "jxa_at_" + "A".repeat(43);
      const logoutRes = await httpRequest(backendPort, {
        path: "/api/auth/logout",
        method: "POST",
        headers: {
          Authorization: `Bearer ${sampleDeviceTok}`,
          Origin: "chrome-extension://abcdefghijklmnopabcdefghijklmnop"
        }
      });
      assert.equal(logoutRes.statusCode, 200);
      assert.equal(logoutRes.json?.ok, true);
      assert.equal(logoutRes.json?.tokenRevoked, true);

      const reuseRes = await httpRequest(backendPort, {
        path: "/api/profile",
        headers: {
          Authorization: `Bearer ${sampleDeviceTok}`,
          Origin: "chrome-extension://abcdefghijklmnopabcdefghijklmnop"
        }
      });
      assert.equal(reuseRes.statusCode, 401);
    });

    await check("AUD-01.2: getRequestUser checks isTokenRevokedAsync before authenticating jxa_at_ & logout revokes Google JWT", async () => {
      const tempTok = jwt.sign(
        { sub: "u_rev_1", email: "rev@example.com", role: "authenticated", email_confirmed_at: "2026-01-01T00:00:00Z", app_metadata: { provider: "google" } },
        jwtSecret,
        { expiresIn: "1h" }
      );
      const before = await httpRequest(backendPort, { path: "/api/profile", headers: { Authorization: `Bearer ${tempTok}` } });
      assert.equal(before.statusCode, 200);
      const out = await httpRequest(backendPort, { path: "/api/auth/logout", method: "POST", headers: { Authorization: `Bearer ${tempTok}` } });
      assert.equal(out.statusCode, 200);
      const after = await httpRequest(backendPort, { path: "/api/profile", headers: { Authorization: `Bearer ${tempTok}` } });
      assert.equal(after.statusCode, 401);
    });

    await check("AUD-01.3: extension-device-sessions.js revokeAccessToken & db.revokeExtensionDeviceByAccessHash unit tests", async () => {
      const { createDeviceSessions, revokeAccessToken } = require(path.join(REPO, "backend/extension-device-sessions.js"));
      const db = require(path.join(REPO, "backend/db.js"));

      // Non-PG non-prod safe no-op
      const noPgRes = await db.revokeExtensionDeviceByAccessHash("abc123hash");
      assert.equal(noPgRes, false);

      const recorded = [];
      const mockDb = {
        async revokeExtensionDeviceByAccessHash(hash) {
          recorded.push(hash);
          return true;
        }
      };
      const tok = "jxa_at_" + "B".repeat(43);
      const expectedHash = crypto.createHash("sha256").update(tok).digest("hex");

      const ok1 = await revokeAccessToken(tok, mockDb);
      assert.equal(ok1, true);
      assert.equal(recorded[0], expectedHash);

      const sessions = createDeviceSessions(mockDb);
      const ok2 = await sessions.revokeAccessToken(tok);
      assert.equal(ok2, true);
      assert.equal(recorded[1], expectedHash);

      assert.equal(await revokeAccessToken("not_a_device_token", mockDb), false);
      assert.equal(await revokeAccessToken("", mockDb), false);
    });

    await check("AUD-01.4: getRequestUser checks isTokenRevokedAsync on jxa_at_ even when deviceSessions.authenticate accepts (+ optional PG)", async () => {
      const syncSrc = fs.readFileSync(path.join(REPO, "backend/sync-server.js"), "utf8");
      const routesMatch = syncSrc.match(/const DEVICE_GET_ROUTES = [\s\S]*?const DEVICE_POST_ROUTES = new Set\(\[[\s\S]*?\]\);/);
      assert(routesMatch, "Could not locate DEVICE_GET_ROUTES / DEVICE_POST_ROUTES in sync-server.js");
      const getReqUserCode = extractFunctionBlock(syncSrc, "async function getRequestUser(req)");
      const auth = require(path.join(REPO, "backend/auth-handler.js"));

      let deviceAuthCalls = 0;
      const acceptingDeviceSessions = {
        async authenticate(_token, _origin) {
          deviceAuthCalls++;
          return { id: "u_dev_accept", email: "dev@example.com", name: "Dev", tier: "free" };
        }
      };
      const extOrigin = "chrome-extension://abcdefghijklmnopabcdefghijklmnop";
      const harness = vm.createContext({
        Set,
        URL,
        process,
        console,
        auth,
        deviceSessions: acceptingDeviceSessions,
        isExactExtensionOrigin: o => o === extOrigin,
        isProduction: false,
        verifyJwtLocally: async () => ({ decoded: null, hardReject: false }),
        verifySupabaseTokenRemote: async () => null,
        db: { recordSecurityEvent: async () => {} },
        jwt
      });
      vm.runInContext(`${routesMatch[0]}\n${getReqUserCode}\nthis.__getRequestUser = getRequestUser;`, harness);

      const tok = "jxa_at_" + "C".repeat(43);
      const req = {
        method: "GET",
        url: "/api/profile",
        headers: { authorization: `Bearer ${tok}`, origin: extOrigin }
      };

      const beforeUser = await harness.__getRequestUser(req);
      assert(beforeUser && beforeUser.id === "u_dev_accept" && beforeUser.deviceSession === true);
      assert.equal(deviceAuthCalls, 1);

      assert.equal(auth.revokeToken(tok), true);
      try {
        const afterUser = await harness.__getRequestUser(req);
        assert.equal(afterUser, null, "Revoked jxa_at_ must be rejected even when deviceSessions.authenticate would accept");
        assert.equal(deviceAuthCalls, 1, "deviceSessions.authenticate must not be called for revoked jxa_at_");
      } finally {
        auth.revokedTokens.delete(crypto.createHash("sha256").update(tok).digest("hex"));
      }

      if (process.env.TEST_DATABASE_URL) {
        const pgScript = `
          const assert = require("node:assert/strict");
          const crypto = require("node:crypto");
          const db = require("./backend/db.js");
          const { createDeviceSessions } = require("./backend/extension-device-sessions.js");
          (async () => {
            const ready = await db.probePgHealth({ reason: "aud01_pg_test" });
            assert.equal(ready, true, "TEST_DATABASE_URL must connect to PostgreSQL");
            const uid = "u_aud01_pg_" + Date.now();
            const origin = "chrome-extension://abcdefghijklmnopabcdefghijklmnop";
            const installId = crypto.randomUUID();
            const gSessId = crypto.randomUUID();
            try {
              await db.createUserOnSync({ id: uid, email: uid + "@example.com", name: "PG Test", role: "user", tier: "free" });
              const sessions = createDeviceSessions(db);
              const issued = await sessions.issue({
                user: { id: uid, email: uid + "@example.com" },
                installationId: installId,
                origin,
                googleSessionId: gSessId,
                googleIssuedAt: Date.now()
              });
              assert(issued && issued.accessToken && issued.accessToken.startsWith("jxa_at_"));
              const active = await sessions.authenticate(issued.accessToken, origin);
              assert(active && active.id === uid);
              const accessHash = crypto.createHash("sha256").update(issued.accessToken).digest("hex");
              const revoked = await db.revokeExtensionDeviceByAccessHash(accessHash);
              assert.equal(revoked, true);
              const after = await sessions.authenticate(issued.accessToken, origin);
              assert.equal(after, null);
            } finally {
              await db.deleteUser(uid).catch(() => {});
              await db.closeDatabase().catch(() => {});
            }
          })().catch(err => { console.error(err); process.exit(1); });
        `;
        const pgRes = spawnSync(process.execPath, ["-e", pgScript], {
          cwd: REPO,
          env: { ...process.env, DATABASE_URL: process.env.TEST_DATABASE_URL },
          encoding: "utf8"
        });
        assert.equal(pgRes.status, 0, `PG revokeExtensionDeviceByAccessHash test failed: ${pgRes.stderr || pgRes.stdout}`);
      }
    });

    // ------------------------------------------------------------------
    // AUD-02: Extension message authorization, prototype pollution, saveDefaultResume
    // ------------------------------------------------------------------
    console.log("\n--- [AUD-02] Extension Background Message Auth & Map Guards ---");
    await check("AUD-02: syncTrackerApp gated; saveCustomMap origin/proto/field/selector guards; saveDefaultResume filename sanitized", async () => {
      const store = new Map();
      const listeners = { onMessage: [], onMessageExternal: [] };
      const extId = "abcdefghijklmnopabcdefghijklmnop";
      const origChrome = globalThis.chrome;
      const origFetch = globalThis.fetch;
      const origNavLocks = globalThis.navigator && globalThis.navigator.locks;
      let locksPatched = false;
      if (globalThis.navigator) {
        try {
          Object.defineProperty(globalThis.navigator, "locks", {
            configurable: true,
            value: { request: async (_name, fn) => fn() }
          });
          locksPatched = true;
        } catch (_) {}
      }

      store.set("jobxapplyAccountId", "acc_test_1");
      store.set("jobxapplyToken", "tok_test_1");
      store.set("jobxapplyEmail", "user@example.com");
      store.set("jobxapplyActiveProfileId", "default");

      globalThis.chrome = {
        runtime: {
          id: extId,
          getManifest: () => ({ version: "0.2.16", name: "JobXApply" }),
          getURL: p => `chrome-extension://${extId}/${p}`,
          onInstalled: { addListener() {} },
          onStartup: { addListener() {} },
          onMessage: { addListener: fn => listeners.onMessage.push(fn) },
          onMessageExternal: { addListener: fn => listeners.onMessageExternal.push(fn) },
          sendMessage: () => Promise.resolve(),
          reload() {}
        },
        storage: {
          local: {
            setAccessLevel: async () => {},
            get(keys, cb) {
              const list = Array.isArray(keys) ? keys : (typeof keys === "string" ? [keys] : Object.keys(keys || {}));
              const out = {};
              for (const k of list) {
                if (store.has(k)) out[k] = store.get(k);
              }
              if (typeof cb === "function") cb(out);
              return Promise.resolve(out);
            },
            set(obj, cb) {
              for (const [k, v] of Object.entries(obj || {})) store.set(k, v);
              if (typeof cb === "function") cb();
              return Promise.resolve();
            },
            remove(keys, cb) {
              for (const k of (Array.isArray(keys) ? keys : [keys])) store.delete(k);
              if (typeof cb === "function") cb();
              return Promise.resolve();
            }
          },
          onChanged: { addListener() {} }
        },
        sidePanel: { setPanelBehavior: async () => {}, open: async () => {} },
        alarms: { create() {}, onAlarm: { addListener() {} } },
        contextMenus: { removeAll() {}, create() {}, onClicked: { addListener() {} } },
        tabs: {
          onActivated: { addListener() {} },
          onRemoved: { addListener() {} },
          query: async () => [],
          create: async () => ({}),
          get: async () => ({}),
          sendMessage: async () => ({})
        },
        windows: { WINDOW_ID_NONE: -1, onFocusChanged: { addListener() {} } },
        scripting: { executeScript: async () => [] }
      };

      globalThis.fetch = async (url) => {
        if (String(url).endsWith("/extension/session/verify")) {
          return { ok: true, json: async () => ({ accountId: "acc_test_1" }) };
        }
        return { ok: false, json: async () => ({}) };
      };

      try {
        await import(pathToFileURL(path.join(REPO, "extension/background.js")).href);
        await new Promise(r => setTimeout(r, 50));

        const callOnMessage = (msg, sender) => new Promise(resolve => {
          let responded = false;
          const ret = listeners.onMessage[0](msg, sender, resp => { responded = true; resolve(resp); });
          if (!ret && !responded) resolve({ noResponse: true });
        });
        const callExternal = (msg, sender) => new Promise(resolve => {
          let responded = false;
          const ret = listeners.onMessageExternal[0](msg, sender, resp => { responded = true; resolve(resp); });
          if (!ret && !responded) resolve({ noResponse: true });
        });

        // 1. jobxapply:syncTrackerApp rejected from web content script
        const syncRes = await callOnMessage(
          { type: "jobxapply:syncTrackerApp", app: { company: "Acme", role: "SWE" } },
          { id: extId, url: "https://evil.example/jobs", tab: { id: 1, url: "https://evil.example/jobs" } }
        );
        assert.equal(syncRes.ok, false);
        assert.match(syncRes.error, /Forbidden from content script/i);

        // 2. saveCustomMap rejects cross-domain sender
        const crossRes = await callOnMessage(
          { type: "jobxapply:saveCustomMap", domain: "lever.co", field: "fullName", selector: 'input[name="name"]' },
          { id: extId, url: "https://evil.example/form", tab: { id: 2, url: "https://evil.example/form" } }
        );
        assert.equal(crossRes.ok, false);

        // 3. saveCustomMap rejects __proto__, constructor, prototype
        for (const badKey of ["__proto__", "constructor", "prototype"]) {
          const protoField = await callOnMessage(
            { type: "jobxapply:saveCustomMap", domain: "lever.co", field: badKey, selector: "input" },
            { id: extId, url: "https://jobs.lever.co/acme/1", tab: { id: 3, url: "https://jobs.lever.co/acme/1" } }
          );
          assert.equal(protoField.ok, false);

          const protoDom = await callOnMessage(
            { type: "jobxapply:saveCustomMap", domain: badKey, field: "fullName", selector: "input" },
            { id: extId, url: `chrome-extension://${extId}/popup.html` }
          );
          assert.equal(protoDom.ok, false);
        }

        // 4. saveCustomMap rejects non-allowlisted field & unsafe selector
        const badFieldRes = await callOnMessage(
          { type: "jobxapply:saveCustomMap", domain: "lever.co", field: "evilNonAllowlisted", selector: "input" },
          { id: extId, url: "https://jobs.lever.co/acme/1", tab: { id: 4, url: "https://jobs.lever.co/acme/1" } }
        );
        assert.equal(badFieldRes.ok, false);

        const badSelRes = await callOnMessage(
          { type: "jobxapply:saveCustomMap", domain: "lever.co", field: "fullName", selector: "<script>alert(1)</script>" },
          { id: extId, url: "https://jobs.lever.co/acme/1", tab: { id: 5, url: "https://jobs.lever.co/acme/1" } }
        );
        assert.equal(badSelRes.ok, false);

        // 5. saveCustomMap allows valid matching-origin field
        const goodMapRes = await callOnMessage(
          { type: "jobxapply:saveCustomMap", domain: "lever.co", field: "fullName", selector: 'input[name="name"]' },
          { id: extId, url: "https://jobs.lever.co/acme/1", tab: { id: 6, url: "https://jobs.lever.co/acme/1" } }
        );
        assert.equal(goodMapRes.ok, true, `goodMapRes failed: ${goodMapRes.error}`);
        const savedMaps = store.get("jobxapplyCustomMaps");
        assert.equal(Object.getPrototypeOf(savedMaps), null);
        assert.equal(savedMaps["lever.co"].fullName, 'input[name="name"]');

        // 6. saveDefaultResume sanitizes filename
        const pdfB64 = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF").toString("base64");
        const resumeRes = await callExternal({
          type: "jobxapply:saveDefaultResume",
          webToken: "web_tok_1",
          email: "user@example.com",
          persona: "default",
          fileName: "../../evil\x00dir/my_resume\n.pdf",
          fileData: pdfB64
        }, { origin: "https://jobxapply.netlify.app", url: "https://jobxapply.netlify.app/profile-setup.html" });
        assert.equal(resumeRes.ok, true, `resumeRes failed: ${resumeRes.error}`);
        const storedResumes = store.get("jobxapplyDefaultResumes");
        const savedName = storedResumes.byPersona.default.fileName;
        assert(!savedName.includes("/") && !savedName.includes("\\") && !savedName.includes(".."));
        assert(!/[\x00-\x1f]/.test(savedName));
        assert(savedName.endsWith(".pdf"));
      } finally {
        globalThis.chrome = origChrome;
        globalThis.fetch = origFetch;
        if (locksPatched && globalThis.navigator) {
          try {
            Object.defineProperty(globalThis.navigator, "locks", { configurable: true, value: origNavLocks });
          } catch (_) {}
        }
      }
    });

    // ------------------------------------------------------------------
    // AUD-03: Zero localStorage jxa_passcode & single showPasscodeModal
    // ------------------------------------------------------------------
    console.log("\n--- [AUD-03] Passcode Session Hygiene & Modal Deduplication ---");
    await check("AUD-03.1: Zero localStorage.*jxa_passcode writes/reads across frontend/ & single showPasscodeModal & setRole removed", async () => {
      const files = walkFiles(FRONTEND, [".js", ".html"]);
      const leaks = [];
      for (const f of files) {
        const src = fs.readFileSync(f, "utf8");
        if (/localStorage\.(?:getItem|setItem)\(\s*['"]jxa_passcode['"]/.test(src)) {
          leaks.push(path.relative(REPO, f));
        }
      }
      assert.deepEqual(leaks, [], `Found localStorage jxa_passcode access in: ${leaks.join(", ")}`);

      const shellSrc = fs.readFileSync(path.join(FRONTEND, "shared-shell.js"), "utf8");
      const modalMatches = shellSrc.match(/function\s+showPasscodeModal\s*\(/g) || [];
      assert.equal(modalMatches.length, 1, `Expected 1 showPasscodeModal, found ${modalMatches.length}`);
      assert(!/function\s+setRole\s*\(/.test(shellSrc), "Dead setRole() should be removed from shared-shell.js");
    });

    // ------------------------------------------------------------------
    // Launch headless Edge once for real-browser DOM/JS checks (AUD-03..AUD-10)
    // ------------------------------------------------------------------
    browser = await chromium.launch({ channel: "msedge", headless: true });

    await check("AUD-03.2: Browser sessionStorage passcode helpers purge legacy localStorage jxa_passcode", async () => {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${frontendPort}/index.html`);
      await page.evaluate(() => {
        localStorage.setItem("jxa_passcode", "legacy_secret_hash");
      });
      await page.addScriptTag({ url: `http://127.0.0.1:${frontendPort}/shared-shell.js` });
      const res = await page.evaluate(() => {
        window.setSessionPasscode("sess_hash_123");
        const got = window.getSessionPasscode();
        const lsAfterSet = localStorage.getItem("jxa_passcode");
        const ssAfterSet = sessionStorage.getItem("jxa_passcode");
        window.clearSessionPasscode();
        const ssAfterClear = sessionStorage.getItem("jxa_passcode");
        return { got, lsAfterSet, ssAfterSet, ssAfterClear };
      });
      await ctx.close();
      assert.equal(res.got, "sess_hash_123");
      assert.equal(res.lsAfterSet, null);
      assert.equal(res.ssAfterSet, "sess_hash_123");
      assert.equal(res.ssAfterClear, null);
    });

    // ------------------------------------------------------------------
    // AUD-04: Magic-byte verification across all 10 docKeys + gov-resizer + contact-2
    // ------------------------------------------------------------------
    console.log("\n--- [AUD-04] Magic-Byte Validation on Uploads ---");
    await check("AUD-04.1: profile-setup-1.js rejects spoofed bytes & unknown docKeys across all 10 docKeys", async () => {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await page.addInitScript(() => {
        localStorage.setItem("jxa_token", "dummy_tok");
        localStorage.setItem("jxa_user_email", "user@example.com");
      });
      await page.route("**/api/**", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, profile: {}, tier: "free" }) }));
      await page.goto(`http://127.0.0.1:${frontendPort}/profile-setup.html`, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => typeof handleDocUpload === "function" && typeof DOC_UPLOAD_RULES === "object");
      const out = await page.evaluate(async () => {
        window.__toasts = [];
        window.showToast = (m, t) => window.__toasts.push({ m, t });
        const expectedKeys = [
          "profilePhoto_doc", "diploma_doc", "edu10_doc", "edu12_doc", "eduGrad_doc",
          "eduPG_doc", "eduPhD_doc", "collegeId_doc", "govtId_doc", "masterResume_doc"
        ];
        const actualKeys = Object.keys(DOC_UPLOAD_RULES || {});
        const fakeHtml = new File(["<html><script>alert(1)</script></html>"], "fake.png", { type: "image/png" });
        const fakePdf = new File(["<html><script>alert(1)</script></html>"], "fake.pdf", { type: "application/pdf" });
        const fakeSvg = new File(["<svg onload=alert(1)></svg>"], "evil.png", { type: "image/png" });

        for (const k of expectedKeys) {
          const spoof = k === "profilePhoto_doc" ? fakeSvg : (k === "masterResume_doc" ? fakePdf : fakeHtml);
          await handleDocUpload(spoof, k, "status-el");
        }
        await handleDocUpload(fakePdf, "evil_unlisted_doc", "status-el");
        const countAfterSpoofs = Object.keys(uploadedDocs).length;

        const validPng = new File([new Uint8Array([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0])], "ok.png", { type: "image/png" });
        const validPdf = new File(["%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF"], "ok.pdf", { type: "application/pdf" });
        await handleDocUpload(validPng, "profilePhoto_doc", "status-el");
        await handleDocUpload(validPdf, "masterResume_doc", "status-el");
        await new Promise(r => setTimeout(r, 150));
        return {
          actualKeys,
          expectedKeys,
          countAfterSpoofs,
          toastCount: window.__toasts.length,
          hasPhoto: Boolean(uploadedDocs.profilePhoto_doc),
          hasResume: Boolean(uploadedDocs.masterResume_doc)
        };
      });
      await ctx.close();
      assert.deepEqual(out.actualKeys.sort(), out.expectedKeys.sort());
      assert.equal(out.countAfterSpoofs, 0);
      assert(out.toastCount >= 11);
      assert.equal(out.hasPhoto, true);
      assert.equal(out.hasResume, true);
    });

    await check("AUD-04.2: gov-resizer.js & contact-2.js validate image magic bytes", async () => {
      const govSrc = fs.readFileSync(path.join(FRONTEND, "assets/js/pages/gov-resizer.js"), "utf8");
      const contactSrc = fs.readFileSync(path.join(FRONTEND, "assets/js/pages/contact-2.js"), "utf8");

      const toBuf = arr => Uint8Array.from(arr).buffer;
      const govCtx = vm.createContext({ Uint8Array });
      vm.runInContext(govSrc.match(/function isValidImageHeader[\s\S]*?\n\s*\}/)[0], govCtx);
      assert.equal(govCtx.isValidImageHeader(Uint8Array.from(Buffer.from("<html><script>alert(1)</script></html>")).buffer), false);
      assert.equal(govCtx.isValidImageHeader(toBuf([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A])), true);
      assert.equal(govCtx.isValidImageHeader(toBuf([0xFF, 0xD8, 0xFF, 0xE0])), true);
      assert.equal(govCtx.isValidImageHeader(Uint8Array.from(Buffer.from("RIFF1234WEBP")).buffer), true);

      const contactCtx = vm.createContext({ Uint8Array });
      vm.runInContext(contactSrc.match(/function hasValidImageMagic[\s\S]*?\n\}/)[0], contactCtx);
      assert.equal(contactCtx.hasValidImageMagic(Uint8Array.from(Buffer.from("<svg onload=alert(1)>")).buffer, "image/png"), false);
      assert.equal(contactCtx.hasValidImageMagic(toBuf([0x89, 0x50, 0x4E, 0x47]), "image/png"), true);
      assert.equal(contactCtx.hasValidImageMagic(toBuf([0xFF, 0xD8, 0xFF, 0xE0]), "image/jpeg"), true);
    });

    // ------------------------------------------------------------------
    // AUD-05: DOM XSS sinks & HTML fallback checks
    // ------------------------------------------------------------------
    console.log("\n--- [AUD-05] Frontend DOM XSS & Markup Safety ---");
    await check("AUD-05.1: resume-studio.js uses DOMParser without executing onerror/script & strips unsafe href", async () => {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${frontendPort}/index.html`);
      await page.addScriptTag({ url: `http://127.0.0.1:${frontendPort}/assets/js/resume-studio.js` });
      const res = await page.evaluate(() => {
        window.__xssFired = false;
        const dirty = '<div data-sec="summary"><img src=x onerror="window.__xssFired=true"><script>window.__xssFired=true</script><a href="javascript:alert(1)">bad</a><a href="https://example.com">good</a><p>Clean</p></div>';
        const out = window.JobXApplyResumeStudio.sanitizeVisualHtml(dirty);
        const svgOut = window.JobXApplyResumeStudio.sanitizeVisualHtml("<svg><script>x</script>leaked</svg>");
        return { out, svgOut, xssFired: window.__xssFired };
      });
      await ctx.close();
      assert.equal(res.xssFired, false);
      assert(!res.out.includes("<script") && !res.out.includes("onerror") && !res.out.includes("javascript:"));
      assert(res.out.includes('href="https://example.com"') && res.out.includes("noopener noreferrer"));
      assert(!res.svgOut.includes("<svg") && !res.svgOut.includes("<script") && !res.svgOut.includes("leaked"), `Unexpected SVG/script leak: ${res.svgOut}`);
    });

    await check("AUD-05.2: cover-letter-2.js fails closed without DOMPurify & escapes missingKeywords", async () => {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await page.setContent(`
        <div id="main-nav"></div><div id="console"></div><button id="gen-btn"></button>
        <div id="letter-preview-content"></div><pre id="latex-code-content"></pre>
        <input id="opt-enclosure" type="checkbox"><div id="enclosure-text-row"></div>
        <select id="template-select"><option value="01">01</option></select>
        <input id="company-input"><input id="role-input"><input id="recipient-name">
        <input id="recipient-title"><input id="recipient-address"><input id="subject-input">
        <input id="opt-subject" type="checkbox"><input id="enclosure-input">
        <textarea id="jd-input"></textarea><select id="summary-select"></select>
        <span id="ats-score-badge"></span><div id="ats-score-bar"></div>
        <ul id="ats-suggestions"></ul>
      `);
      await page.evaluate(() => {
        window.DOMPurify = undefined;
        window.requireAuth = () => true;
        window.renderNav = () => {};
        window.loadProfile = async () => ({ profile: {} });
        window.fitPreview = () => {};
        window.__clXssFired = false;
      });
      const clSrc = fs.readFileSync(path.join(FRONTEND, "assets/js/pages/cover-letter-2.js"), "utf8");
      await page.addScriptTag({ content: clSrc + "\nwindow.__testSetSafe = setSafeRichPreviewHtml; window.__testUpdateAts = updateAtsScore;" });
      const res = await page.evaluate(() => {
        const preview = document.getElementById("letter-preview-content");
        window.__testSetSafe(preview, '<p>Hello</p><img src=x onerror="window.__clXssFired=true"><script>window.__clXssFired=true</script>');
        const imgCount = preview.querySelectorAll("img, script").length;
        const previewText = preview.textContent;

        document.getElementById("jd-input").value = "Requirements: <img src=x onerror=alert(1)> kubernetes";
        window.__testUpdateAts();
        const sugEl = document.getElementById("ats-suggestions");
        const sugImgs = sugEl.querySelectorAll("img, script").length;
        return { xssFired: window.__clXssFired, imgCount, previewText, sugImgs, sugText: sugEl.textContent };
      });
      await ctx.close();
      assert.equal(res.xssFired, false);
      assert.equal(res.imgCount, 0);
      assert(res.previewText.includes("Hello") && !res.previewText.includes("<p>"));
      assert.equal(res.sugImgs, 0);
    });

    await check("AUD-05.3: ats-checker.js preserves <mark> attributes across matched+missing passes", async () => {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await page.setContent('<div id="pane"></div>');
      const atsSrc = fs.readFileSync(path.join(FRONTEND, "assets/js/pages/ats-checker.js"), "utf8");
      const escMatch = atsSrc.match(/function escapeRegex\([\s\S]*?\n\}/);
      const renderMatch = atsSrc.match(/function renderHighlightedKeywords\([\s\S]*?\n\}/);
      assert(escMatch && renderMatch, "Could not locate escapeRegex / renderHighlightedKeywords in ats-checker.js");
      await page.addScriptTag({ content: `${escMatch[0]}\n${renderMatch[0]}\nwindow.__renderKw = renderHighlightedKeywords;` });
      const res = await page.evaluate(() => {
        const pane = document.getElementById("pane");
        window.__renderKw(pane, "We use Kubernetes and Docker with data engineering and hit metrics.", [
          { kw: "kubernetes", cls: "kw-hit", title: "Matched keyword", includeDataKeyword: true },
          { kw: "hit", cls: "kw-miss", title: "Missing keyword", includeDataKeyword: false },
          { kw: "data", cls: "kw-miss", title: "Missing keyword", includeDataKeyword: false }
        ]);
        const marks = Array.from(pane.querySelectorAll("mark")).map(m => ({
          cls: m.className,
          title: m.title,
          dk: m.getAttribute("data-keyword"),
          text: m.textContent
        }));
        return { html: pane.innerHTML, marks };
      });
      await ctx.close();
      assert(!res.html.includes("&lt;mark") && !res.html.includes('class="kw-<mark'));
      assert(res.marks.some(m => m.cls === "kw-hit" && m.dk === "Kubernetes" && m.title === "Matched keyword"));
      assert(res.marks.some(m => m.cls === "kw-miss" && m.text === "data"));
    });

    await check("AUD-05.4: apply-sandbox.js, settings-2.js, contact-2.js & admin-feedback.js neutralize HTML/unsafe URLs", async () => {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await page.setContent(`
        <div id="sandbox-log"></div>
        <div id="toast-container"></div>
        <div id="m-id"></div><div id="m-subject"></div><div id="m-message"></div>
        <select id="m-status"><option value="new">new</option><option value="open">open</option></select>
        <textarea id="m-notes"></textarea><div id="m-save-msg"></div>
        <div id="m-meta"></div>
        <div id="m-shots-wrap"><div id="m-shots"></div></div>
        <div id="fb-modal"></div>
        <div id="fb-lightbox"><img id="fb-lightbox-img"></div>
      `);
      const applySrc = fs.readFileSync(path.join(FRONTEND, "assets/js/pages/apply-sandbox.js"), "utf8");
      const addLogCode = applySrc.match(/function addLog[\s\S]*?\n\}/)[0];
      const settingsSrc = fs.readFileSync(path.join(FRONTEND, "assets/js/pages/settings-2.js"), "utf8");
      const showToastCode = settingsSrc.match(/function showToast[\s\S]*?\n\}/)[0];
      const adminFbSrc = fs.readFileSync(path.join(FRONTEND, "admin/admin-feedback.js"), "utf8");
      const omStart = adminFbSrc.indexOf("function openDetail(id) {");
      const omEnd = adminFbSrc.indexOf("document.getElementById('m-close')");
      assert(omStart !== -1 && omEnd > omStart, "Could not extract openDetail from admin-feedback.js");
      const openDetailCode = adminFbSrc.slice(omStart, omEnd);

      await page.addScriptTag({
        content: `
          window.__xss = false;
          window.escHtml = s => String(s || "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
          const CAT_LABELS = { bug: "Bug" };
          let activeFeedbackId = null;
          let currentFeedbacks = [];
          function getEl(id) { return document.getElementById(id); }
          ${addLogCode}
          ${showToastCode}
          ${openDetailCode}
          window.__testAddLog = addLog;
          window.__testShowToast = showToast;
          window.__testOpenModal = (fb) => { currentFeedbacks = [fb]; openDetail(fb.id); };
        `
      });

      const res = await page.evaluate(() => {
        window.__testAddLog('<img src=x onerror="window.__xss=true"><script>window.__xss=true</script>');
        const sbImgs = document.getElementById("sandbox-log").querySelectorAll("img, script").length;

        window.__testShowToast('<img src=x onerror="window.__xss=true"><script>window.__xss=true</script>');
        const toastImgs = document.getElementById("toast-container").querySelectorAll("img, script").length;
        const toastText = document.getElementById("toast-container").textContent;

        window.__testOpenModal({
          id: "fb_1",
          category: "bug",
          status: "open",
          subject: "Test",
          message: "<img src=x onerror=alert(1)>",
          createdAt: Date.now(),
          screenshots: [
            { name: "evil.html", dataUrl: "data:text/html,<script>window.__xss=true</script>" },
            { name: "js.png", dataUrl: "javascript:alert(1)" },
            { name: "ok.png", dataUrl: "data:image/png;base64,iVBORw0KGgo=" }
          ]
        });
        const shotImgs = Array.from(document.querySelectorAll("#m-shots img")).map(i => i.src);
        const shotText = document.getElementById("m-shots").textContent;
        return { xss: window.__xss, sbImgs, toastImgs, toastText, shotImgs, shotText };
      });
      await ctx.close();
      assert.equal(res.xss, false);
      assert.equal(res.sbImgs, 0);
      assert.equal(res.toastImgs, 0);
      assert(res.toastText.includes("<img src=x"));
      assert.equal(res.shotImgs.length, 1);
      assert(res.shotImgs[0].startsWith("data:image/png;base64,"));
      assert(res.shotText.includes("Invalid image blocked"));

      assert(!showToastCode.includes("innerHTML"));
      const contactSrc = fs.readFileSync(path.join(FRONTEND, "assets/js/pages/contact-2.js"), "utf8");
      assert(!/statusEl\.innerHTML\s*=/.test(contactSrc));

      // Execute contact-2.js error status rendering in Playwright (inert text rendering)
      const contactCtx = await browser.newContext();
      const contactPage = await contactCtx.newPage();
      await contactPage.route("**/api/feedback", route => route.fulfill({
        status: 400,
        contentType: "application/json",
        body: JSON.stringify({ ok: false, error: '<img src=x onerror="window.__contactXss=true">Bad input' })
      }));
      await contactPage.goto(`http://127.0.0.1:${frontendPort}/contact.html`, { waitUntil: "domcontentloaded" });
      await contactPage.evaluate(() => { window.__contactXss = false; });
      await contactPage.fill("#fb-name", "Tester");
      await contactPage.fill("#fb-email", "tester@example.com");
      await contactPage.fill("#fb-subject", "Test Subject");
      await contactPage.fill("#fb-message", "Test feedback message body");
      await contactPage.click("#fb-submit-btn");
      await contactPage.waitForFunction(() => {
        const el = document.getElementById("form-status");
        return el && el.classList.contains("warn") && el.textContent.includes("Bad input");
      });
      const contactRes = await contactPage.evaluate(() => {
        const el = document.getElementById("form-status");
        return {
          xssFired: Boolean(window.__contactXss),
          imgOrScriptCount: el.querySelectorAll("img, script").length,
          text: el.textContent
        };
      });
      await contactCtx.close();
      assert.equal(contactRes.xssFired, false);
      assert.equal(contactRes.imgOrScriptCount, 0);
      assert(contactRes.text.includes('<img src=x onerror="window.__contactXss=true">Bad input'));
    });

    // ------------------------------------------------------------------
    // AUD-06: Single-pass LaTeX escaping (sync-server, cover-letter-2, extension)
    // ------------------------------------------------------------------
    console.log("\n--- [AUD-06] LaTeX Backslash Single-Pass Escaping ---");
    await check("AUD-06: sync-server.js, cover-letter-2.js & extension/cover-letter-engine.js escape \\ without \\textbackslash\\{\\}", async () => {
      // 1. extension/cover-letter-engine.js
      globalThis.window = globalThis;
      const clExtMod = await import(pathToFileURL(path.join(REPO, "extension/cover-letter-engine.js")).href);
      const extEngine = clExtMod.default || globalThis.CoverLetterEngine;
      assert.equal(extEngine.escapeLatex("a\\b{c}\x00\x07"), "a\\textbackslash{}b\\{c\\}");
      const extData = extEngine.buildCoverLetterData({
        fullName: "Alice \\& Co {dev}\x00\x07",
        email: "alice@example.com"
      }, { templateId: "01", companyName: "Corp_{1}", role: "Eng" });
      const extTex = extEngine.compileLaTeX(extData);
      assert(extTex.includes("\\textbackslash{}"), "Extension LaTeX missing \\textbackslash{}");
      assert(!extTex.includes("\\textbackslash\\{\\}"), "Extension LaTeX double-escaped braces!");
      assert(!/[\x00-\x08\x0b-\x1f\x7f]/.test(extTex), "Extension LaTeX retained control chars");

      // 2. frontend/assets/js/pages/cover-letter-2.js
      const feSrc = fs.readFileSync(path.join(FRONTEND, "assets/js/pages/cover-letter-2.js"), "utf8");
      const feFn = feSrc.match(/function escapeLatex\([\s\S]*?\n\}/)[0];
      const feCtx = vm.createContext({});
      vm.runInContext(feFn, feCtx);
      const feOut = feCtx.escapeLatex("a\\b{c}\x00\x07");
      assert.equal(feOut, "a\\textbackslash{}b\\{c\\}");

      // 3. backend/sync-server.js (/api/cover-letter/generate)
      const beRes = await httpRequest(backendPort, {
        path: "/api/cover-letter/generate",
        method: "POST"
      }, {
        templateId: "01",
        preview: true,
        data: { fullName: "Alice \\ {braces}\x00\x07", email: "alice@example.com", companyName: "Co", role: "SWE" }
      });
      assert.equal(beRes.statusCode, 200);
      assert(beRes.data.includes("\\textbackslash{}"), "Backend LaTeX missing \\textbackslash{}");
      assert(!beRes.data.includes("\\textbackslash\\{\\}"), "Backend LaTeX double-escaped braces!");
    });

    // ------------------------------------------------------------------
    // AUD-07: Malformed JSON 400, ReDoS, Proto Pollution, CRLF, Profile extra bounds
    // ------------------------------------------------------------------
    console.log("\n--- [AUD-07] Backend Input Validation & Sanitization ---");
    await check("AUD-07.1: Malformed JSON returns 400 on admin portal/checkout routes; ReDoS & proto keys rejected", async () => {
      for (const p of [
        "/api/admin/portals/testportal/draft",
        "/api/admin/portals/testportal/publish",
        "/api/admin/portals/testportal/rollback",
        "/api/admin/checkout-override",
        "/api/admin/payments/reconcile"
      ]) {
        const r = await httpRequest(backendPort, { path: p, method: "POST", headers: adminHdr }, "{bad json");
        assert.equal(r.statusCode, 400, `Expected 400 on malformed JSON for ${p}, got ${r.statusCode}`);
      }

      for (const redos of ["^(a+)+$", "^https://(a|aa)+\\.com$", "^(\\w+){2,}$", "^(.*)\\1$", "((a|aa))+", ".*.*.*.*.*!$", "a+a+a+a+a+a+b"]) {
        const r = await httpRequest(backendPort, { path: "/api/admin/portals/testportal/draft", method: "POST", headers: adminHdr }, {
          urlPattern: redos, fields: { fullName: "input" }
        });
        assert.equal(r.statusCode, 400, `Expected 400 for ReDoS pattern ${redos}, got ${r.statusCode}`);
      }

      const validPortalRes = await httpRequest(backendPort, { path: "/api/admin/portals/testportal/draft", method: "POST", headers: adminHdr }, {
        urlPattern: "^https://.*greenhouse.*", fields: { fullName: "input[name='name']" }
      });
      assert.equal(validPortalRes.statusCode, 200, `Expected 200 for valid urlPattern, got ${validPortalRes.statusCode}`);

      const protoPortalRes = await httpRequest(backendPort, { path: "/api/admin/portals/__proto__/draft", method: "POST", headers: adminHdr }, {
        urlPattern: "^https://example\\.com/.*", fields: { fullName: "input" }
      });
      assert.equal(protoPortalRes.statusCode, 400, `Expected 400 for __proto__ portal key, got ${protoPortalRes.statusCode}`);

      // __proto__ / constructor / prototype rejected in role-presets and validatePortalFields
      const badPreset = await httpRequest(backendPort, { path: "/api/admin/role-presets", method: "POST", headers: adminHdr }, {
        key: "__proto__", name: "Evil"
      });
      assert.equal(badPreset.statusCode, 400);

      const badField = await httpRequest(backendPort, {
        path: "/api/admin/portals/testportal/draft",
        method: "POST",
        headers: adminHdr
      }, '{"urlPattern":"^https://example\\\\.com/.*","fields":{"__proto__":"input","constructor":"input"}}');
      assert.equal(badField.statusCode, 400);
    });

    await check("AUD-07.2: /api/feedback & email-service.js strip CR/LF and validate metadata", async () => {
      const badMetaArr = await httpRequest(backendPort, { path: "/api/feedback", method: "POST" }, {
        category: "bug", subject: "Valid subj", message: "Valid message body", metadata: ["not", "plain"]
      });
      assert.equal(badMetaArr.statusCode, 400);

      const badMetaBig = await httpRequest(backendPort, { path: "/api/feedback", method: "POST" }, {
        category: "bug", subject: "Valid subj", message: "Valid message body", metadata: { huge: "x".repeat(2500) }
      });
      assert.equal(badMetaBig.statusCode, 400);

      const crlfRes = await httpRequest(backendPort, { path: "/api/feedback", method: "POST" }, {
        category: "bug", subject: "Valid subj", message: "Valid message body",
        reporterEmail: "clean@example.com\r\n", metadata: { source: "test\r\nline" }
      });
      assert.equal(crlfRes.statusCode, 201);

      const adminFbRes = await httpRequest(backendPort, { path: "/api/admin/feedback", headers: adminHdr });
      assert.equal(adminFbRes.statusCode, 200);
      const storedFb = (adminFbRes.json?.feedbacks || []).find(f => f.id === crlfRes.json?.id);
      assert(storedFb, "Submitted feedback record not found in GET /api/admin/feedback");
      assert.equal(storedFb.reporterEmail, "clean@example.com");
      assert(!/[\r\n]/.test(storedFb.reporterEmail));
      assert(!/[\r\n]/.test(String(storedFb.metadata?.source || "")));

      const emailSvc = require(path.join(REPO, "backend/email-service.js"));
      let capturedBody = null;
      const sendRes = await emailSvc.sendEmail({
        to: "ok@example.com",
        subject: "Hello\r\nBcc: evil@attacker.com\x00",
        html: "<p>Hi</p>",
        text: "Hi",
        fetchImpl: async (_url, opts) => {
          capturedBody = JSON.parse(opts.body);
          return { ok: true, json: async () => ({ id: "msg_1" }) };
        }
      });
      assert.equal(sendRes.ok, true);
      assert(!/[\r\n\x00]/.test(capturedBody.subject));
      const badTo = await emailSvc.sendEmail({ to: "bad\r\n@example.com", subject: "Subj", html: "<p>x</p>", text: "x" });
      assert.equal(badTo.ok, false);
    });

    await check("AUD-07.3: normalizeProfile bounds extra keys to 64 while preserving skillGroups/educationEntries/aadhaar/pan/language", async () => {
      await httpRequest(backendPort, { path: "/api/legal/accept", method: "POST", headers: userHdr }, {
        acceptTerms: true, acceptPrivacy: true, ageConfirmed18Plus: true, analyticsOptIn: false
      });
      const manyExtras = {
        fullName: "Jane Test",
        skillGroups: [{ group: "Core", items: ["Node.js"] }],
        educationEntries: [{ level: "UG", institution: "IIT" }],
        aadhaar: "1234",
        pan: "ABCDE1234F",
        language: "English"
      };
      for (let i = 0; i < 80; i++) {
        manyExtras[`customExtra_${i}`] = `v${i}`;
      }
      manyExtras["invalid space key!"] = "dropped";

      const saveRes = await httpRequest(backendPort, { path: "/api/profile", method: "POST", headers: userHdr }, {
        profile: manyExtras
      });
      assert.equal(saveRes.statusCode, 200);
      const readRes = await httpRequest(backendPort, { path: "/api/profile", headers: userHdr });
      assert.equal(readRes.statusCode, 200);
      const p = readRes.json.profile;
      assert(Array.isArray(p.skillGroups) && p.skillGroups.length === 1);
      assert(Array.isArray(p.educationEntries) && p.educationEntries.length === 1);
      assert.equal(p.aadhaar, "1234");
      assert.equal(p.pan, "ABCDE1234F");
      assert.equal(p.language, "English");
      assert.equal(p["invalid space key!"], undefined);
      const storedExtraCount = Object.keys(p).filter(k => k.startsWith("customExtra_")).length;
      assert(storedExtraCount <= 64, `Expected <=64 customExtra keys, got ${storedExtraCount}`);
    });

    // ------------------------------------------------------------------
    // AUD-08: Host header check, /api/admin/login rate limit, role guard, legacy cookie
    // ------------------------------------------------------------------
    console.log("\n--- [AUD-08] Host Header, Admin Rate Limit, Role Guard & Legacy Cookie ---");
    await check("AUD-08.1: /health & /api/health reject invalid Host with 400", async () => {
      for (const pathCheck of ["/health", "/api/health"]) {
        for (const badHost of ["bad host", "evil.com?foo=bar", "evil.com#frag"]) {
          const raw = await rawHttp(backendPort, `GET ${pathCheck} HTTP/1.1\r\nHost: ${badHost}\r\nConnection: close\r\n\r\n`);
          const statusLine = raw.split("\r\n")[0];
          assert(statusLine.includes("400"), `Expected 400 for ${pathCheck} with Host '${badHost}', got ${statusLine}`);
        }
      }
    });

    await check("AUD-08.2: POST /api/admin/login rate-limits repeated attempts (429)", async () => {
      let saw429 = false;
      for (let i = 0; i < 15; i++) {
        const r = await httpRequest(backendPort, { path: "/api/admin/login", method: "POST" }, {
          email: "ratecheck@example.com", password: "wrong"
        });
        if (r.statusCode === 429) { saw429 = true; break; }
      }
      assert.equal(saw429, true, "Expected 429 rate-limit response on /api/admin/login");
    });

    await check("AUD-08.3: Non-admin email with forged role: admin JWT is denied (403) on admin routes", async () => {
      const r = await httpRequest(backendPort, { path: "/api/admin/stats", headers: { Authorization: `Bearer ${nonAdminForgedToken}` } });
      assert.equal(r.statusCode, 403);
    });

    await check("AUD-08.4: auth-handler.js legacy cookies include ; Secure and hide raw err.message", async () => {
      const authSrc = fs.readFileSync(path.join(REPO, "backend/auth-handler.js"), "utf8");
      const cookieLines = authSrc.match(/Set-Cookie", `token=\$\{[^`]+`/g) || [];
      assert(cookieLines.length >= 2 && cookieLines.every(l => l.includes("; Secure;")), "Missing ; Secure flag on legacy auth cookie");
      assert(!authSrc.includes("err.message"), "auth-handler.js must not leak raw err.message");
    });

    // ------------------------------------------------------------------
    // AUD-09: content.js postMessage origin & PDF filename; workspace-page double-decode
    // ------------------------------------------------------------------
    console.log("\n--- [AUD-09] Content Script Origin, Filename & Workspace Double-Decode ---");
    await check("AUD-09.1: content.js avoids postMessage(*), checks origin, and sanitizes PDF filename", async () => {
      const contentSrc = fs.readFileSync(path.join(REPO, "extension/content.js"), "utf8");
      assert(!/window\.postMessage\([^)]*,\s*['"]\*['"]\s*\)/.test(contentSrc), "Found wildcard window.postMessage(..., '*')");
      const fnMatch = contentSrc.match(/const sanitizePdfFileName = \(rawName, fallback\) => \{[\s\S]*?\n\s*\};/);
      assert(fnMatch, "sanitizePdfFileName missing in content.js");
      const ctx = vm.createContext({});
      vm.runInContext(fnMatch[0] + "\nthis.__san = sanitizePdfFileName;", ctx);
      const cleaned = ctx.__san("../../evil\x00dir/bad\nname.pdf", "Resume.pdf");
      assert(!cleaned.includes("/") && !cleaned.includes("\\") && !cleaned.includes("..") && !/[\x00-\x1f]/.test(cleaned));
      assert(cleaned.endsWith(".pdf"));
    });

    await check("AUD-09.2: extension/workspace-page.js prevents &amp;lt;script&amp;gt; double-decode bypass", async () => {
      const origFetch = globalThis.fetch;
      globalThis.fetch = async () => ({
        ok: true,
        json: async () => ({
          id: 123,
          title: "Backend Eng",
          company_name: "Acme",
          location: { name: "Remote" },
          content: "&amp;lt;script&amp;gt;alert(1)&amp;lt;/script&amp;gt;<p>Requirements: Node.js experience and SQL skills.</p>"
        })
      });
      try {
        const wsMod = await import(pathToFileURL(path.join(REPO, "extension/workspace-page.js")).href);
        const res = await wsMod.fetchGreenhousePosting("https://boards.greenhouse.io/acme/jobs/123");
        assert(res && typeof res.description === "string");
        assert(!res.description.includes("<script") && !res.description.includes("alert(1)"), `Unexpected script leak: ${res.description}`);
        assert(res.description.includes("Requirements: Node.js experience"));
      } finally {
        globalThis.fetch = origFetch;
      }
    });

    // ------------------------------------------------------------------
    // AUD-10: acquisition, auth-callback TDZ, onboarding noopener, auth.js redirect, CSV, receipt CSP
    // ------------------------------------------------------------------
    console.log("\n--- [AUD-10] Functional & Security Bug Regressions ---");
    await check("AUD-10.1: acquisition.js classifyObservedAttribution handles paid utmMedium cleanly", async () => {
      const acq = require(path.join(REPO, "backend/acquisition.js"));
      const r1 = acq.classifyObservedAttribution({ utmMedium: "cpc", utmSource: "google", utmCampaign: "brand" });
      const r2 = acq.classifyObservedAttribution({ utmMedium: "paid_social" });
      for (const r of [r1, r2]) {
        assert("observedSource" in r && "utmSource" in r && "utmMedium" in r && "utmCampaign" in r && "utmContent" in r && "referrerDomain" in r);
        assert(r.observedSource === null || acq.ALLOWED_SOURCES.has(r.observedSource), `Invalid observedSource: ${r.observedSource}`);
      }
      assert.equal(r1.observedSource, "google_search");
      assert.equal(r2.observedSource, "other");

      const rNull = acq.classifyObservedAttribution(null);
      assert.deepEqual(rNull, {
        observedSource: null,
        utmSource: null,
        utmMedium: null,
        utmCampaign: null,
        utmContent: null,
        referrerDomain: null
      });
    });

    await check("AUD-10.2: onboarding.html rel=noopener noreferrer; auth-callback.js no TDZ; auth.js redirect sanitizer; settings-2.js CSV; payment-receipt.js no inline script", async () => {
      const onboardingHtml = fs.readFileSync(path.join(FRONTEND, "onboarding.html"), "utf8");
      const blankLinks = onboardingHtml.match(/<a\b[^>]*target="_blank"[^>]*>/gi) || [];
      assert(blankLinks.length >= 2 && blankLinks.every(a => /rel="noopener noreferrer"/i.test(a)), "onboarding.html target=_blank link missing rel=noopener noreferrer");

      // auth-callback.js TDZ check: nextTarget declared before use
      const cbSrc = fs.readFileSync(path.join(FRONTEND, "assets/js/auth-callback.js"), "utf8");
      const declIdx = cbSrc.indexOf("let nextTarget =");
      const useIdx = cbSrc.indexOf("if (planIntent && !nextTarget");
      assert(declIdx !== -1 && useIdx !== -1 && declIdx < useIdx, "auth-callback.js nextTarget TDZ ordering invalid");

      // Browser checks for auth.js, settings-2.js CSV, and payment-receipt.js CSP-safe print
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${frontendPort}/index.html`);

      const authSrc = fs.readFileSync(path.join(FRONTEND, "assets/js/pages/auth.js"), "utf8");
      const sanFn = authSrc.match(/function sanitizeAuthRedirectTarget[\s\S]*?\n\}/)[0];
      const settingsSrc = fs.readFileSync(path.join(FRONTEND, "assets/js/pages/settings-2.js"), "utf8");
      const csvFn = settingsSrc.match(/function csvCell[\s\S]*?\n\}/)[0];

      await page.addScriptTag({ content: `${sanFn}\n${csvFn}\nwindow.__sanAuth = sanitizeAuthRedirectTarget;\nwindow.__csvCell = csvCell;` });
      const domRes = await page.evaluate(() => ({
        extSetup: window.__sanAuth("extension-setup.html#signup"),
        tracker: window.__sanAuth("/tracker.html?tab=1"),
        protoRel: window.__sanAuth("//evil.com/phish"),
        jsProto: window.__sanAuth("javascript:alert(1)"),
        backslash: window.__sanAuth("\\\\evil.com"),
        eqCsv: window.__csvCell("=CMD('calc')"),
        plusCsv: window.__csvCell("+1+1"),
        minusCsv: window.__csvCell("-2+3"),
        atCsv: window.__csvCell("@SUM(A1)")
      }));
      assert.equal(domRes.extSetup, "/extension-setup.html#signup");
      assert.equal(domRes.tracker, "/tracker.html?tab=1");
      assert.equal(domRes.protoRel, "");
      assert.equal(domRes.jsProto, "");
      assert.equal(domRes.backslash, "");
      assert.equal(domRes.eqCsv, `"'=CMD('calc')"`);
      assert.equal(domRes.plusCsv, `"'+1+1"`);
      assert.equal(domRes.minusCsv, `"'-2+3"`);
      assert.equal(domRes.atCsv, `"'@SUM(A1)"`);

      // payment-receipt.js printReceipt produces zero <script> tags
      const receiptSrc = fs.readFileSync(path.join(FRONTEND, "payment-receipt.js"), "utf8");
      assert(!/<script\b/i.test(receiptSrc), "payment-receipt.js must not inject inline <script> tags");
      await page.addScriptTag({ url: `http://127.0.0.1:${frontendPort}/payment-receipt.js` });
      const printHtml = await page.evaluate(() => {
        let written = "";
        const origOpen = window.open;
        window.open = () => ({
          document: { write: s => { written += s; }, close() {}, readyState: "complete" },
          addEventListener() {},
          focus() {},
          print() {}
        });
        try {
          window.JobXApplyReceipt.printReceipt({
            receiptId: "rcpt_1",
            razorpayPaymentId: "pay_1",
            razorpayOrderId: "order_1",
            amount: 19900,
            currency: "INR",
            createdAt: Date.now(),
            validityEnd: Date.now() + 86400000
          });
        } finally {
          window.open = origOpen;
        }
        return written;
      });
      await ctx.close();
      assert(printHtml.includes("OFFICIAL PAYMENT RECEIPT"));
      assert(!/<script\b/i.test(printHtml));
    });

    // ------------------------------------------------------------------
    // AUD-11: Dead code removal verification
    // ------------------------------------------------------------------
    console.log("\n--- [AUD-11] Dead Code Removal ---");
    await check("AUD-11: sync-server.js removes dead isUnauthProfileRequest", async () => {
      const syncServerSrc = fs.readFileSync(path.join(REPO, "backend/sync-server.js"), "utf8");
      assert(!syncServerSrc.includes("isUnauthProfileRequest"), "Dead isUnauthProfileRequest still present in backend/sync-server.js");
    });
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (frontendSrv) frontendSrv.close();
    if (backendProc && !backendProc.killed) backendProc.kill("SIGTERM");
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  }

  console.log("\n======================================================");
  console.log(`SECURITY HARDENING REGRESSIONS SUMMARY: Total: ${total} | Passed: ${passed} | Failed: ${failed}`);
  console.log("======================================================");
  process.exit(failed > 0 ? 1 : 0);
}

run().catch(err => {
  console.error("Fatal error in security-hardening-regressions:", err);
  process.exit(1);
});
