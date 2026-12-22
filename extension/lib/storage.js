export const DEFAULT_CONFIG = {
  apiBaseUrl: 'http://localhost:5000/api/v1',
  dashboardUrl: 'http://localhost:5173',
};

export async function getConfig() {
  const { config } = await chrome.storage.local.get('config');
  return {
    apiBaseUrl: (config?.apiBaseUrl || DEFAULT_CONFIG.apiBaseUrl).replace(/\/+$/, ''),
    dashboardUrl: (config?.dashboardUrl || DEFAULT_CONFIG.dashboardUrl).replace(/\/+$/, ''),
  };
}

export async function saveConfig(next) {
  const current = await getConfig();
  const merged = {
    apiBaseUrl: (next.apiBaseUrl || current.apiBaseUrl).trim().replace(/\/+$/, ''),
    dashboardUrl: (next.dashboardUrl || current.dashboardUrl).trim().replace(/\/+$/, ''),
  };
  await chrome.storage.local.set({ config: merged });
  return merged;
}

export async function getSession() {
  const data = await chrome.storage.local.get(['accessToken', 'refreshToken', 'user']);
  return {
    accessToken: data.accessToken || null,
    refreshToken: data.refreshToken || null,
    user: data.user || null,
  };
}

export async function saveSession({ accessToken, refreshToken, user }) {
  const payload = {};
  if (accessToken !== undefined) payload.accessToken = accessToken;
  if (refreshToken !== undefined) payload.refreshToken = refreshToken;
  if (user !== undefined) payload.user = user;
  await chrome.storage.local.set(payload);
}

export async function clearSession() {
  await chrome.storage.local.remove(['accessToken', 'refreshToken', 'user']);
}
