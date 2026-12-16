import { API_TIMEOUT_MS, API_URL } from '../config';

/**
 * Error thrown for any failed API call. `code` matches the API's error codes (SRS §7.1),
 * e.g. "VALIDATION_FAILED", "UNAUTHENTICATED", or "NETWORK_ERROR" / "TIMEOUT" for connection problems.
 */
export class ApiError extends Error {
  constructor(code, message, { status = 0, details } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

/**
 * Calls the BrainQuest API and returns the parsed JSON body.
 *   const me = await apiRequest('/me', { token });
 *   await apiRequest('/children', { method: 'POST', body: { displayName: 'Mia' }, token });
 *
 * Phase 1.3 adds automatic access-token refresh on top of this.
 */
export async function apiRequest(path, { method = 'GET', body, token, signal } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  if (signal) signal.addEventListener('abort', () => controller.abort());

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (e) {
    if (e.name === 'AbortError') {
      throw new ApiError('TIMEOUT', 'The server took too long to answer.');
    }
    throw new ApiError('NETWORK_ERROR', 'Could not reach the server. Check your connection.');
  } finally {
    clearTimeout(timer);
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new ApiError('INVALID_RESPONSE', 'The server sent an unexpected response.', {
        status: response.status,
      });
    }
  }

  if (!response.ok) {
    const err = data?.error ?? {};
    throw new ApiError(
      err.code ?? 'INTERNAL',
      err.message ?? `Request failed (${response.status}).`,
      {
        status: response.status,
        details: err.details,
      },
    );
  }
  return data;
}
