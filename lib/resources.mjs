// What the Obelisk panel may ask of the admin API: the lists (with the filters each allows), the single items, the
// actions that change something, and the exports. Only what is listed here gets through main.mjs. Pure, tested in
// test/resources.test.mjs.
import { ApiError } from './api.mjs';

export const LISTS = {
  submissions: { path: '/submissions/', filters: ['form'] },
  emails: { path: '/emails/', filters: ['status'] },
  pages: { path: '/pages/' },
  subscribers: { path: '/subscribers/' },
  redirects: { path: '/redirects/' },
  tasks: { path: '/tasks/' },
  media: { path: '/media/', filters: ['kind'] },
  forms: { path: '/forms/' },
  seo: { path: '/website/seo/reports/' },
  quality: { path: '/website/quality/reports/' },
};

const ITEMS = { submissions: '/submissions/', emails: '/emails/', pages: '/pages/' };
const EXPORTS = { submissions: '/submissions/export/', subscribers: '/subscribers/export/' };
const FORMATS = ['csv', 'xlsx'];
const SUBSCRIBER_STATUS = ['pending', 'subscribed', 'unsubscribed'];
const REPORT_LEVELS = ['short', 'extended'];

const fail = (message) => { throw new ApiError('failed', message); };
const id = (value) => (Number.isInteger(value) && value > 0 ? value : fail('Onbekend item.'));
const text = (value, max = 200) => (typeof value === 'string' && value.length <= max ? value : '');

/** The path and query of a list: page, search and only the filters that list allows. */
export function listRequest(kind, { page = 1, q, filters = {} } = {}) {
  const list = LISTS[kind] || fail(`Onbekende lijst: ${kind}`);
  const query = { page: Math.max(1, Number(page) || 1), q: text(q) };
  for (const key of list.filters || []) {
    const value = text(String(filters[key] ?? ''), 50);
    if (value) query[key] = value;
  }
  return { path: list.path, query };
}

export function itemPath(kind, value) {
  const path = ITEMS[kind] || fail(`Onbekend soort item: ${kind}`);
  return `${path}${id(value)}/`;
}

/** The request of an action ({ method, path, body }); anything else is refused. */
export function actionRequest(name, args = {}) {
  switch (name) {
    case 'publishPage': return { method: 'POST', path: `/pages/${id(args.id)}/publish/`, body: {} };
    case 'discardDraft': return { method: 'DELETE', path: `/pages/${id(args.id)}/draft/` };
    case 'runTask': return { method: 'POST', path: `/tasks/${id(args.id)}/run/`, body: {} };
    case 'subscriberStatus':
      if (!SUBSCRIBER_STATUS.includes(args.status)) fail('Onbekende status.');
      return { method: 'PATCH', path: `/subscribers/${id(args.id)}/`, body: { status: args.status } };
    case 'addRedirect': {
      const source = text(args.source, 500).trim();
      const destination = text(args.destination, 1000).trim();
      if (!source || !destination) fail('Vul het oude en het nieuwe adres in.');
      return { method: 'POST', path: '/redirects/', body: { source, destination, permanent: args.permanent !== false } };
    }
    case 'deleteRedirect': return { method: 'DELETE', path: `/redirects/${id(args.id)}/` };
    case 'startSeo':
    case 'startQuality': {
      if (!REPORT_LEVELS.includes(args.level)) fail('Onbekend rapportniveau.');
      const path = name === 'startSeo' ? LISTS.seo.path : LISTS.quality.path;
      return { method: 'POST', path, body: { level: args.level } };
    }
    default: return fail(`Onbekende actie: ${name}`);
  }
}

export function exportRequest(kind, format = 'csv') {
  const path = EXPORTS[kind] || fail(`Dit is niet te exporteren: ${kind}`);
  if (!FORMATS.includes(format)) fail('Onbekend bestandstype.');
  return { path, query: { file_format: format } };
}

/** A file name that is safe to write in a folder: no paths, no odd characters. */
export function safeFileName(name, fallback) {
  const clean = String(name || '').split(/[\\/]/).pop().replace(/[^\w.\- ]+/g, '').trim();
  return clean && !clean.startsWith('.') ? clean : fallback;
}

/** The text a chat gets about a submission: the form, the website and its fields. */
export function submissionPrompt({ host, submission, rows }) {
  const lines = rows.map((r) => `- ${r.label}: ${r.value}`).join('\n');
  return `Hieronder staat een inzending van het formulier "${submission.form_name}" op ${host} `
    + `(${submission.created_at}).\n\n${lines}\n\nVat samen wat deze persoon wil en stel een antwoord voor dat ik kan sturen.`;
}
