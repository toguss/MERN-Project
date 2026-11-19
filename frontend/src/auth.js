const KEY = 'geogame_session';

export function saveSession(user, token) {
  localStorage.setItem(KEY, JSON.stringify({ user, token }));
}

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

// the server sends back a refreshed token on every authenticated call
export function updateToken(token) {
  const session = getSession();
  if (session) saveSession(session.user, token);
}

export function clearSession() {
  localStorage.removeItem(KEY);
}
