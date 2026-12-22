import { checkDuplicate, login, logout, saveApplication } from '../lib/api.js';
import { getConfig, getSession, saveConfig } from '../lib/storage.js';
import { extractJobDataFromPage } from '../content/extractor.js';

const el = (id) => document.getElementById(id);

const state = {
  existingDuplicateId: null,
  currentUser: null,
};

function show(node) {
  node.classList.remove('hidden');
}

function hide(node) {
  node.classList.add('hidden');
}

function clearAlerts() {
  hide(el('auth-error'));
  hide(el('save-error'));
  hide(el('save-success'));
  hide(el('duplicate-warning'));
}

function showError(targetId, message) {
  const node = el(targetId);
  node.textContent = message;
  show(node);
}

async function openDashboard(path = '/dashboard') {
  const { dashboardUrl } = await getConfig();
  chrome.tabs.create({ url: `${dashboardUrl}${path}` });
}

async function populateFromActiveTab() {
  const statusEl = el('extract-status');
  statusEl.textContent = 'Reading page details…';

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !tab.url || !/^https?:/i.test(tab.url)) {
      statusEl.textContent = 'Unsupported page — enter job details manually.';
      return;
    }

    el('job-url').value = tab.url;

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractJobDataFromPage,
    });

    const data = results?.[0]?.result;
    if (!data) {
      statusEl.textContent = 'Could not extract details — enter manually.';
      return;
    }

    el('job-title').value = data.jobTitle || '';
    el('job-company').value = data.company || '';
    el('job-location').value = data.location || '';
    el('job-salary').value = data.salary || '';
    el('job-platform').value = data.sourcePlatform || 'Other';
    el('job-type').value = data.jobType || 'full-time';
    el('job-url').value = data.jobUrl || tab.url;
    el('job-description').value = data.description || '';

    statusEl.textContent = `Extracted via ${data.extractionMethod} — please review before saving.`;
  } catch {
    statusEl.textContent = 'Manual entry mode (page access not available for this site).';
  }
}

function renderAuthView() {
  hide(el('save-view'));
  hide(el('btn-logout'));
  show(el('auth-view'));
}

async function renderSaveView(user) {
  state.currentUser = user;
  hide(el('auth-view'));
  show(el('save-view'));
  show(el('btn-logout'));
  el('user-badge').textContent = user?.email ? `Signed in as ${user.email}` : 'Signed in';
  clearAlerts();
  await populateFromActiveTab();
}

function collectFormPayload(allowDuplicate = false) {
  const deadlineRaw = el('job-deadline').value;
  return {
    jobTitle: el('job-title').value.trim(),
    company: el('job-company').value.trim(),
    location: el('job-location').value.trim(),
    salary: el('job-salary').value.trim(),
    sourcePlatform: el('job-platform').value,
    jobType: el('job-type').value,
    status: el('job-status').value,
    deadline: deadlineRaw ? new Date(deadlineRaw).toISOString() : null,
    jobUrl: el('job-url').value.trim(),
    description: el('job-description').value.trim(),
    notes: el('job-notes').value.trim(),
    allowDuplicate,
  };
}

function showDuplicateWarning(existingApp) {
  state.existingDuplicateId = existingApp?._id || null;
  el('duplicate-desc').textContent = existingApp
    ? `"${existingApp.jobTitle}" at ${existingApp.company} is already saved with status "${existingApp.status}".`
    : 'An application with this normalized job URL already exists.';
  show(el('duplicate-warning'));
}

async function handleSaveJob(allowDuplicate = false) {
  clearAlerts();
  const payload = collectFormPayload(allowDuplicate);
  if (!payload.jobTitle || !payload.company) {
    showError('save-error', 'Job title and company name are required.');
    return;
  }

  const saveBtn = el('btn-save-job');
  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving…';

  try {
    // Only send URL for duplicate check once the user explicitly clicks Save
    if (payload.jobUrl && !allowDuplicate) {
      const dupRes = await checkDuplicate(payload.jobUrl);
      if (dupRes.ok && dupRes.data?.data?.isDuplicate) {
        showDuplicateWarning(dupRes.data.data.existingApplication);
        return;
      }
    }

    const res = await saveApplication(payload);
    if (res.status === 409 && res.data?.code === 'DUPLICATE_APPLICATION') {
      showDuplicateWarning(res.data?.data?.existingApplication);
      return;
    }

    if (!res.ok) {
      throw new Error(res.data?.message || 'Failed to save opportunity.');
    }

    const saved = res.data.data.application;
    const successEl = el('save-success');
    successEl.textContent = `Saved "${saved.jobTitle}" at ${saved.company}!`;
    show(successEl);

    chrome.runtime.sendMessage({
      type: 'NOTIFY',
      title: 'Saved to ApplyTrack',
      message: `${saved.jobTitle} at ${saved.company}`,
    });
  } catch (err) {
    if (/session expired|authentication/i.test(err.message)) {
      renderAuthView();
      showError('auth-error', err.message);
    } else {
      showError('save-error', err.message || 'Could not save application. Check your connection.');
    }
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save Opportunity';
  }
}

async function init() {
  const cfg = await getConfig();
  el('cfg-api-url').value = cfg.apiBaseUrl;
  el('cfg-dashboard-url').value = cfg.dashboardUrl;

  const session = await getSession();
  if (session.accessToken && session.user) {
    await renderSaveView(session.user);
  } else {
    renderAuthView();
  }

  // Settings panel toggle
  el('btn-settings-toggle').addEventListener('click', () => {
    el('settings-panel').classList.toggle('hidden');
  });

  el('btn-save-config').addEventListener('click', async () => {
    await saveConfig({
      apiBaseUrl: el('cfg-api-url').value,
      dashboardUrl: el('cfg-dashboard-url').value,
    });
    hide(el('settings-panel'));
  });

  // Login form
  el('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlerts();
    const btn = el('btn-login');
    btn.disabled = true;
    btn.textContent = 'Signing in…';
    try {
      const user = await login(el('login-email').value.trim(), el('login-password').value);
      await renderSaveView(user);
    } catch (err) {
      showError('auth-error', err.message || 'Login failed');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Sign in';
    }
  });

  // Logout
  el('btn-logout').addEventListener('click', async () => {
    await logout();
    renderAuthView();
  });

  // Re-extract
  el('btn-reextract').addEventListener('click', async () => {
    clearAlerts();
    await populateFromActiveTab();
  });

  // Save job
  el('job-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    await handleSaveJob(false);
  });

  el('btn-save-anyway').addEventListener('click', async () => {
    await handleSaveJob(true);
  });

  el('btn-open-existing').addEventListener('click', () => {
    if (state.existingDuplicateId) {
      openDashboard(`/applications/${state.existingDuplicateId}`);
    } else {
      openDashboard('/applications');
    }
  });

  el('btn-open-dashboard').addEventListener('click', () => openDashboard('/dashboard'));
  el('btn-open-dashboard-unauth').addEventListener('click', () => openDashboard('/dashboard'));
  el('btn-open-register').addEventListener('click', () => openDashboard('/register'));
}

document.addEventListener('DOMContentLoaded', init);
