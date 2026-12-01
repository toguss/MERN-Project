// ============================================================================
// api.test.js - automated tests for every GeoGame API endpoint.
// Run with:  npm test
// The real api.js runs against a fake in-memory database (fake-mongo.js),
// and emails are only printed (console mode), so nothing real is touched.
// ============================================================================
const { test, before, after } = require('node:test');
const assert = require('node:assert');

// settings for the test run (set BEFORE api.js loads; .env never overrides these)
process.env.EMAIL_PROVIDER = 'console';           // never send real emails from tests
process.env.ACCESS_TOKEN_SECRET = 'test-secret';  // JWTs signed with a throwaway secret

const express = require('express');
const api = require('../api.js');
const email = require('../email.js');
const { createFakeClient } = require('./fake-mongo.js');

let server;
let base;   // e.g. http://localhost:54321

// start the API on a random free port before the tests
before(async () => {
  const app = express();
  app.use(express.json());
  api.setApp(app, createFakeClient());
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = 'http://localhost:' + server.address().port;
});

after(() => server.close());

// helper: POST some JSON, return { status, body }
async function post(route, body, jwt) {
  const headers = { 'Content-Type': 'application/json' };
  if (jwt) headers.Authorization = 'Bearer ' + jwt;
  const res = await fetch(base + '/api/' + route, { method: 'POST', headers, body: JSON.stringify(body) });
  return { status: res.status, body: await res.json() };
}

// helper: pull the token out of the newest email's link
function tokenFromLastEmail() {
  const html = email.outbox.at(-1).html;
  return html.match(/token=([a-f0-9]+)/)[1];
}

const player = { firstName: 'Test', lastName: 'User', login: 'tester', email: 'tester@example.com', password: 'secret1' };
let jwt;   // filled in by the login test, used by the game tests

test('health check works', async () => {
  const res = await fetch(base + '/api/health');
  assert.strictEqual(res.status, 200);
});

test('register: missing fields -> 400', async () => {
  const { status } = await post('register', { login: 'x' });
  assert.strictEqual(status, 400);
});

test('register: new account -> 201 and a verification email', async () => {
  const { status } = await post('register', player);
  assert.strictEqual(status, 201);
  assert.strictEqual(email.outbox.at(-1).to, player.email);
});

test('register: same username again -> 409', async () => {
  const { status } = await post('register', player);
  assert.strictEqual(status, 409);
});

test('login before verifying email -> 403', async () => {
  const { status, body } = await post('login', { login: player.login, password: player.password });
  assert.strictEqual(status, 403);
  assert.strictEqual(body.needsVerification, true);
});

test('verify-email link marks the account verified', async () => {
  const res = await fetch(base + '/api/verify-email?token=' + tokenFromLastEmail(), { redirect: 'manual' });
  assert.strictEqual(res.status, 302);
  assert.match(res.headers.get('location'), /verified=1/);
});

test('login: wrong password -> 401', async () => {
  const { status } = await post('login', { login: player.login, password: 'wrong-password' });
  assert.strictEqual(status, 401);
});

test('login: correct password -> 200 with a token', async () => {
  const { status, body } = await post('login', { login: player.login, password: player.password });
  assert.strictEqual(status, 200);
  assert.strictEqual(body.firstName, 'Test');
  assert.ok(body.accessToken);
  jwt = body.accessToken;
});

test('savegame without a token -> 401', async () => {
  const { status } = await post('savegame', { mode: 'flag', correct: 5, total: 10 });
  assert.strictEqual(status, 401);
});

test('savegame -> 200, score is 100 per correct answer', async () => {
  const { status, body } = await post('savegame', { mode: 'flag', correct: 7, total: 10, bestRun: 4, durationSec: 60 }, jwt);
  assert.strictEqual(status, 200);
  assert.strictEqual(body.score, 700);
  assert.strictEqual(body.newHighScore, true);
});

test('profile shows the saved game', async () => {
  const { status, body } = await post('profile', {}, jwt);
  assert.strictEqual(status, 200);
  assert.strictEqual(body.highScores.flag, 700);
  assert.strictEqual(body.recentGames.length, 1);
});

test('history lists the game', async () => {
  const { status, body } = await post('history', { page: 1, pageSize: 10 }, jwt);
  assert.strictEqual(status, 200);
  assert.strictEqual(body.totalGames, 1);
});

test('leaderboard is public and ranks the player', async () => {
  const { status, body } = await post('leaderboard', { mode: 'flag', limit: 10 });
  assert.strictEqual(status, 200);
  assert.strictEqual(body.entries[0].login, player.login);
  assert.strictEqual(body.entries[0].score, 700);
});

test('forgot + reset password, then log in with the new one', async () => {
  const forgot = await post('forgotpassword', { email: player.email });
  assert.strictEqual(forgot.status, 200);

  const reset = await post('resetpassword', { token: tokenFromLastEmail(), password: 'newpass1' });
  assert.strictEqual(reset.status, 200);

  const login = await post('login', { login: player.email, password: 'newpass1' });
  assert.strictEqual(login.status, 200);
});
