import { apiRequest } from '../api/client';
import { queryClient } from '../api/queryClient';
import { useAuthStore } from '../stores/authStore';
import { useSessionStore } from '../stores/sessionStore';
import { clearSession, loadSession, saveSession } from './tokenStorage';

/**
 * Parent session: sign up, log in, log out, restore at startup, and API calls that refresh an
 * expired access token automatically (SRS §8.1).
 */

// Version of the privacy policy and terms shown at sign-up; must match the API's
// CURRENT_CONSENT_VERSION (api/src/config/constants.js).
export const CONSENT_VERSION = '2026-12';

async function startSession({ parent, accessToken, refreshToken }) {
  await saveSession({ parent, accessToken, refreshToken });
  useAuthStore.getState().setSession({ parent, accessToken, refreshToken });
}

/** Forget everything about the parent on this device (SRS §6). */
async function endSession() {
  await clearSession();
  useSessionStore.getState().reset();
  queryClient.clear();
  useAuthStore.getState().setSignedOut();
}

export async function signUp({ name, email, password }) {
  const result = await apiRequest('/auth/register', {
    method: 'POST',
    body: { name, email, password, isAdultConfirmed: true, consentVersion: CONSENT_VERSION },
  });
  await startSession(result);
}

export async function logIn({ email, password }) {
  const result = await apiRequest('/auth/login', { method: 'POST', body: { email, password } });
  await startSession(result);
}

export async function logOut() {
  const { refreshToken } = useAuthStore.getState();
  try {
    // Best effort: tell the server to end this session. Logging out works offline too.
    await authedRequest('/auth/logout', { method: 'POST', body: { refreshToken } });
  } catch {
    // ignore
  }
  await endSession();
}

/** Changes the parent's name (PATCH /me). */
export async function updateName(name) {
  const { parent } = await authedRequest('/me', { method: 'PATCH', body: { name } });
  useAuthStore.getState().setParent(parent);
  await saveSession({ ...useAuthStore.getState(), parent });
  return parent;
}

/**
 * Changes the password (POST /me/password). The server ends every session and sends this device
 * new tokens, so other phones are logged out and this one stays in.
 */
export async function changePassword({ currentPassword, newPassword }) {
  const result = await authedRequest('/me/password', {
    method: 'POST',
    body: { currentPassword, newPassword },
  });
  await startSession(result);
}

// One refresh at a time: the server treats a reused refresh token as stolen.
let refreshing = null;

function refreshTokens() {
  refreshing ??= (async () => {
    try {
      const { refreshToken } = useAuthStore.getState();
      if (!refreshToken) throw Object.assign(new Error('No session'), { status: 401 });
      const result = await apiRequest('/auth/refresh', { method: 'POST', body: { refreshToken } });
      await startSession(result);
    } catch (err) {
      if (err.status === 401) await endSession(); // session is over: back to the login screen
      throw err;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/**
 * Like apiRequest, but sends the parent's access token. If it has expired, refreshes once and
 * retries. If the session is over, logs out locally (the route guards then show the welcome screen).
 */
export async function authedRequest(path, options = {}) {
  const send = () => apiRequest(path, { ...options, token: useAuthStore.getState().accessToken });
  try {
    if (refreshing) await refreshing;
    return await send();
  } catch (err) {
    if (err.status === 401 && err.code === 'TOKEN_EXPIRED') {
      await refreshTokens();
      return send();
    }
    if (err.status === 401) await endSession();
    throw err;
  }
}

/**
 * Called once at startup. Shows the saved session straight away (so the app works offline),
 * then checks it with the server in the background.
 */
export async function restoreSession() {
  const saved = await loadSession();
  if (!saved) {
    useAuthStore.getState().setSignedOut();
    return;
  }
  useAuthStore.getState().setSession(saved);

  const check = authedRequest('/me')
    .then(({ parent }) => {
      useAuthStore.getState().setParent(parent);
      return saveSession({ ...useAuthStore.getState(), parent });
    })
    .catch(() => {
      // Offline or server down: keep the saved session. A 401 already logged out in authedRequest.
    });

  // Without saved parent details there is nothing to show yet, so wait for the server.
  if (!saved.parent) await check;
}
