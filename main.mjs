// The Obelisk extension's main code: logging in (a token for this device, kept in the extension's storage), and what
// the Obelisk panel asks of Obelisk's admin API (lib/resources.mjs says what is allowed). For the chosen website it
// checks for new submissions: a dot on the icon, a notice, and the automation trigger "Nieuwe inzending".
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { activityBar, automations, browser, chats, commands, notify, panels, settings, storage } from 'stellar/extension';
import { ApiError, download, login, loginMfa, request } from './lib/api.mjs';
import { newerThan, toNotify } from './lib/fresh.mjs';
import {
  actionRequest, exportRequest, itemPath, listRequest, safeFileName, submissionPrompt,
} from './lib/resources.mjs';

const PANEL = 'obelisk';
const SERVER = 'obelisk.server';
const DEFAULT_SERVER = 'https://obelisk.stersoftware.com';
const CHECK_EVERY = 5 * 60_000;

const server = async () => (await settings.get(SERVER)) || DEFAULT_SERVER;

// The second login step needs the token of the first; it only lives until it is used (or the extension restarts).
let pendingMfa = null;

async function session() {
  const saved = await storage.get('session');
  if (!saved?.token) throw new ApiError('auth', 'Log in bij Obelisk.');
  return saved;
}

/** A refused token ends the session, so the panel shows the login again. */
async function withSession(fn) {
  const saved = await session();
  try {
    return await fn(saved);
  } catch (error) {
    if (error.kind === 'auth') {
      await storage.delete('session');
      panels.emit(PANEL, 'session', null);
    }
    throw error;
  }
}

const api = (apiPath, options = {}) => withSession((s) => request(s.base, apiPath, { ...options, token: s.token }));

/** A handler's answer for the panel: { data } or { error: { kind, message } }. */
const answer = (fn) => async (args) => {
  try {
    return { data: await fn(args || {}) };
  } catch (error) {
    return { error: { kind: error.kind || 'failed', message: error.message } };
  }
};

async function finishLogin(base, result) {
  if (result.mfaToken) {
    pendingMfa = { base, token: result.mfaToken };
    return { mfa: true };
  }
  pendingMfa = null;
  await storage.set('session', { base, token: result.token, user: result.user });
  return { user: result.user };
}

/** The dot on the icon, and a notice plus the automation for each submission that came in since the last check. */
async function updateFresh(host, recent) {
  const seen = (await storage.get(`seen:${host}`)) || 0;
  await activityBar.update({ state: { fresh: newerThan(recent, seen).length } }, { window: 'all' });
  const { fresh, remember } = toNotify(recent, await storage.get(`notified:${host}`));
  await storage.set(`notified:${host}`, remember);
  for (const s of fresh.slice().reverse()) {
    notify({ title: 'Nieuwe inzending', body: `${s.form_name} op ${host}${s.subscriber_email ? ` · ${s.subscriber_email}` : ''}` });
    automations.trigger('submission', {
      website: host, form: s.form_name, email: s.subscriber_email || '', id: String(s.id), date: s.created_at,
    }).catch(() => {});
  }
}

async function dashboard({ host }) {
  const data = await api('/dashboard/', { host });
  await updateFresh(host, data?.recent_submissions);
  return data;
}

async function checkFresh() {
  const host = await storage.get('site');
  if (!host || !(await storage.get('session'))) return;
  await dashboard({ host }).catch(() => {});
}

/** An export in the Downloads folder (under a new name when one is there), shown in the Finder. */
async function exportFile({ host, kind, format }) {
  const { path: apiPath, query } = exportRequest(kind, format);
  const file = await withSession((s) => download(s.base, apiPath, { token: s.token, host, query }));
  const dir = path.join(os.homedir(), 'Downloads');
  const name = safeFileName(file.name, `${kind}.${format}`);
  const { name: base, ext } = path.parse(name);
  let target = path.join(dir, name);
  for (let i = 1; await fs.access(target).then(() => true, () => false); i += 1) target = path.join(dir, `${base}-${i}${ext}`);
  await fs.writeFile(target, file.data);
  if (process.platform === 'darwin') execFile('open', ['-R', target], () => {});
  notify.success({ title: 'Export klaar', body: path.basename(target) });
  return { file: target };
}

/** A new chat about a submission; the rows come from the panel (what it shows of it). */
async function chatAbout({ host, submission, rows }) {
  if (!submission?.form_name || !Array.isArray(rows)) throw new ApiError('failed', 'Onbekende inzending.');
  const clean = rows.slice(0, 100).map((r) => ({ label: String(r?.label ?? '').slice(0, 200), value: String(r?.value ?? '').slice(0, 5000) }));
  await chats.new({ prompt: submissionPrompt({ host, submission, rows: clean }), title: `Inzending ${submission.form_name}` });
  return true;
}

const handlers = {
  session: async () => {
    const saved = await storage.get('session');
    return saved ? { user: saved.user, base: saved.base } : null;
  },
  login: answer(async ({ username, password }) => {
    const base = await server();
    return finishLogin(base, await login(base, { username, password }));
  }),
  loginMfa: answer(async ({ code }) => {
    if (!pendingMfa) throw new ApiError('failed', 'Log opnieuw in.');
    return finishLogin(pendingMfa.base, await loginMfa(pendingMfa.base, { mfaToken: pendingMfa.token, code }));
  }),
  cancelMfa: async () => { pendingMfa = null; return true; },
  logout: async () => {
    await api('/auth/logout/', { method: 'POST', body: {} }).catch(() => {});
    await storage.delete('session');
    await activityBar.update({ state: { fresh: 0 } }, { window: 'all' });
    return true;
  },
  websites: answer(() => api('/my-websites/')),
  dashboard: answer(dashboard),
  list: answer(({ host, kind, page, q, filters }) => {
    const { path: apiPath, query } = listRequest(kind, { page, q, filters });
    return api(apiPath, { host, query });
  }),
  item: answer(({ host, kind, id }) => api(itemPath(kind, id), { host })),
  action: answer(({ host, name, args }) => {
    const { method, path: apiPath, body } = actionRequest(name, args);
    return api(apiPath, { host, method, body });
  }),
  export: answer(exportFile),
  chatAbout: answer(chatAbout),
  markSeen: async ({ host, id }) => {
    if (!host || !Number.isInteger(id)) return false;
    if (id > ((await storage.get(`seen:${host}`)) || 0)) await storage.set(`seen:${host}`, id);
    await activityBar.update({ state: { fresh: 0 } }, { window: 'all' });
    return true;
  },
  openUrl: answer(async ({ url }) => {
    if (!/^https?:\/\//i.test(url || '')) throw new ApiError('failed', 'Geen geldig adres.');
    await browser.navigate(url, { newTab: true });
    return true;
  }),
};

export async function activate(context) {
  const timer = setInterval(() => { checkFresh(); }, CHECK_EVERY);
  context.subscriptions.push(
    commands.register('obelisk.open', () => panels.open(PANEL)),
    panels.handle(PANEL, handlers),
    { dispose: () => clearInterval(timer) },
  );
  checkFresh();
}

export async function deactivate() {}
