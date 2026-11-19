export const API = import.meta.env.PROD ? '' : 'http://localhost:5000';

// Sends a POST request with JSON, returns { status, data }
export async function postJSON(path, body) {
  const response = await fetch(API + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  return { status: response.status, data: data };
}
