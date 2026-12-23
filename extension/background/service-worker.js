import { getConfig, getSession } from '../lib/storage.js';
import { apiFetch } from '../lib/api.js';

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get('config', (res) => {
    if (!res.config) {
      chrome.storage.local.set({
        config: {
          apiBaseUrl: 'https://apply-track-mfc4.onrender.com/api/v1',
          dashboardUrl: 'https://apply-track-ocyy.vercel.app',
        },
      });
    }
  });
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'NOTIFY') {
    chrome.notifications.create({
      type: 'basic',
      iconUrl: '../icons/icon128.png',
      title: message.title || 'ApplyTrack',
      message: message.message || '',
    });
    sendResponse({ ok: true });
    return true;
  }

  if (message?.type === 'OPEN_DASHBOARD') {
    getConfig().then(({ dashboardUrl }) => {
      const target = message.path ? `${dashboardUrl}${message.path}` : `${dashboardUrl}/dashboard`;
      chrome.tabs.create({ url: target });
      sendResponse({ ok: true });
    });
    return true;
  }

  if (message?.type === 'CHECK_AUTH') {
    getSession().then(async (session) => {
      if (!session.accessToken && !session.refreshToken) {
        sendResponse({ authenticated: false });
        return;
      }
      try {
        const res = await apiFetch('/auth/me');
        sendResponse({ authenticated: res.ok, user: res.data?.data?.user || null });
      } catch {
        sendResponse({ authenticated: false });
      }
    });
    return true;
  }

  return false;
});
