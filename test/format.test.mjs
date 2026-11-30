import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isHtml, pageUrl, submissionRows, submissionWho, valueText } from '../shared/format.js';

test('submissionRows: the order of the fields, labels, then the rest; empty values left out', () => {
  const rows = submissionRows({
    fields: [{ name: 'naam', label: 'Naam' }, { name: 'email', label: 'E-mail' }, { name: 'leeg', label: 'Leeg' }],
    data: { email: 'a@x.nl', naam: 'Ann', leeg: '', extra: ['a', 'b'] },
  });
  assert.deepEqual(rows.map((r) => [r.label, r.value]), [['Naam', 'Ann'], ['E-mail', 'a@x.nl'], ['extra', 'a, b']]);
});

test('submissionWho: subscriber, else a name field, else an e-mail field', () => {
  assert.equal(submissionWho({ subscriber_email: 's@x.nl', data: { naam: 'Ann' } }), 's@x.nl');
  assert.equal(submissionWho({ data: { email: 'a@x.nl', Naam: 'Ann' } }), 'Ann');
  assert.equal(submissionWho({ data: { 'e-mail': 'a@x.nl' } }), 'a@x.nl');
  assert.equal(submissionWho({ data: {} }), '');
});

test('valueText, isHtml and pageUrl', () => {
  assert.equal(valueText(true), '✓');
  assert.equal(valueText({ a: 1 }), '{"a":1}');
  assert.ok(isHtml('<p>Hoi</p>'));
  assert.ok(!isHtml('Hoi <3'));
  assert.equal(pageUrl('x.nl', '/contact/'), 'https://x.nl/contact/');
  assert.equal(pageUrl('x.nl', 'contact'), 'https://x.nl/contact');
});

test('deltaText, total and barHeights', async () => {
  const { barHeights, deltaText, total } = await import('../shared/format.js');
  assert.equal(deltaText({ current: 5, previous: 2 }), '+3');
  assert.equal(deltaText({ current: 1, previous: 3 }), '−2');
  assert.equal(deltaText({}), '0');
  const series = [{ views: 10, visitors: 4 }, { views: 0, visitors: 0 }, { views: 1000, visitors: 1 }];
  assert.equal(total(series, 'views'), 1010);
  assert.deepEqual(barHeights(series, 'visitors'), [100, 0, 25]);
  assert.deepEqual(barHeights([{ views: 1 }, { views: 1000 }], 'views'), [2, 100]);
  assert.deepEqual(barHeights([], 'views'), []);
});

test('siteMatches: name or domain, any case', async () => {
  const { siteMatches } = await import('../shared/format.js');
  const site = { title: 'Puzzle Varia', domain: 'puzzlevaria.com' };
  assert.ok(siteMatches(site, 'varia'));
  assert.ok(siteMatches(site, 'PUZZLEV'));
  assert.ok(siteMatches(site, ' '));
  assert.ok(!siteMatches(site, '112'));
});

test('suggestSites: starts-with first, then contains, at most the limit', async () => {
  const { suggestSites } = await import('../shared/format.js');
  const sites = [{ title: 'De Puzzelaar', domain: 'puzzelaar.nl' }, { title: 'Puzzle Varia', domain: 'puzzlevaria.com' }, { title: 'Honden', domain: 'honden.nl' }];
  assert.deepEqual(suggestSites(sites, 'puzz').map((s) => s.domain), ['puzzelaar.nl', 'puzzlevaria.com']);
  assert.deepEqual(suggestSites(sites, 'puzzle').map((s) => s.domain), ['puzzlevaria.com']);
  assert.equal(suggestSites(sites, '', 2).length, 2);
  assert.deepEqual(suggestSites(sites, 'xyz'), []);
});

test('mediaUrl: the path behind the website, a full address as it is', async () => {
  const { mediaUrl } = await import('../shared/format.js');
  assert.equal(mediaUrl('x.nl', '/media/foto.jpg'), 'https://x.nl/media/foto.jpg');
  assert.equal(mediaUrl('x.nl', 'https://cdn.nl/a.jpg'), 'https://cdn.nl/a.jpg');
  assert.equal(mediaUrl('x.nl', ''), '');
});
