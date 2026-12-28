renderAdminNav('users.html');
verifyAdminAccess(loadUsers);

let usersPage = 1;
let usersRequest;
let usersSearchTimer;

async function loadUsers(page = usersPage, attempt = 0) {
  usersRequest?.abort();
  const request = new AbortController();
  usersRequest = request;
  const status = document.getElementById('users-page-status');
  const previous = document.getElementById('users-prev');
  const next = document.getElementById('users-next');
  const query = new URLSearchParams({
    page: String(Math.max(1, Number(page) || 1)),
    q: document.getElementById('search-input').value.trim(),
    tier: document.getElementById('filter-tier').value,
    role: document.getElementById('filter-role').value,
    status: document.getElementById('filter-status').value
  });
  status.textContent = attempt > 0 ? 'Server waking up, retrying…' : 'Loading accounts…';
  previous.disabled = next.disabled = true;
  const timer = setTimeout(() => request.abort(), 25000);
  try {
    const response = await adminFetch(`/admin/users?${query}`, { signal: request.signal });
    clearTimeout(timer);
    if (usersRequest !== request) return;
    if (response.status >= 500 && attempt < 1) {
      await new Promise(r => setTimeout(r, 1500));
      if (usersRequest !== request) return;
      return loadUsers(page, attempt + 1);
    }
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    if (usersRequest !== request) return;
    const totalPages = Math.max(1, Number(data.totalPages || 1));
    if (page > totalPages && totalPages >= 1) return loadUsers(totalPages, 0);
    usersPage = Math.max(1, Number(data.page || 1));
    previous.disabled = usersPage <= 1;
    next.disabled = usersPage >= totalPages;
    status.textContent = `${fmtNum(data.total)} matching ${data.total === 1 ? "account" : "accounts"} · Page ${usersPage} of ${totalPages}`;
    const pro = data.counts?.pro;
    const suspended = data.counts?.suspended;
    document.getElementById('kpi-u-total').textContent = fmtNum(data.total);
    document.getElementById('kpi-u-pro').textContent = fmtNum(pro);
    document.getElementById('kpi-u-active').textContent = fmtNum(suspended == null ? null : data.total - suspended);
    document.getElementById('kpi-u-suspended').textContent = fmtNum(suspended);
    AdminCharts.donut('chart-users-donut', pro == null ? [] : [
      { label: 'Free Tier', value: data.total - pro, color: '#635BFF' },
      { label: 'Pro Pass', value: pro, color: '#15BE53' }
    ], { centerValue: fmtNum(data.total), centerLabel: 'Accounts' });
    renderTable(data.users || []);
  } catch (err) {
    clearTimeout(timer);
    if (usersRequest !== request) return;
    if (attempt < 1 && (err?.name === 'AbortError' || err?.name === 'TypeError')) {
      await new Promise(r => setTimeout(r, 1500));
      if (usersRequest !== request) return;
      return loadUsers(page, attempt + 1);
    }
    const detail = err?.name === 'AbortError' ? 'Timed out' : (err?.message || 'Unavailable');
    status.textContent = `Could not load accounts (${detail}). Click Refresh to retry.`;
    document.getElementById('users-tbody').innerHTML = '<tr><td colspan="6" class="empty-state">Accounts are unavailable. Click Refresh to retry.</td></tr>';
  }
}

function renderTable(users) {
  const tbody = document.getElementById('users-tbody');
  if (!users.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No matching users found.</td></tr>';
    return;
  }
  tbody.innerHTML = users.map(u => {
    const isPaid = ['pro', 'paid', 'premium', 'operative', 'command'].includes(u.tier);
    const isSusp = u.status === 'suspended';
    return `
      <tr>
        <td>
          <div style="font-weight:600;color:var(--ink);">${escHtml(u.name || u.nameMasked || 'Unnamed User')}</div>
          <div style="font-family:var(--m);font-size:11.5px;color:var(--dim);">${escHtml(u.email || u.emailMasked || u.id)}</div>
        </td>
        <td><span class="badge ${isPaid ? 'badge-ok' : 'badge-ind'}">${isPaid ? 'PRO' : 'FREE'}</span></td>
        <td><span class="badge ${u.role === 'admin' ? 'badge-or' : 'badge-mut'}">${escHtml((u.role || 'user').toUpperCase())}</span></td>
        <td><span class="badge ${isSusp ? 'badge-rose' : 'badge-ok'}">${isSusp ? 'SUSPENDED' : 'ACTIVE'}</span></td>
        <td style="font-family:var(--m);font-size:12px;color:var(--dim);">${escHtml(timeSince(u.lastLoginAt || u.createdAt))}</td>
        <td>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${u.email ? `<button type="button" class="btn btn-secondary btn-sm" data-user-action="copy-email" data-user-email="${escHtml(u.email)}">Copy Email</button>` : ''}
            <button type="button" class="btn btn-secondary btn-sm" data-user-action="inspect" data-user-id="${escHtml(u.id)}">Inspect</button>
            <button type="button" class="btn btn-secondary btn-sm" data-user-action="revoke" data-user-id="${escHtml(u.id)}">Revoke</button>
            ${isSusp
              ? `<button type="button" class="btn btn-primary btn-sm" data-user-action="reinstate" data-user-id="${escHtml(u.id)}">Reinstate</button>`
              : `<button type="button" class="btn btn-danger btn-sm" data-user-action="suspend" data-user-id="${escHtml(u.id)}">Suspend</button>`}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

document.getElementById('users-tbody').addEventListener('click', event => {
  const button = event.target.closest('[data-user-action]');
  if (!button) return;
  if (button.dataset.userAction === 'copy-email') {
    const email = button.dataset.userEmail || '';
    if (email && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(email).then(() => showToast('Copied email: ' + email, 'success')).catch(() => showToast('Copy blocked by browser', 'error'));
    }
    return;
  }
  const actions = { inspect: inspectUserProfile, revoke: revokeUserSessions, suspend: suspendUser, reinstate: reinstateUser };
  actions[button.dataset.userAction]?.(button.dataset.userId);
});
document.getElementById('users-prev').onclick = () => loadUsers(usersPage - 1);
document.getElementById('users-next').onclick = () => loadUsers(usersPage + 1);
document.getElementById('search-input').addEventListener('input', () => {
  clearTimeout(usersSearchTimer);
  usersSearchTimer = setTimeout(() => loadUsers(1), 220);
});
for (const id of ['filter-tier', 'filter-role', 'filter-status']) {
  document.getElementById(id).addEventListener('change', () => loadUsers(1));
}

let drawerRequest;
async function inspectUserProfile(userId) {
  drawerRequest?.abort();
  const request = new AbortController();
  drawerRequest = request;
  const status = document.getElementById('drawerProfileStatus');
  const retry = document.getElementById('drawerRetryBtn');
  const revoke = document.getElementById('drawerRevokeBtn');
  const suspend = document.getElementById('drawerSuspendBtn');
  const grantProBtn = document.getElementById('drawerGrantProBtn');
  const revokeProBtn = document.getElementById('drawerRevokeProBtn');
  const revealEmailBtn = document.getElementById('drawerRevealEmailBtn');
  const deleteBtn = document.getElementById('drawerDeleteBtn');
  const mailtoBtn = document.getElementById('drawerMailtoBtn');
  status.hidden = retry.hidden = true;
  if (mailtoBtn) mailtoBtn.hidden = true;
  revoke.disabled = suspend.disabled = true;
  if (grantProBtn) grantProBtn.disabled = true;
  if (revokeProBtn) revokeProBtn.disabled = true;
  if (revealEmailBtn) revealEmailBtn.disabled = true;
  if (deleteBtn) deleteBtn.disabled = true;
  for (const el of [retry, revoke, suspend, grantProBtn, revokeProBtn, revealEmailBtn, deleteBtn]) if (el) el.onclick = null;
  document.getElementById('drawerAppsTitle').textContent = '03 // CONNECTION AND CONSENT';
  const backdrop = document.getElementById('userDrawerBackdrop');
  backdrop.classList.add('open');
  document.getElementById('drawerUserName').textContent = 'Loading profile...';
  document.getElementById('drawerUserId').textContent = `ID: ${userId}`;
  document.getElementById('drawerContactBox').innerHTML = 'Retrieving...';
  document.getElementById('drawerSummaryBox').innerHTML = 'Retrieving...';
  document.getElementById('drawerAppsList').innerHTML = 'Loading...';

  try {
    const res = await adminFetch(`/admin/users/${encodeURIComponent(userId)}/profile`, {
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(12000)])
    });
    if (!res.ok) throw new Error('Could not load user profile');
    const data = await res.json();
    if (drawerRequest !== request) return;
    const u = data.user || {};
    document.getElementById('drawerUserName').textContent = u.nameMasked || 'Account details';
    document.getElementById('drawerUserId').textContent = `ID: ${userId}`;
    document.getElementById('drawerContactBox').textContent = u.emailMasked || 'Masked email unavailable';
    document.getElementById('drawerSummaryBox').textContent = [u.role, u.tier, u.status].filter(Boolean).join(' · ') || 'Account status unavailable';
    document.getElementById('drawerAppsTitle').textContent = '03 // CONNECTION AND CONSENT';
    document.getElementById('drawerAppsList').textContent = [
      u.authMethod, u.extensionBrowser, u.extensionVersion,
      u.legal?.termsVersion ? `Terms v${u.legal.termsVersion}` : ""
    ].filter(Boolean).join(' · ') || 'Connection details unavailable';
    revoke.onclick = () => revokeUserSessions(userId, false);
    if (mailtoBtn && u.email) {
      const subj = encodeURIComponent('JobXApply Account Update');
      const body = encodeURIComponent('Hi ' + (u.name || 'there') + ',\n\nThanks for using JobXApply.\n\nBest,\nSiddilingam Dhanush\nJobXApply (MissionHouse)');
      mailtoBtn.href = `mailto:${encodeURIComponent(u.email)}?subject=${subj}&body=${body}`;
      mailtoBtn.hidden = false;
    }
    if (grantProBtn) {
      grantProBtn.disabled = false;
      grantProBtn.onclick = () => quickGrantAction(userId, 'grant');
    }
    if (revokeProBtn) {
      revokeProBtn.disabled = false;
      revokeProBtn.onclick = () => quickGrantAction(userId, 'revoke');
    }
    if (revealEmailBtn) {
      revealEmailBtn.disabled = false;
      revealEmailBtn.onclick = () => revealUserEmail(userId);
    }
    if (deleteBtn) {
      const protectedRole = ['admin', 'owner'].includes(u.role);
      deleteBtn.disabled = protectedRole;
      deleteBtn.onclick = protectedRole ? null : () => deleteUserAccount(userId);
    }
    const suspBtn = suspend;
    revoke.disabled = suspend.disabled = false;
    if (u.status === 'suspended') {
      suspBtn.textContent = 'Reinstate';
      suspBtn.className = 'btn btn-primary btn-sm';
      suspBtn.onclick = () => { closeDrawer(); reinstateUser(userId); };
    } else {
      suspBtn.textContent = 'Suspend';
      suspBtn.className = 'btn btn-danger btn-sm';
      suspBtn.onclick = () => { closeDrawer(); suspendUser(userId); };
    }
  } catch {
    if (drawerRequest !== request) return;
    document.getElementById('drawerUserName').textContent = 'Profile unavailable';
    for (const id of ['drawerContactBox', 'drawerSummaryBox', 'drawerAppsList']) {
      document.getElementById(id).textContent = 'Unavailable';
    }
    status.hidden = retry.hidden = false;
    status.textContent = 'The backend did not return this profile. Try again.';
    retry.onclick = () => inspectUserProfile(userId);
  }
}

function closeDrawer(e) {
  if (e && e.target !== document.getElementById('userDrawerBackdrop')) return;
  drawerRequest?.abort();
  drawerRequest = null;
  document.getElementById('userDrawerBackdrop').classList.remove('open');
}

async function revealUserEmail(userId) {
  const reason = window.prompt('Reason for revealing this user\'s email (min 5 chars, audit logged):');
  if (!reason || reason.trim().length < 5) {
    if (reason !== null) showToast('Enter at least 5 characters for the audit reason.', 'error');
    return;
  }
  try {
    const res = await adminFetch(`/admin/users/${encodeURIComponent(userId)}/reveal-email`, {
      method: 'POST',
      body: JSON.stringify({ reason: reason.trim() })
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok || !out.ok) {
      return showToast(out.error || 'Could not reveal email', 'error');
    }
    const email = out.email || '';
    const box = document.getElementById('drawerContactBox');
    if (box) {
      box.textContent = email || 'No email on file';
      if (email && navigator.clipboard?.writeText) {
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'btn btn-secondary btn-sm';
        copyBtn.style.marginLeft = '8px';
        copyBtn.textContent = 'Copy';
        copyBtn.onclick = () => navigator.clipboard.writeText(email)
          .then(() => showToast('Email copied', 'success'))
          .catch(() => showToast('Copy blocked by browser', 'error'));
        box.appendChild(copyBtn);
      }
    }
    const mailtoBtn = document.getElementById('drawerMailtoBtn');
    if (mailtoBtn && email) {
      const subj = encodeURIComponent('JobXApply Account Update');
      const body = encodeURIComponent('Hi ' + (out.name || 'there') + ',\n\nThanks for using JobXApply.\n\nBest,\nJobXApply Support');
      mailtoBtn.href = `mailto:${encodeURIComponent(email)}?subject=${subj}&body=${body}`;
      mailtoBtn.hidden = false;
    }
    showToast('Email revealed (audit logged)', 'info');
  } catch (_) {
    showToast('Network error', 'error');
  }
}

async function deleteUserAccount(userId) {
  const reason = window.prompt('Reason for permanently deleting this account (min 5 chars, audit logged):');
  if (!reason || reason.trim().length < 5) {
    if (reason !== null) showToast('Enter at least 5 characters for the audit reason.', 'error');
    return;
  }
  const confirmWord = window.prompt('This permanently deletes the user account and profile data.\n\nType DELETE to confirm:');
  if (confirmWord !== 'DELETE') {
    showToast('Deletion cancelled.', 'info');
    return;
  }
  try {
    const res = await adminFetch(`/admin/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: {
        'X-Confirm-Delete': 'DELETE',
        'X-Audit-Reason': reason.trim()
      }
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok || !out.ok) {
      return showToast(out.error || 'Could not delete account', 'error');
    }
    closeDrawer();
    showToast('Account permanently deleted (audit logged)', 'success');
    loadUsers();
  } catch (_) {
    showToast('Network error', 'error');
  }
}

async function revokeUserSessions(userId, disconnectExtension = false) {
  if (!confirm('Revoke all active sessions for this user?')) return;
  try {
    const res = await adminFetch(`/admin/users/${encodeURIComponent(userId)}/revoke-sessions`, {
      method: 'POST',
      body: JSON.stringify({ disconnectExtension })
    });
    if (res.ok) showToast('Sessions revoked', 'success');
    else showToast((await res.json().catch(() => ({}))).error || 'Failed to revoke sessions', 'error');
  } catch (_) {
    showToast('Network error', 'error');
  }
}

async function suspendUser(userId) {
  if (!confirm('Suspend this user account?')) return;
  try {
    const res = await adminFetch(`/admin/users/${encodeURIComponent(userId)}/suspend`, { method: 'POST' });
    if (res.ok) { showToast('User suspended', 'info'); loadUsers(); }
    else showToast((await res.json().catch(() => ({}))).error || 'Failed to suspend user', 'error');
  } catch (_) { showToast('Network error', 'error'); }
}

async function reinstateUser(userId) {
  try {
    const res = await adminFetch(`/admin/users/${encodeURIComponent(userId)}/reinstate`, { method: 'POST' });
    if (res.ok) { showToast('User reinstated', 'success'); loadUsers(); }
    else showToast('Failed to reinstate user', 'error');
  } catch (_) { showToast('Network error', 'error'); }
}

async function exportUsersCSV() {
  try {
    const res = await adminFetch('/admin/exports?type=users&format=csv');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jobxapply_redacted_users_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('Exported redacted user CSV (audit logged)', 'success');
  } catch (e) {
    showToast('Export failed: ' + e.message, 'error');
  }
}

async function quickGrantAction(userId, action) {
  const promptText = action === 'grant'
    ? 'Reason for granting 30-day Pro Pass (required for audit log):'
    : 'Reason for revoking Pro Pass (required for audit log):';
  const reason = window.prompt(promptText);
  if (!reason || !reason.trim()) return;
  try {
    const res = await adminFetch('/admin/grants', {
      method: 'POST',
      body: JSON.stringify({ userId, action, days: 30, environment: 'live', reason: reason.trim() })
    });
    const out = await res.json().catch(() => ({}));
    if (res.ok) {
      showToast(action === 'grant' ? 'Pro Pass granted (audited)' : 'Pro Pass revoked (audited)', 'success');
      closeDrawer();
      loadUsers();
    } else {
      showToast(out.error || `Failed (${res.status})`, 'error');
    }
  } catch (_) {
    showToast('Network error', 'error');
  }
}

async function loadActivityStream() {
  const tbody = document.getElementById('activity-tbody');
  const statusEl = document.getElementById('activity-stream-status');
  const range = document.getElementById('activity-range')?.value || '7d';
  const eventFilter = document.getElementById('activity-event-filter')?.value || '';
  if (!tbody) return;
  if (statusEl) statusEl.textContent = 'Loading privacy-safe activity stream…';
  try {
    const q = new URLSearchParams({ range, event: eventFilter, limit: '100' });
    const res = await adminFetch(`/admin/activity-stream?${q}`, { signal: AbortSignal.timeout(15000) });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error('Stream unavailable');
    const items = Array.isArray(data.items) ? data.items : [];
    if (statusEl) statusEl.textContent = `${fmtNum(items.length)} pseudonymous events (no emails, names, or resumes)`;
    tbody.innerHTML = items.length
      ? items.map(ev => `<tr>
          <td style="font-family:var(--m);font-size:12px;color:var(--ind);">${escHtml(ev.userRef)}</td>
          <td><strong>${escHtml(ev.eventName)}</strong></td>
          <td style="font-family:var(--m);font-size:12px;color:var(--dim);">${escHtml(ev.path || ev.portal || ev.featureKey || '--')}</td>
          <td style="font-family:var(--m);text-align:right;">${ev.activeSeconds != null ? escHtml(ev.activeSeconds + 's') : '--'}</td>
          <td>${escHtml(ev.source || 'web')}</td>
          <td style="font-family:var(--m);font-size:11.5px;color:var(--dim);">${escHtml(timeSince(ev.createdAt))}</td>
        </tr>`).join('')
      : '<tr><td colspan="6" class="empty-state">No events matching this filter.</td></tr>';
  } catch {
    if (statusEl) statusEl.textContent = 'Could not load activity stream.';
    tbody.innerHTML = '<tr><td colspan="6" class="empty-state">Activity stream unavailable.</td></tr>';
  }
}

document.addEventListener("DOMContentLoaded", function () {
  var exp = document.getElementById("btn-export-users-csv");
  if (exp) exp.addEventListener("click", exportUsersCSV);
  var ref = document.getElementById("btn-refresh-users");
  if (ref) ref.addEventListener("click", function () { loadUsers(); });
  var bd = document.getElementById("userDrawerBackdrop");
  if (bd) bd.addEventListener("click", closeDrawer);
  var card = document.getElementById("userDrawerCard");
  if (card) card.addEventListener("click", function (e) { e.stopPropagation(); });
  var cl = document.getElementById("btn-close-drawer");
  if (cl) cl.addEventListener("click", function () { closeDrawer(); });

  var tabAcc = document.getElementById("tab-btn-accounts");
  var tabAct = document.getElementById("tab-btn-activity");
  var panelAcc = document.getElementById("panel-accounts");
  var panelAct = document.getElementById("panel-activity");
  function switchTab(mode) {
    var isAct = mode === 'activity';
    if (panelAcc) panelAcc.hidden = isAct;
    if (panelAct) panelAct.hidden = !isAct;
    if (tabAcc) { tabAcc.className = isAct ? 'btn btn-secondary btn-sm' : 'btn btn-primary btn-sm'; tabAcc.setAttribute('aria-selected', String(!isAct)); }
    if (tabAct) { tabAct.className = isAct ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'; tabAct.setAttribute('aria-selected', String(isAct)); }
    if (isAct) loadActivityStream();
  }
  if (tabAcc) tabAcc.addEventListener("click", function () { switchTab('accounts'); });
  if (tabAct) tabAct.addEventListener("click", function () { switchTab('activity'); });
  var refAct = document.getElementById("btn-refresh-activity");
  if (refAct) refAct.addEventListener("click", loadActivityStream);
  var actRange = document.getElementById("activity-range");
  if (actRange) actRange.addEventListener("change", loadActivityStream);
  var actFilter = document.getElementById("activity-event-filter");
  if (actFilter) actFilter.addEventListener("change", loadActivityStream);

  document.addEventListener("keydown", function (e) {
    if (e.key === 'Escape') { closeDrawer(); return; }
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (e.key === '/') {
      e.preventDefault();
      var s = document.getElementById('search-input');
      if (s && panelAcc && !panelAcc.hidden) s.focus();
    } else if (e.key === 'r' || e.key === 'R') {
      if (panelAct && !panelAct.hidden) loadActivityStream();
      else loadUsers();
    }
  });
});
