// Small pure helpers for the Obelisk views: dates, what a submission is about, its fields, and a page's address.

const sameDay = (a, b) => a.toDateString() === b.toDateString();

/** Today: the time; this year: day and month; before: the date. */
export function shortDate(iso, now = new Date()) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  if (sameDay(date, now)) return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  if (date.getFullYear() === now.getFullYear()) return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export const longDate = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' }) : '');

/** A field's value as text: lists joined, booleans as ja/nee, objects as JSON. */
export function valueText(value) {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.map(valueText).filter(Boolean).join(', ');
  if (typeof value === 'boolean') return value ? '✓' : '✗';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

/** A submission's fields as [{ name, label, value }]: in the order of its field definitions, then the rest of its data. */
export function submissionRows(submission) {
  const data = submission?.data && typeof submission.data === 'object' ? submission.data : {};
  const fields = Array.isArray(submission?.fields) ? submission.fields : [];
  const named = fields.filter((f) => f?.name && f.name in data);
  const known = new Set(named.map((f) => f.name));
  return [
    ...named.map((f) => ({ name: f.name, label: f.label || f.name, value: valueText(data[f.name]) })),
    ...Object.keys(data).filter((k) => !known.has(k)).map((k) => ({ name: k, label: k, value: valueText(data[k]) })),
  ].filter((row) => row.value !== '');
}

const NAME_KEYS = /^(naam|name|voornaam|first_?name|full_?name|bedrijf|company)$/i;
const EMAIL_KEYS = /e-?mail/i;

/** Who sent a submission, for its row: the subscriber's address, else a name or e-mail field, else ''. */
export function submissionWho(submission) {
  if (submission?.subscriber_email) return submission.subscriber_email;
  const data = submission?.data && typeof submission.data === 'object' ? submission.data : {};
  const keys = Object.keys(data);
  const key = keys.find((k) => NAME_KEYS.test(k) && valueText(data[k])) || keys.find((k) => EMAIL_KEYS.test(k) && valueText(data[k]));
  return key ? valueText(data[key]) : '';
}

/** Whether a mail body is HTML (else it is shown as plain text). */
export const isHtml = (body) => /<\/?(html|body|div|p|table|br|a|span|h[1-6])\b/i.test(body || '');

/** A media file's address: Obelisk gives a path (/media/…) that only works on the website's own domain. */
export const mediaUrl = (domain, publicUrl) => (/^https?:\/\//i.test(publicUrl || '') ? publicUrl : publicUrl ? pageUrl(domain, publicUrl) : '');

/** The public address of a page on a website. */
export function pageUrl(domain, url) {
  const path = String(url || '/').startsWith('/') ? url || '/' : `/${url}`;
  return `https://${domain}${path}`;
}

/** This week against the week before, as "+3", "−2" or "0". */
export function deltaText({ current = 0, previous = 0 } = {}) {
  const delta = current - previous;
  if (delta > 0) return `+${delta}`;
  if (delta < 0) return `−${Math.abs(delta)}`;
  return '0';
}

/** The total of one field over a series of days. */
export const total = (series, key) => (series || []).reduce((sum, day) => sum + (Number(day?.[key]) || 0), 0);

/** A day of the series ("2026-11-30") as "30 nov". */
export const dayLabel = (date) => (date ? new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '');

/** Each bar's height in percent of the highest day (at least a sliver when there was anything). */
export function barHeights(series, key) {
  const values = (series || []).map((day) => Number(day?.[key]) || 0);
  const max = Math.max(0, ...values);
  return values.map((v) => (max ? Math.max((v / max) * 100, v ? 2 : 0) : 0));
}

/** Whether a website matches what is typed (its name or domain). */
export const siteMatches = (site, query) => {
  const q = String(query || '').trim().toLowerCase();
  return !q || [site?.title, site?.domain].some((v) => v?.toLowerCase().includes(q));
};

/** The websites to suggest for what is typed: those whose name or domain starts with it first, then the rest that
    contain it; at most `limit`. */
export function suggestSites(sites, query, limit = 8) {
  const q = String(query || '').trim().toLowerCase();
  const list = Array.isArray(sites) ? sites : [];
  if (!q) return list.slice(0, limit);
  const starts = (s) => [s.title, s.domain].some((v) => v?.toLowerCase().startsWith(q));
  const matching = list.filter((s) => siteMatches(s, q));
  return [...matching.filter(starts), ...matching.filter((s) => !starts(s))].slice(0, limit);
}
