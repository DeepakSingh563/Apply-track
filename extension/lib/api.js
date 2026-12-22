import { clearSession, getConfig, getSession, saveSession } from './storage.js';

let refreshInFlight = null;

async function parseJsonSafe(res) {
  try {
    return await res.json();
  } catch {
    return { success: false, message: `Server returned status ${res.status}` };
  }
}

export async function refreshTokens() {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const { apiBaseUrl } = await getConfig();
    const { refreshToken } = await getSession();
    if (!refreshToken) {
      await clearSession();
      throw new Error('Session expired. Please log in again.');
    }

    const res = await fetch(`${apiBaseUrl}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Type': 'extension',
      },
      body: JSON.stringify({
        refreshToken,
        clientType: 'extension',
      }),
    });

    const data = await parseJsonSafe(res);
    if (!res.ok || !data?.data?.accessToken) {
      await clearSession();
      throw new Error(data?.message || 'Session expired. Please log in again.');
    }

    await saveSession({
      accessToken: data.data.accessToken,
      refreshToken: data.data.refreshToken || refreshToken,
      user: data.data.user,
    });

    return data.data;
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

export async function apiFetch(path, options = {}, retryOnAuth = true) {
  const { apiBaseUrl } = await getConfig();
  const { accessToken } = await getSession();

  const headers = {
    'Content-Type': 'application/json',
    'X-Client-Type': 'extension',
    ...(options.headers || {}),
  };

  if (accessToken && !options.skipAuth) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const res = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && retryOnAuth && !options.skipAuth) {
    await refreshTokens();
    return apiFetch(path, options, false);
  }

  const data = await parseJsonSafe(res);
  return { ok: res.ok, status: res.status, data };
}

export async function login(email, password) {
  const { ok, data } = await apiFetch(
    '/auth/login',
    {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email, password, clientType: 'extension' }),
    },
    false
  );

  if (!ok || !data?.data?.accessToken) {
    throw new Error(data?.message || 'Invalid email or password');
  }

  await saveSession({
    accessToken: data.data.accessToken,
    refreshToken: data.data.refreshToken,
    user: data.data.user,
  });

  return data.data.user;
}

export async function logout() {
  const { refreshToken } = await getSession();
  try {
    await apiFetch(
      '/auth/logout',
      {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ refreshToken }),
      },
      false
    );
  } finally {
    await clearSession();
  }
}

export async function checkDuplicate(url) {
  const encoded = encodeURIComponent(url);
  return apiFetch(`/applications/check-duplicate?url=${encoded}`, { method: 'GET' });
}

export async function saveApplication(payload) {
  return apiFetch('/applications', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
