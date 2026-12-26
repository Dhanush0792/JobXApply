/**
 * JobXApply Admin Dashboard v2 Aggregator & Privacy-Safe Activity Service
 *
 * - INR 0 external dependencies (uses existing PostgreSQL pool or in-memory state)
 * - Strictly separates authorized account directory from pseudonymous activity streams
 * - Bounds dwell time (0..1800000 ms per flush) so clients cannot spoof inflated hours
 * - Never exposes passwords, tokens, resume text, cover letters, or government IDs
 */

const crypto = require("node:crypto");

const MAX_ACTIVE_MS_PER_FLUSH = 30 * 60 * 1000; // 30 minutes
const RANGE_MS_MAP = Object.freeze({
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
  "90d": 90 * 24 * 60 * 60 * 1000,
  "all": null
});

const FORBIDDEN_ACTIVITY_KEYS = new Set([
  "email", "name", "fullname", "phone", "mobile", "address",
  "password", "token", "jwt", "secret", "resume", "coverletter",
  "aadhaar", "aadhar", "pan", "passport", "ssn", "notes"
]);

function normalizeRange(raw) {
  const key = String(raw || "30d").trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(RANGE_MS_MAP, key) ? key : "30d";
}

function getSinceTimestamp(range, now = Date.now()) {
  const span = RANGE_MS_MAP[normalizeRange(range)];
  return span === null ? 0 : now - span;
}

function normalizePath(rawPath) {
  const cleaned = String(rawPath || "/").split("?")[0].split("#")[0].trim();
  if (!cleaned) return "/";
  const withSlash = cleaned.startsWith("/") ? cleaned : "/" + cleaned;
  return withSlash.replace(/[^a-zA-Z0-9/_.-]/g, "").slice(0, 120) || "/";
}

function sanitizeEngagementMetadata(eventName, rawMeta = {}) {
  const meta = rawMeta && typeof rawMeta === "object" ? rawMeta : {};
  const out = {};

  if (meta.path !== undefined) {
    out.path = normalizePath(meta.path);
  }
  if (meta.referrerHost !== undefined && typeof meta.referrerHost === "string") {
    out.referrerHost = meta.referrerHost.replace(/[^a-zA-Z0-9.-]/g, "").slice(0, 80) || "direct";
  }
  if (meta.featureKey !== undefined && typeof meta.featureKey === "string") {
    out.featureKey = meta.featureKey.replace(/[^a-zA-Z0-9_.-]/g, "").slice(0, 64);
  }
  if (meta.portal !== undefined && typeof meta.portal === "string") {
    out.portal = meta.portal.replace(/[^a-zA-Z0-9_.-]/g, "").slice(0, 64);
  }
  if (meta.category !== undefined && typeof meta.category === "string") {
    out.category = meta.category.replace(/[^a-zA-Z0-9_.-]/g, "").slice(0, 48);
  }
  if (meta.sessionRef !== undefined && typeof meta.sessionRef === "string") {
    out.sessionRef = meta.sessionRef.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
  }
  if (meta.browser !== undefined && typeof meta.browser === "string") {
    out.browser = meta.browser.replace(/[^a-zA-Z0-9_.-]/g, "").slice(0, 32);
  }
  if (meta.utmSource !== undefined && typeof meta.utmSource === "string") {
    const cleaned = meta.utmSource.toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 64);
    if (cleaned) out.utmSource = cleaned;
  }
  if (meta.utmMedium !== undefined && typeof meta.utmMedium === "string") {
    const cleaned = meta.utmMedium.toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 64);
    if (cleaned) out.utmMedium = cleaned;
  }
  if (meta.utmCampaign !== undefined && typeof meta.utmCampaign === "string") {
    const cleaned = meta.utmCampaign.toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 64);
    if (cleaned) out.utmCampaign = cleaned;
  }
  if (eventName === "page_engagement") {
    const rawMs = Number(meta.activeMs);
    out.activeMs = Number.isFinite(rawMs) ? Math.max(0, Math.min(Math.round(rawMs), MAX_ACTIVE_MS_PER_FLUSH)) : 0;
    const rawScroll = Number(meta.maxScrollPct);
    out.maxScrollPct = Number.isFinite(rawScroll) ? Math.max(0, Math.min(Math.round(rawScroll), 100)) : 0;
  }

  for (const key of Object.keys(out)) {
    if (FORBIDDEN_ACTIVITY_KEYS.has(key.toLowerCase())) delete out[key];
  }
  return out;
}

function pseudonymizeUserId(userId) {
  if (!userId) return "anon";
  const digest = crypto.createHash("sha256").update("jxa-activity:" + String(userId)).digest("hex");
  return "u_" + digest.slice(0, 8);
}

function toDayKey(ts) {
  const d = new Date(Number(ts || 0));
  if (Number.isNaN(d.getTime())) return "unknown";
  return d.toISOString().slice(0, 10);
}

function computeDashboardMetrics({
  users = [],
  events = [],
  payments = [],
  refunds = [],
  pendingReports = 0,
  totalProfiles = 0,
  totalApplications = 0,
  range = "30d",
  environment = "live",
  now = Date.now()
}) {
  const normalizedRange = normalizeRange(range);
  const since = getSinceTimestamp(normalizedRange, now);

  const filteredEvents = events.filter(ev => Number(ev.createdAt || ev.created_at || 0) >= since);
  const periodUsers = users.filter(u => Number(u.createdAt || u.created_at || 0) >= since);

  // Visitor & session tracking (unique sessionRef hashes or user hashes)
  const visitorSet = new Set();
  const userDaysMap = new Map();
  const pageStatsMap = new Map();
  const toolCounts = {};
  const trendMap = new Map();

  let pageViews = 0;
  let totalActiveMs = 0;
  let engagementSamples = 0;
  let autofillSuccesses = 0;
  let autofillFailures = 0;
  let extensionInstallEvents = 0;

  for (const ev of filteredEvents) {
    const name = String(ev.eventName || ev.event_name || "");
    const ts = Number(ev.createdAt || ev.created_at || 0);
    const meta = ev.metadata || {};
    const uid = ev.userId || ev.user_id || null;
    const sessionRef = meta.sessionRef || null;
    const day = toDayKey(ts);

    if (!trendMap.has(day)) {
      trendMap.set(day, { day, visitors: new Set(), signups: 0, autofills: 0, pageViews: 0 });
    }
    const dayBucket = trendMap.get(day);

    const actorKey = uid ? `u:${uid}` : (sessionRef ? `s:${sessionRef}` : null);
    if (actorKey) {
      visitorSet.add(actorKey);
      dayBucket.visitors.add(actorKey);
    }

    if (uid && day !== "unknown") {
      if (!userDaysMap.has(uid)) userDaysMap.set(uid, new Set());
      userDaysMap.get(uid).add(day);
    }

    if (name === "page_view" || name === "landing_page_view") {
      pageViews++;
      dayBucket.pageViews++;
      const p = normalizePath(meta.path || "/");
      if (!pageStatsMap.has(p)) {
        pageStatsMap.set(p, { path: p, views: 0, totalActiveMs: 0, samples: 0, sessions: new Set() });
      }
      const st = pageStatsMap.get(p);
      st.views++;
      if (actorKey) st.sessions.add(actorKey);
    } else if (name === "page_engagement") {
      const ms = Math.max(0, Math.min(Number(meta.activeMs || 0), MAX_ACTIVE_MS_PER_FLUSH));
      totalActiveMs += ms;
      engagementSamples++;
      const p = normalizePath(meta.path || "/");
      if (!pageStatsMap.has(p)) {
        pageStatsMap.set(p, { path: p, views: 0, totalActiveMs: 0, samples: 0, sessions: new Set() });
      }
      const st = pageStatsMap.get(p);
      st.totalActiveMs += ms;
      st.samples++;
      if (actorKey) st.sessions.add(actorKey);
    } else if (name === "autofill_succeeded" || name === "first_autofill_succeeded") {
      autofillSuccesses++;
      dayBucket.autofills++;
    } else if (name === "autofill_failed") {
      autofillFailures++;
    } else if (name === "extension_installed" || name === "extension_activated") {
      extensionInstallEvents++;
    }

    if (["ats_checker_used", "resume_builder_used", "cover_letter_tool_used", "autofill_succeeded", "first_autofill_succeeded"].includes(name)) {
      toolCounts[name] = (toolCounts[name] || 0) + 1;
    }
  }

  for (const u of periodUsers) {
    const day = toDayKey(u.createdAt || u.created_at || 0);
    if (!trendMap.has(day)) {
      trendMap.set(day, { day, visitors: new Set(), signups: 0, autofills: 0, pageViews: 0 });
    }
    trendMap.get(day).signups++;
  }

  let repeatUsers = 0;
  for (const days of userDaysMap.values()) {
    if (days.size >= 2) repeatUsers++;
  }

  // Extension install breakdown from user records
  const connectedUsers = users.filter(u => Boolean(u.extensionConnectedAt || u.extension_connected_at || u.extensionVersion || u.extension_version));
  const byBrowser = {};
  const byVersion = {};
  for (const u of connectedUsers) {
    const b = String(u.extensionBrowser || u.extension_browser || "unknown").toLowerCase();
    const v = String(u.extensionVersion || u.extension_version || "unknown");
    byBrowser[b] = (byBrowser[b] || 0) + 1;
    byVersion[v] = (byVersion[v] || 0) + 1;
  }

  // Payments & net revenue (environment-isolated)
  const envPayments = payments.filter(p => (p.environment || "live") === environment && Number(p.createdAt || p.created_at || 0) >= since && p.status === "captured");
  const envRefunds = refunds.filter(r => (r.environment || "live") === environment && Number(r.createdAt || r.created_at || 0) >= since && r.status === "processed");
  const grossPaise = envPayments.reduce((sum, p) => sum + Number(p.amountPaise || p.amount_paise || p.amount || 0), 0);
  const refundPaise = envRefunds.reduce((sum, r) => sum + Number(r.amountPaise || r.amount_paise || r.amount || 0), 0);
  const paidUserIds = new Set(envPayments.map(p => p.userId || p.user_id).filter(Boolean));
  const paidTierUsers = users.filter(u => ["pro", "paid", "premium", "enterprise"].includes(String(u.tier || "").toLowerCase()));

  const topPagesByTime = Array.from(pageStatsMap.values())
    .map(st => {
      const totalSeconds = Math.round(st.totalActiveMs / 1000);
      const denom = st.samples || st.views || 1;
      return {
        path: st.path,
        views: st.views,
        uniqueVisitors: st.sessions.size,
        totalActiveSeconds: totalSeconds,
        avgActiveSeconds: Math.round(totalSeconds / denom)
      };
    })
    .sort((a, b) => b.totalActiveSeconds - a.totalActiveSeconds || b.views - a.views)
    .slice(0, 15);

  const dailyTrend = Array.from(trendMap.values())
    .sort((a, b) => a.day.localeCompare(b.day))
    .slice(-30)
    .map(d => ({
      day: d.day,
      visitors: d.visitors.size,
      signups: d.signups,
      pageViews: d.pageViews,
      autofills: d.autofills
    }));

  const totalVisitors = visitorSet.size;
  const periodSignups = periodUsers.length;
  const totalAutofillAttempts = autofillSuccesses + autofillFailures;

  return {
    range: normalizedRange,
    environment,
    generatedAt: now,
    kpis: {
      websiteVisitors: totalVisitors,
      pageViews,
      totalUsers: users.length,
      signupsInRange: periodSignups,
      proUsers: paidTierUsers.length,
      freeUsers: Math.max(0, users.length - paidTierUsers.length),
      extensionConnectedAccounts: connectedUsers.length,
      extensionInstallEvents,
      autofillSuccesses,
      autofillFailures,
      autofillSuccessRatePct: totalAutofillAttempts > 0 ? Math.round((autofillSuccesses / totalAutofillAttempts) * 100) : null,
      repeatUsers,
      paidConversions: paidUserIds.size,
      netRevenueInr: Math.round((grossPaise - refundPaise) / 100),
      totalActiveHours: Number((totalActiveMs / 3600000).toFixed(2)),
      avgActiveSecondsPerSample: engagementSamples > 0 ? Math.round((totalActiveMs / engagementSamples) / 1000) : 0,
      totalProfiles,
      totalApplications,
      pendingReports
    },
    funnel: [
      { stage: "Website Visitors", count: totalVisitors },
      { stage: "Signups (range)", count: periodSignups },
      { stage: "Extension Connected", count: connectedUsers.length },
      { stage: "Autofills Succeeded", count: autofillSuccesses },
      { stage: "Paid Conversions", count: paidUserIds.size }
    ],
    topPagesByTime,
    toolUsage: Object.entries(toolCounts)
      .map(([tool, count]) => ({ tool, count }))
      .sort((a, b) => b.count - a.count),
    extensionBreakdown: {
      connectedAccounts: connectedUsers.length,
      byBrowser,
      byVersion
    },
    dailyTrend
  };
}

function buildActivityStream({ events = [], range = "7d", eventFilter = "", limit = 50, now = Date.now() }) {
  const normalizedRange = normalizeRange(range);
  const since = getSinceTimestamp(normalizedRange, now);
  const safeLimit = Math.max(1, Math.min(200, Number(limit || 50)));
  const filter = String(eventFilter || "").trim();

  const items = events
    .filter(ev => {
      const ts = Number(ev.createdAt || ev.created_at || 0);
      if (ts < since) return false;
      const name = String(ev.eventName || ev.event_name || "");
      if (filter && name !== filter) return false;
      return true;
    })
    .sort((a, b) => Number(b.createdAt || b.created_at || 0) - Number(a.createdAt || a.created_at || 0))
    .slice(0, safeLimit)
    .map(ev => {
      const meta = ev.metadata || {};
      const uid = ev.userId || ev.user_id || null;
      return {
        id: String(ev.id || ""),
        userRef: pseudonymizeUserId(uid || meta.sessionRef || null),
        eventName: String(ev.eventName || ev.event_name || ""),
        path: meta.path ? normalizePath(meta.path) : null,
        activeSeconds: typeof meta.activeMs === "number" ? Math.round(meta.activeMs / 1000) : null,
        portal: meta.portal ? String(meta.portal).slice(0, 64) : null,
        featureKey: meta.featureKey ? String(meta.featureKey).slice(0, 64) : null,
        source: String(ev.source || "web").slice(0, 32),
        createdAt: Number(ev.createdAt || ev.created_at || 0)
      };
    });

  return {
    range: normalizedRange,
    count: items.length,
    privacyMode: "pseudonymous_no_pii",
    items
  };
}

module.exports = {
  MAX_ACTIVE_MS_PER_FLUSH,
  normalizeRange,
  getSinceTimestamp,
  normalizePath,
  sanitizeEngagementMetadata,
  pseudonymizeUserId,
  computeDashboardMetrics,
  buildActivityStream
};
