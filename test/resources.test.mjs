import { test } from 'node:test';
import assert from 'node:assert/strict';
import { actionRequest, exportRequest, itemPath, listRequest, safeFileName, submissionPrompt } from '../lib/resources.mjs';

test('listRequest: only the filters the list allows, and a sane page', () => {
  assert.deepEqual(listRequest('submissions', { page: '2', q: 'ann', filters: { form: 4, status: 'x' } }),
    { path: '/submissions/', query: { page: 2, q: 'ann', form: '4' } });
  assert.deepEqual(listRequest('emails', { page: -1, filters: { status: 'failed' } }).query, { page: 1, q: '', status: 'failed' });
  assert.equal(listRequest('seo').path, '/website/seo/reports/');
  assert.throws(() => listRequest('users'), /Onbekende lijst/);
});

test('itemPath: known kinds and whole ids only', () => {
  assert.equal(itemPath('pages', 12), '/pages/12/');
  assert.throws(() => itemPath('pages', '12'));
  assert.throws(() => itemPath('tasks', 1));
});

test('actionRequest: each action, and refuses what is not one', () => {
  assert.deepEqual(actionRequest('publishPage', { id: 3 }), { method: 'POST', path: '/pages/3/publish/', body: {} });
  assert.deepEqual(actionRequest('discardDraft', { id: 3 }), { method: 'DELETE', path: '/pages/3/draft/' });
  assert.deepEqual(actionRequest('subscriberStatus', { id: 5, status: 'unsubscribed' }).body, { status: 'unsubscribed' });
  assert.throws(() => actionRequest('subscriberStatus', { id: 5, status: 'banned' }));
  assert.deepEqual(actionRequest('addRedirect', { source: ' /oud ', destination: '/nieuw', permanent: false }).body,
    { source: '/oud', destination: '/nieuw', permanent: false });
  assert.throws(() => actionRequest('addRedirect', { source: '/oud' }), /Vul/);
  assert.deepEqual(actionRequest('startSeo', { level: 'extended' }), { method: 'POST', path: '/website/seo/reports/', body: { level: 'extended' } });
  assert.throws(() => actionRequest('startQuality', { level: 'huge' }));
  assert.throws(() => actionRequest('deleteWebsite', { id: 1 }), /Onbekende actie/);
});

test('exportRequest and safeFileName', () => {
  assert.deepEqual(exportRequest('subscribers', 'xlsx'), { path: '/subscribers/export/', query: { file_format: 'xlsx' } });
  assert.throws(() => exportRequest('pages'));
  assert.throws(() => exportRequest('submissions', 'exe'));
  assert.equal(safeFileName('../../etc/passwd', 'x.csv'), 'passwd');
  assert.equal(safeFileName('submissions-20261130.csv', 'x.csv'), 'submissions-20261130.csv');
  assert.equal(safeFileName('.bashrc', 'x.csv'), 'x.csv');
  assert.equal(safeFileName(null, 'x.csv'), 'x.csv');
});

test('submissionPrompt names the form, the site and the fields', () => {
  const text = submissionPrompt({ host: 'x.nl', submission: { form_name: 'Contact', created_at: '2026-11-30' }, rows: [{ label: 'Naam', value: 'Ann' }] });
  assert.match(text, /"Contact" op x\.nl/);
  assert.match(text, /- Naam: Ann/);
});
