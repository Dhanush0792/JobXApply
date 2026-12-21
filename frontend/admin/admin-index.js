renderAdminNav('index.html');

const params = new URLSearchParams(window.location.search);
let currentRange = ['24h', '7d', '30d', '90d', 'all'].includes(params.get('range')) ? params.get('range') : '30d';
let currentEnv = params.get('env') === 'test' ? 'test' : 'live';
let refreshTimer = null;
let loadingDashboard = false;
let lastTopPages = [];

function csvCell(val) {
  let s = String(val == null ? '' : val).replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

function exportTopPagesCsv() {
  if (!lastTopPages.length) {
    showToast('No page dwell data to export yet.', 'info');
    return;
  }
  const lines = [['Path', 'Views', 'Unique Visitors', 'Total Active Seconds', 'Avg Active Seconds'].map(csvCell).join(',')];
  lastTopPages.forEach(p => {
    lines.push([p.path, p.views, p.uniqueVisitors, p.totalActiveSeconds, p.avgActiveSeconds].map(csvCell).join(','));
  });
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `jobxapply-top-pages-${currentRange}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast('Exported Top Pages CSV', 'success');
}

async function fetchWithWakeRetry(url, metaEl) {
  try {
    return await adminFetch(url, { signal: AbortSignal.timeout(15000) });
  } catch (firstErr) {
    if (metaEl) metaEl.textContent = 'Waking backend server… retrying';
    await new Promise(r => setTimeout(r, 2000));
    return adminFetch(url, { signal: AbortSignal.timeout(25000) });
  }
}

function fmtDuration(sec) {
  const s = Math.max(0, Math.round(Number(sec || 0)));
  if (s < 60) return s + 's';
  if (s < 3600) return Math.floor(s / 60) + 'm ' + (s % 60) + 's';
  return (s / 3600).toFixed(1) + 'h';
}

function syncUrlState() {
  const next = new URLSearchParams(window.location.search);
  next.set('range', currentRange);
  next.set('env', currentEnv);
  window.history.replaceState({}, '', window.location.pathname + '?' + next.toString());
  document.querySelectorAll('.range-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.range === currentRange);
  });
  const envSel = document.getElementById('select-env');
  if (envSel) envSel.value = currentEnv;
}

async function loadDashboard() {
  if (loadingDashboard) return;
  loadingDashboard = true;
  const metaEl = document.getElementById('dashboard-meta');
  if (metaEl) metaEl.textContent = 'Refreshing...';

  const t0 = performance.now();
  try {
    const [dashRes, streamRes] = await Promise.all([
      fetchWithWakeRetry(`/admin/dashboard?range=${encodeURIComponent(currentRange)}&env=${encodeURIComponent(currentEnv)}`, metaEl),
      adminFetch(`/admin/activity-stream?range=${encodeURIComponent(currentRange)}&limit=30`, {
        signal: AbortSignal.timeout(20000)
      })
    ]);

    const hBadge = document.getElementById('server-badge');
    if (dashRes.status === 404) {
      // Graceful fallback while backend is mid-deploy on older commit
      const statsRes = await adminFetch('/admin/stats', { signal: AbortSignal.timeout(15000) });
      if (statsRes.ok) {
        const sJson = await statsRes.json();
        const st = sJson.stats || {};
        hBadge.textContent = 'ONLINE';
        hBadge.className = 'badge badge-ok';
        if (metaEl) metaEl.textContent = 'Backend updating to v2 — showing live fallback stats';
        document.getElementById('stat-visitors').textContent = fmtNum(st.pageViews);
        document.getElementById('stat-page-views').textContent = `${fmtNum(st.pageViews)} page views`;
        document.getElementById('stat-signups').textContent = fmtNum(st.totalUsers);
        document.getElementById('stat-total-users').textContent = `${fmtNum(st.totalUsers)} total accounts`;
        document.getElementById('stat-profiles-apps').textContent = `${fmtNum(st.totalProfiles)} / ${fmtNum(st.totalApplications)}`;
        document.getElementById('stat-pending-reports').textContent = `${fmtNum(st.pendingReports)} open reports`;
        return;
      }
    }
    if (dashRes.ok) {
      hBadge.textContent = 'ONLINE';
      hBadge.className = 'badge badge-ok';
    } else {
      hBadge.textContent = 'DEGRADED';
      hBadge.className = 'badge badge-or';
      throw new Error('HTTP ' + dashRes.status);
    }

    const d = await dashRes.json();
    const k = d.kpis || {};
    const ms = Math.round(performance.now() - t0);
    if (metaEl) metaEl.textContent = `Loaded in ${ms} ms · Range: ${currentRange}`;

    const envBadge = document.getElementById('env-badge');
    envBadge.textContent = 'ENV: ' + String(d.environment || currentEnv).toUpperCase();
    envBadge.className = d.environment === 'live' ? 'badge badge-ok' : 'badge badge-ind';

    const coBadge = document.getElementById('checkout-badge');
    coBadge.textContent = d.publicCheckoutEnabled ? 'CHECKOUT: ON' : 'CHECKOUT: OFF';
    coBadge.className = d.publicCheckoutEnabled ? 'badge badge-ok' : 'badge badge-mut';

    document.getElementById('stat-visitors').textContent = fmtNum(k.websiteVisitors);
    document.getElementById('stat-page-views').textContent = `${fmtNum(k.pageViews)} page views`;
    document.getElementById('stat-signups').textContent = fmtNum(k.signupsInRange);
    document.getElementById('stat-total-users').textContent = `${fmtNum(k.totalUsers)} total accounts`;
    document.getElementById('stat-ext-installs').textContent = fmtNum(k.extensionConnectedAccounts);
    document.getElementById('stat-ext-events').textContent = `${fmtNum(k.extensionInstallEvents)} install events`;
    document.getElementById('stat-autofills').textContent = fmtNum(k.autofillSuccesses);
    document.getElementById('stat-autofill-rate').textContent = k.autofillSuccessRatePct == null ? 'No attempts in range' : `${k.autofillSuccessRatePct}% success rate`;
    document.getElementById('stat-repeat-users').textContent = fmtNum(k.repeatUsers);
    document.getElementById('stat-paid-conv').textContent = fmtNum(k.paidConversions);
    document.getElementById('stat-revenue').textContent = `Net INR ${fmtNum(k.netRevenueInr)}`;
    document.getElementById('stat-active-hours').textContent = `${k.totalActiveHours ?? 0}h`;
    document.getElementById('stat-avg-dwell').textContent = `Avg ${fmtDuration(k.avgActiveSecondsPerSample)} / active flush`;
    document.getElementById('stat-profiles-apps').textContent = `${fmtNum(k.totalProfiles)} / ${fmtNum(k.totalApplications)}`;
    document.getElementById('stat-pending-reports').textContent = `${fmtNum(k.pendingReports)} open reports`;

    // Funnel bars
    const funnel = Array.isArray(d.funnel) ? d.funnel : [];
    const maxF = Math.max(1, ...funnel.map(f => Number(f.count || 0)));
    document.getElementById('funnel-bars').innerHTML = funnel.length
      ? funnel.map(f => {
          const pct = Math.max(f.count > 0 ? 4 : 0, Math.round((Number(f.count || 0) / maxF) * 100));
          return `<div class="funnel-row">
            <div>${escHtml(f.stage)}</div>
            <div class="funnel-track"><div class="funnel-fill" style="width:${pct}%"></div></div>
            <div class="mono-num">${fmtNum(f.count)}</div>
          </div>`;
        }).join('')
      : '<div class="empty-state">No funnel data yet.</div>';

    // Tier donut
    if (window.AdminCharts?.donut) {
      AdminCharts.donut('chart-tier-donut', [
        { label: 'Free Tier', value: Number(k.freeUsers || 0), color: '#635BFF' },
        { label: 'Pro Pass', value: Number(k.proUsers || 0), color: '#15BE53' }
      ], { centerValue: fmtNum(k.totalUsers), centerLabel: 'Users' });
    }

    // Extension breakdown chips
    const ext = d.extensionBreakdown || {};
    const chips = [];
    Object.entries(ext.byBrowser || {}).forEach(([b, c]) => chips.push(`<span class="ext-chip">${escHtml(b)}: ${fmtNum(c)}</span>`));
    Object.entries(ext.byVersion || {}).forEach(([v, c]) => chips.push(`<span class="ext-chip">v${escHtml(v)}: ${fmtNum(c)}</span>`));
    document.getElementById('extension-breakdown').innerHTML = chips.length
      ? chips.join('')
      : '<span class="ext-chip">No extension devices connected yet</span>';

    // Top pages by time spent
    const pages = Array.isArray(d.topPagesByTime) ? d.topPagesByTime : [];
    lastTopPages = pages;
    document.getElementById('top-pages-tbody').innerHTML = pages.length
      ? pages.map(p => `<tr>
          <td style="font-family:var(--m);font-size:12px;">${escHtml(p.path)}</td>
          <td class="mono-num">${fmtNum(p.views)}</td>
          <td class="mono-num">${fmtNum(p.uniqueVisitors)}</td>
          <td class="mono-num">${escHtml(fmtDuration(p.totalActiveSeconds))}</td>
          <td class="mono-num">${escHtml(fmtDuration(p.avgActiveSeconds))}</td>
        </tr>`).join('')
      : '<tr><td colspan="5" class="empty-state">No page dwell data recorded in this range yet.</td></tr>';

    // Daily trend
    if (window.AdminCharts?.bar) {
      const trend = Array.isArray(d.dailyTrend) ? d.dailyTrend : [];
      AdminCharts.bar('chart-growth-trend', trend.slice(-14).map(t => ({
        label: t.day.slice(5),
        value: Number(t.signups || 0),
        color: '#635BFF'
      })));
    }

    // Tool usage
    if (window.AdminCharts?.bar) {
      const tools = Array.isArray(d.toolUsage) ? d.toolUsage : [];
      AdminCharts.bar('chart-tool-bars', tools.map(t => ({
        label: t.tool.replace(/_used|_succeeded/g, ''),
        value: Number(t.count || 0),
        color: '#15BE53'
      })));
    }

    // Activity stream (pseudonymous)
    if (streamRes.ok) {
      const sData = await streamRes.json();
      const items = Array.isArray(sData.items) ? sData.items : [];
      document.getElementById('activity-feed-list').innerHTML = items.length
        ? items.map(ev => `<div style="display:flex;justify-content:space-between;gap:8px;padding:8px 10px;border:1px solid #EEF2F7;border-radius:8px;font-size:12.5px;">
            <div>
              <span style="font-family:var(--m);font-weight:600;color:var(--ind);">${escHtml(ev.userRef)}</span>
              <span style="margin-left:6px;font-weight:600;color:var(--ink);">${escHtml(ev.eventName)}</span>
              ${ev.path ? `<span style="margin-left:6px;font-family:var(--m);color:var(--dim);">${escHtml(ev.path)}</span>` : ''}
              ${ev.activeSeconds != null ? `<span style="margin-left:6px;color:#0f766e;">${escHtml(fmtDuration(ev.activeSeconds))}</span>` : ''}
            </div>
            <div style="font-family:var(--m);font-size:11px;color:var(--dim);white-space:nowrap;">${escHtml(timeSince(ev.createdAt))}</div>
          </div>`).join('')
        : '<div class="empty-state">No privacy-safe activity events in this range yet.</div>';
    }
  } catch (err) {
    if (metaEl) metaEl.textContent = 'Load failed — click Refresh';
    const hBadge = document.getElementById('server-badge');
    if (hBadge) { hBadge.textContent = 'ERROR'; hBadge.className = 'badge badge-rose'; }
    showToast('Dashboard error: ' + (err.message || 'Unavailable'), 'error');
  } finally {
    loadingDashboard = false;
  }
}

function configureAutoRefresh(ms) {
  if (refreshTimer) { clearInterval(refreshTimer); refreshTimer = null; }
  const interval = Number(ms || 0);
  if (interval > 0) {
    refreshTimer = setInterval(() => {
      if (document.visibilityState === 'visible') loadDashboard();
    }, interval);
  }
}

document.getElementById('btn-refresh-overview').addEventListener('click', () => loadDashboard());
const expPagesBtn = document.getElementById('btn-export-pages-csv');
if (expPagesBtn) expPagesBtn.addEventListener('click', exportTopPagesCsv);
document.querySelectorAll('.range-pill').forEach(btn => {
  btn.addEventListener('click', () => {
    currentRange = btn.dataset.range;
    syncUrlState();
    loadDashboard();
  });
});
document.getElementById('select-env').addEventListener('change', (e) => {
  currentEnv = e.target.value === 'test' ? 'test' : 'live';
  syncUrlState();
  loadDashboard();
});
document.getElementById('select-autorefresh').addEventListener('change', (e) => {
  configureAutoRefresh(e.target.value);
});
document.addEventListener('keydown', (e) => {
  if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
  if (e.key === 'r' || e.key === 'R') loadDashboard();
});

syncUrlState();
verifyAdminAccess(loadDashboard);
