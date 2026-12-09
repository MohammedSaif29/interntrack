/** An error from the API: the HTTP status, a message to show, and per-field messages for forms. */
export class ApiError extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

let handleUnauthorized = () => {};

/** AuthProvider registers this so an expired session sends the user back to the login page. */
export function setUnauthorizedHandler(handler) {
  handleUnauthorized = handler;
}

/**
 * Every API call goes through here. Requests use relative /api URLs: in development Vite proxies
 * them to Express, and in production Express serves this app itself, so it's always one origin
 * and the httpOnly session cookie is sent automatically.
 */
async function request(method, path, body) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }

  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    // A 401 from /auth/* means "wrong password" or "not logged in yet", not an expired session.
    if (response.status === 401 && !path.startsWith('/auth/')) handleUnauthorized();

    const fallback =
      response.status >= 500
        ? 'The server ran into a problem. Try again in a moment.'
        : `Request failed (${response.status}).`;
    throw new ApiError(response.status, data?.error?.message ?? fallback, data?.error?.fields);
  }

  return data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
};
