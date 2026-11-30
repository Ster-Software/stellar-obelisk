// Obelisk's admin API (the same one its mobile app uses): logging in for a token of this device, and requests with
// `Authorization: Token …` and `X-Obelisk-Host: <domain>` for the website they are about. Errors are ApiErrors with a
// `kind` the views can act on: 'auth' (log in again), 'network', 'failed'.

export const PREFIX = '/api/admin';
const TIMEOUT = 30_000;

export class ApiError extends Error {
  constructor(kind, message, status = 0) {
    super(message);
    this.kind = kind;
    this.status = status;
  }
}

/** "https://x.nl/" → "https://x.nl"; anything else than http(s) is refused. */
export function normalizeBase(base) {
  const value = String(base || '').trim().replace(/\/+$/, '');
  if (!/^https?:\/\/[^/\s]+/i.test(value)) throw new ApiError('failed', `Geen geldig serveradres: ${base}`);
  return value;
}

/** A query string from an object, without empty values. */
export function queryString(query = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}

/** The text of an error answer: DRF's `detail`, the first field error, or the status. */
async function errorText(response) {
  const body = await response.text().catch(() => '');
  try {
    const data = JSON.parse(body);
    if (typeof data?.detail === 'string') return data.detail;
    const first = data && typeof data === 'object' ? Object.values(data)[0] : null;
    if (Array.isArray(first) && first.length) return String(first[0]);
  } catch { /* not JSON */ }
  return `Obelisk antwoordde met ${response.status}.`;
}

/** Sends one request and checks the answer's status; resolves with the Response. */
async function send(base, path, { token, host, method = 'GET', body, query, accept = 'application/json', fetchImpl = globalThis.fetch } = {}) {
  const headers = { Accept: accept };
  if (token) headers.Authorization = `Token ${token}`;
  if (host) headers['X-Obelisk-Host'] = host;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let response;
  try {
    response = await fetchImpl(`${normalizeBase(base)}${PREFIX}${path}${queryString(query)}`, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(TIMEOUT),
    });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError('network', `Obelisk is niet bereikbaar (${error.message}).`);
  }
  if (response.status === 401 || (response.status === 403 && token && !host)) {
    throw new ApiError('auth', await errorText(response), response.status);
  }
  if (!response.ok) throw new ApiError('failed', await errorText(response), response.status);
  return response;
}

/** One request to the API; resolves with the parsed JSON (null for an empty answer). */
export async function request(base, path, options = {}) {
  const text = await (await send(base, path, options)).text();
  return text ? JSON.parse(text) : null;
}

/** The file name of a download from its Content-Disposition, or null. */
export function attachmentName(header) {
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(header || '');
  return match ? decodeURIComponent(match[1]) : null;
}

/** A file from the API (an export): { name, data } with the bytes as a Buffer. */
export async function download(base, path, options = {}) {
  const response = await send(base, path, { ...options, accept: '*/*' });
  return {
    name: attachmentName(response.headers?.get?.('content-disposition')),
    data: Buffer.from(await response.arrayBuffer()),
  };
}

/** What a login answer means: { token, user } when done, { mfaToken } when a code is needed next. */
export function loginResult(data) {
  if (data?.mfa_required) return { mfaToken: data.mfa_token };
  if (!data?.token) throw new ApiError('failed', 'Obelisk gaf geen token terug.');
  const { token, ...user } = data;
  return { token, user: { username: user.username || '', email: user.email || '', isStaff: Boolean(user.is_staff) } };
}

/** Step one: username and password, without a host (so Obelisk gives a token instead of a session). */
export async function login(base, { username, password }, fetchImpl) {
  if (!username?.trim() || !password) throw new ApiError('failed', 'Vul je gebruikersnaam en wachtwoord in.');
  return loginResult(await request(base, '/auth/login/', { method: 'POST', body: { username: username.trim(), password }, fetchImpl }));
}

/** Step two with two-step verification: the code from the authenticator app (or a recovery code). */
export async function loginMfa(base, { mfaToken, code }, fetchImpl) {
  if (!mfaToken) throw new ApiError('failed', 'Log opnieuw in.');
  if (!String(code || '').trim()) throw new ApiError('failed', 'Vul de code in.');
  return loginResult(await request(base, '/auth/login/mfa/', { method: 'POST', body: { mfa_token: mfaToken, code: String(code).trim() }, fetchImpl }));
}
