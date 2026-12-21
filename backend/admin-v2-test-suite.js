/**
 * JobXApply Admin Dashboard v2 Test Suite
 * Verifies privacy-safe activity stream, dwell-time bounds, KPI aggregation,
 * environment isolation, repeat-user cohorts, funnel math, and pseudonymization.
 */

const assert = require("node:assert/strict");
const svc = require("./admin-dashboard-service");

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  [PASS] ${name}`);
    passed++;
  } catch (err) {
    console.log(`  [FAIL] ${name}: ${err.message}`);
    failed++;
  }
}

const DAY = 86400000;
const NOW = Date.UTC(2026, 11, 21, 12, 0, 0);

console.log("=== ADMIN DASHBOARD v2 TEST SUITE ===");

test("sanitizeEngagementMetadata bounds activeMs to 30m and strips PII keys", () => {
  const out = svc.sanitizeEngagementMetadata("page_engagement", {
    path: "/ats-checker.html?foo=bar#sec",
    activeMs: 99999999,
    maxScrollPct: 145,
    sessionRef: "s_abc123",
    email: "leak@example.com",
    name: "Secret Name",
    aadhaar: "123456789012",
    pan: "ABCDE1234F",
    resume: "private text"
  });
  assert.equal(out.path, "/ats-checker.html");
  assert.equal(out.activeMs, svc.MAX_ACTIVE_MS_PER_FLUSH);
  assert.equal(out.maxScrollPct, 100);
  assert.equal(out.sessionRef, "s_abc123");
  assert.equal("email" in out, false);
  assert.equal("name" in out, false);
  assert.equal("aadhaar" in out, false);
  assert.equal("pan" in out, false);
  assert.equal("resume" in out, false);
});

test("sanitizeEngagementMetadata clamps negative activeMs to 0", () => {
  const out = svc.sanitizeEngagementMetadata("page_engagement", { activeMs: -500, maxScrollPct: -10 });
  assert.equal(out.activeMs, 0);
  assert.equal(out.maxScrollPct, 0);
});

test("pseudonymizeUserId hides raw user ID and is deterministic", () => {
  const r1 = svc.pseudonymizeUserId("user-uuid-12345");
  const r2 = svc.pseudonymizeUserId("user-uuid-12345");
  const r3 = svc.pseudonymizeUserId("user-uuid-99999");
  assert.equal(r1, r2);
  assert.notEqual(r1, r3);
  assert.ok(r1.startsWith("u_"));
  assert.equal(r1.includes("12345"), false);
  assert.equal(svc.pseudonymizeUserId(null), "anon");
});

test("computeDashboardMetrics calculates visitors, repeat users, autofills, revenue, and top pages", () => {
  const users = [
    { id: "u1", tier: "pro", created_at: NOW - 2 * DAY, extension_connected_at: NOW - 1 * DAY, extension_browser: "chrome", extension_version: "0.2.16" },
    { id: "u2", tier: "free", created_at: NOW - 3 * DAY, extension_connected_at: NOW - 2 * DAY, extension_browser: "edge", extension_version: "0.2.17" },
    { id: "u3", tier: "free", created_at: NOW - 45 * DAY } // outside 30d
  ];
  const events = [
    { id: "e1", event_name: "landing_page_view", user_id: "u1", metadata: { path: "/" }, created_at: NOW - 2 * DAY },
    { id: "e2", event_name: "page_view", user_id: "u1", metadata: { path: "/ats-checker.html" }, created_at: NOW - 1 * DAY }, // u1 active 2 days -> repeat!
    { id: "e3", event_name: "page_engagement", user_id: "u1", metadata: { path: "/ats-checker.html", activeMs: 120000 }, created_at: NOW - 1 * DAY },
    { id: "e4", event_name: "page_engagement", user_id: "u2", metadata: { path: "/resume-builder.html", activeMs: 300000 }, created_at: NOW - 1 * DAY },
    { id: "e5", event_name: "page_view", user_id: null, metadata: { path: "/", sessionRef: "s_anon1" }, created_at: NOW - 1 * DAY },
    { id: "e6", event_name: "autofill_succeeded", user_id: "u1", metadata: { portal: "linkedin" }, created_at: NOW - 1 * DAY },
    { id: "e7", event_name: "first_autofill_succeeded", user_id: "u2", metadata: { portal: "naukri" }, created_at: NOW - 1 * DAY },
    { id: "e8", event_name: "autofill_failed", user_id: "u2", metadata: { portal: "workday" }, created_at: NOW - 1 * DAY },
    { id: "e9", event_name: "extension_installed", user_id: "u1", metadata: {}, created_at: NOW - 1 * DAY }
  ];
  const payments = [
    { user_id: "u1", environment: "live", amount_paise: 19900, status: "captured", created_at: NOW - 1 * DAY },
    { user_id: "u2", environment: "test", amount_paise: 19900, status: "captured", created_at: NOW - 1 * DAY } // excluded from live!
  ];
  const refunds = [
    { environment: "live", amount_paise: 5000, status: "processed", created_at: NOW - 1 * DAY }
  ];

  const d = svc.computeDashboardMetrics({
    users, events, payments, refunds,
    pendingReports: 2, totalProfiles: 2, totalApplications: 5,
    range: "30d", environment: "live", now: NOW
  });

  assert.equal(d.kpis.websiteVisitors, 3); // u1, u2, s_anon1
  assert.equal(d.kpis.pageViews, 3);
  assert.equal(d.kpis.totalUsers, 3);
  assert.equal(d.kpis.signupsInRange, 2); // u3 outside 30d
  assert.equal(d.kpis.extensionConnectedAccounts, 2);
  assert.equal(d.kpis.autofillSuccesses, 2);
  assert.equal(d.kpis.autofillFailures, 1);
  assert.equal(d.kpis.autofillSuccessRatePct, 67);
  assert.equal(d.kpis.repeatUsers, 1); // u1 active on 2 distinct days
  assert.equal(d.kpis.paidConversions, 1); // test excluded
  assert.equal(d.kpis.netRevenueInr, 149); // (19900 - 5000) / 100
  assert.equal(d.topPagesByTime[0].path, "/resume-builder.html");
  assert.equal(d.topPagesByTime[0].totalActiveSeconds, 300);
  assert.equal(d.topPagesByTime[1].path, "/ats-checker.html");
  assert.equal(d.topPagesByTime[1].totalActiveSeconds, 120);
  assert.equal(d.extensionBreakdown.byBrowser.chrome, 1);
  assert.equal(d.extensionBreakdown.byBrowser.edge, 1);
  assert.equal(d.funnel.length, 5);
});

test("buildActivityStream never exposes emails, names, or raw userIds", () => {
  const events = [
    {
      id: "e1",
      event_name: "page_engagement",
      user_id: "secret-user-id-abc",
      source: "web",
      metadata: { path: "/pricing.html", activeMs: 45000, email: "secret@example.com", name: "Alice" },
      created_at: NOW - 1000
    }
  ];
  const stream = svc.buildActivityStream({ events, range: "7d", now: NOW });
  assert.equal(stream.privacyMode, "pseudonymous_no_pii");
  assert.equal(stream.items.length, 1);
  const raw = JSON.stringify(stream.items[0]);
  assert.equal(raw.includes("secret-user-id-abc"), false);
  assert.equal(raw.includes("secret@example.com"), false);
  assert.equal(raw.includes("Alice"), false);
  assert.equal(stream.items[0].activeSeconds, 45);
  assert.ok(stream.items[0].userRef.startsWith("u_"));
});

console.log(`ADMIN V2 SUITE SUMMARY: TOTAL: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
process.exit(failed > 0 ? 1 : 0);
