import { getSession, updateToken, clearSession } from './auth';

export const API = import.meta.env.PROD ? '' : 'http://localhost:5000';

// needsAuth = true attaches the JWT and keeps the stored token fresh
export async function postJSON(path, body = {}, needsAuth = false) {
  const payload = { ...body };
  if (needsAuth) {
    const session = getSession();
    payload.jwtToken = session ? session.token : '';
  }

  const response = await fetch(API + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await response.json();

  if (needsAuth) {
    if (response.status === 401) {
      // token missing/expired: log out and go to the login page
      clearSession();
      window.location.assign('/');
    } else if (data.jwtToken) {
      updateToken(data.jwtToken);
    }
  }

  return { status: response.status, data };
}
