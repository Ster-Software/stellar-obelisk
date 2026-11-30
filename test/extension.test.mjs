import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import i18n from '../i18n.js';

const DIR = path.resolve(import.meta.dirname, '..');
const views = (dir) => fs.readdirSync(path.join(DIR, dir), { recursive: true }).filter((f) => /\.jsx?$/.test(f)).map((f) => path.join(dir, f));

test('every text the views and manifest use is in i18n.js, in both languages', () => {
  const used = new Set();
  for (const file of [...views('panels'), ...views('shared')]) {
    const source = fs.readFileSync(path.join(DIR, file), 'utf8');
    for (const m of source.matchAll(/\bt\('([\w.]+)'/g)) used.add(m[1]);
    // The navigation's labels, passed to t() by name.
    if (file.endsWith(path.join('obelisk', 'index.jsx'))) for (const m of source.matchAll(/\blabel: '([\w.]+)'/g)) used.add(m[1]);
  }
  for (const status of ['subscribed', 'pending', 'unsubscribed']) used.add(`subscriber.${status}`);
  for (const status of ['running', 'done', 'failed', 'stopped', 'interrupted']) used.add(`report.${status}`);
  for (const status of ['running', 'success', 'error', 'timeout']) used.add(`run.${status}`);
  for (const m of fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8').matchAll(/%([\w.]+)%/g)) used.add(m[1]);
  const has = (lang, key) => key.split('.').reduce((node, part) => node?.[part], i18n[lang]) !== undefined;
  for (const key of used) for (const lang of ['nl', 'en']) assert.ok(has(lang, key), `${lang}.${key}`);
  const keys = (node, at = '') => Object.entries(node).flatMap(([k, v]) => (typeof v === 'object' ? keys(v, `${at}${k}.`) : [`${at}${k}`])).sort();
  assert.deepEqual(keys(i18n.en), keys(i18n.nl));
});
