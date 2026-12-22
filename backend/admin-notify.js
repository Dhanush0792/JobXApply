/**
 * JobXApply Zero-Cost Mobile Owner Notification Helper
 *
 * Sends non-blocking push alerts to the owner's phone on:
 *   - New user signup
 *   - New paid plan verified
 *
 * Budget: INR 0 (no paid SDKs or SaaS).
 * Configure via Render environment variables:
 *   ADMIN_NOTIFY_NTFY_TOPIC    - Private unguessable ntfy.sh topic (install free ntfy app on Android/iOS)
 *   ADMIN_NOTIFY_NTFY_SERVER   - Optional custom ntfy server (default: https://ntfy.sh)
 *   ADMIN_NOTIFY_WEBHOOK_URL   - Optional Discord/Slack/custom webhook URL
 *   ADMIN_NOTIFY_INCLUDE_EMAIL - Set "true" to show full email instead of masked email (default: false)
 */

const REQUEST_TIMEOUT_MS = 5000;

function maskEmail(email) {
  const raw = String(email || "").trim().toLowerCase();
  if (!raw || !raw.includes("@")) return "unknown";
  if (String(process.env.ADMIN_NOTIFY_INCLUDE_EMAIL || "").toLowerCase() === "true") {
    return raw;
  }
  const [local, domain] = raw.split("@");
  if (!local || !domain) return "unknown";
  return local[0] + "***@" + domain;
}

function getConfig() {
  const topic = String(process.env.ADMIN_NOTIFY_NTFY_TOPIC || "").trim();
  const server = String(process.env.ADMIN_NOTIFY_NTFY_SERVER || "https://ntfy.sh").trim().replace(/\/+$/, "");
  const webhookUrl = String(process.env.ADMIN_NOTIFY_WEBHOOK_URL || "").trim();
  return { topic, server, webhookUrl };
}

async function sendAlert({ title, message, priority = "default", tags = [] }) {
  const { topic, server, webhookUrl } = getConfig();
  if (!topic && !webhookUrl) return { ok: false, skipped: true };

  const tasks = [];

  if (topic && /^https:\/\//i.test(server)) {
    const safeTopic = encodeURIComponent(topic);
    const headers = {
      "Content-Type": "text/plain; charset=utf-8",
      "Title": String(title || "JobXApply Alert").slice(0, 120),
      "Priority": priority === "high" ? "4" : "3"
    };
    if (Array.isArray(tags) && tags.length) {
      headers["Tags"] = tags.join(",");
    }
    tasks.push(
      fetch(`${server}/${safeTopic}`, {
        method: "POST",
        headers,
        body: String(message || "").slice(0, 1000),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      }).catch(() => null)
    );
  }

  if (webhookUrl && /^https:\/\//i.test(webhookUrl)) {
    const payload = JSON.stringify({
      content: `**${String(title || "JobXApply Alert")}**\n${String(message || "")}`,
      text: `${String(title || "JobXApply Alert")}\n${String(message || "")}`
    });
    tasks.push(
      fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      }).catch(() => null)
    );
  }

  if (!tasks.length) return { ok: false, skipped: true };
  await Promise.allSettled(tasks);
  return { ok: true, skipped: false };
}

function notifyNewSignup({ email, name, authMethod = "google" } = {}) {
  const label = maskEmail(email);
  const safeName = String(name || "").trim().slice(0, 60);
  const msg = [
    safeName ? `Name: ${safeName}` : null,
    `Email: ${label}`,
    `Method: ${authMethod}`
  ].filter(Boolean).join("\n");

  return sendAlert({
    title: "JobXApply: New User Signup",
    message: msg,
    priority: "default",
    tags: ["bust_in_silhouette"]
  }).catch(() => ({ ok: false }));
}

function notifyNewPlan({ email, planId = "pro", amountInr = null, environment = "live", paymentId = "" } = {}) {
  const label = maskEmail(email);
  const amtText = Number.isFinite(Number(amountInr)) && Number(amountInr) > 0
    ? `INR ${Number(amountInr)}`
    : "verified";
  const msg = [
    `Plan: ${planId} (${environment})`,
    `Amount: ${amtText}`,
    `Email: ${label}`,
    paymentId ? `Payment: ${String(paymentId).slice(0, 64)}` : null
  ].filter(Boolean).join("\n");

  return sendAlert({
    title: "JobXApply: New Plan Purchased",
    message: msg,
    priority: "high",
    tags: ["moneybag"]
  }).catch(() => ({ ok: false }));
}

module.exports = {
  notifyNewSignup,
  notifyNewPlan,
  sendAlert,
  maskEmail
};
