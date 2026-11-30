import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, login, loginMfa, normalizeBase, queryString, request } from '../lib/api.mjs';

/** A fetch that records its calls and answers with `status` and `body`. */
function fakeFetch(status, body) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, init });
    const text = body === undefined ? '' : JSON.stringify(body);
    return { ok: status >= 200 && status < 300, status, text: async () => text };
  };
  return Object.assign(fn, { calls });
}

test('normalizeBase: strips slashes, refuses what is not http(s)', () => {
  assert.equal(normalizeBase('https://x.nl/'), 'https://x.nl');
  assert.throws(() => normalizeBase('ftp://x.nl'), ApiError);
  assert.throws(() => normalizeBase(''), ApiError);
});

test('queryString: leaves out empty values', () => {
  assert.equal(queryString({ page: 2, q: '', x: undefined }), '?page=2');
  assert.equal(queryString({}), '');
});

test('request: token, host and the admin prefix', async () => {
  const fetch = fakeFetch(200, { count: 0, results: [] });
  await request('https://o.nl', '/submissions/', { token: 'abc', host: 'site.nl', query: { page: 1 }, fetchImpl: fetch });
  const { url, init } = fetch.calls[0];
  assert.equal(url, 'https://o.nl/api/admin/submissions/?page=1');
  assert.equal(init.headers.Authorization, 'Token abc');
  assert.equal(init.headers['X-Obelisk-Host'], 'site.nl');
});

test('request: 401 is an auth error with Obelisk\'s detail; other errors are failed', async () => {
  await assert.rejects(request('https://o.nl', '/x/', { token: 't', fetchImpl: fakeFetch(401, { detail: 'Je sessie is verlopen.' }) }),
    (e) => e.kind === 'auth' && e.message === 'Je sessie is verlopen.');
  await assert.rejects(request('https://o.nl', '/x/', { token: 't', host: 'a.nl', fetchImpl: fakeFetch(403, { detail: 'Geen rechten.' }) }),
    (e) => e.kind === 'failed' && e.status === 403);
  await assert.rejects(request('https://o.nl', '/x/', { fetchImpl: fakeFetch(400, { password: ['Te kort.'] }) }), { message: 'Te kort.' });
});

test('request: a network failure is a network error', async () => {
  const fetch = async () => { throw new Error('ECONNREFUSED'); };
  await assert.rejects(request('https://o.nl', '/x/', { fetchImpl: fetch }), (e) => e.kind === 'network');
});

test('login: a token and the user, without a host header', async () => {
  const fetch = fakeFetch(200, { token: 'k', username: 'ann', email: 'a@x.nl', is_staff: true });
  const result = await login('https://o.nl', { username: ' ann ', password: 'pw' }, fetch);
  assert.deepEqual(result, { token: 'k', user: { username: 'ann', email: 'a@x.nl', isStaff: true } });
  assert.equal(fetch.calls[0].init.headers['X-Obelisk-Host'], undefined);
  assert.deepEqual(JSON.parse(fetch.calls[0].init.body), { username: 'ann', password: 'pw' });
});

test('login: two-step verification asks for the code next', async () => {
  assert.deepEqual(await login('https://o.nl', { username: 'a', password: 'b' }, fakeFetch(200, { mfa_required: true, mfa_token: 'm' })), { mfaToken: 'm' });
  const fetch = fakeFetch(200, { token: 'k', username: 'a' });
  await loginMfa('https://o.nl', { mfaToken: 'm', code: ' 123456 ' }, fetch);
  assert.equal(fetch.calls[0].url, 'https://o.nl/api/admin/auth/login/mfa/');
  assert.deepEqual(JSON.parse(fetch.calls[0].init.body), { mfa_token: 'm', code: '123456' });
});

test('login: empty fields fail before asking Obelisk', async () => {
  const fetch = fakeFetch(200, {});
  await assert.rejects(login('https://o.nl', { username: '', password: 'x' }, fetch), ApiError);
  await assert.rejects(loginMfa('https://o.nl', { mfaToken: 'm', code: ' ' }, fetch), ApiError);
  assert.equal(fetch.calls.length, 0);
});

test('download: the bytes and the file name from Content-Disposition', async () => {
  const { attachmentName, download } = await import('../lib/api.mjs');
  const fetch = async () => ({
    ok: true, status: 200, headers: { get: () => 'attachment; filename="submissions-20261130.csv"' },
    arrayBuffer: async () => new TextEncoder().encode('a,b\n1,2').buffer, text: async () => '',
  });
  const file = await download('https://o.nl', '/submissions/export/', { token: 't', host: 'x.nl', fetchImpl: fetch });
  assert.equal(file.name, 'submissions-20261130.csv');
  assert.equal(file.data.toString(), 'a,b\n1,2');
  assert.equal(attachmentName(null), null);
});
