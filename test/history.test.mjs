import { test } from 'node:test';
import assert from 'node:assert/strict';
import { back, current, forward, push, start } from '../shared/history.js';

test('push, back and forward like a browser', () => {
  let h = start({ view: 'dashboard', shown: null });
  h = push(h, { view: 'emails', shown: null });
  h = push(h, { view: 'emails', shown: { kind: 'emails', id: 3 } });
  assert.deepEqual(current(back(h)), { view: 'emails', shown: null });
  assert.deepEqual(current(back(back(h))), { view: 'dashboard', shown: null });
  assert.equal(back(back(back(h))).index, 0);
  assert.deepEqual(current(forward(back(h))), current(h));
  assert.equal(forward(h), h);
});

test('going somewhere new drops what was ahead; the same place twice is one', () => {
  let h = start({ view: 'dashboard', shown: null });
  h = push(h, { view: 'emails', shown: null });
  h = push(back(h), { view: 'pages', shown: null });
  assert.deepEqual(h.places.map((p) => p.view), ['dashboard', 'pages']);
  assert.equal(push(h, { view: 'pages', shown: null }), h);
});

test('the history keeps the last 50 places', () => {
  let h = start({ view: 'dashboard', shown: null });
  for (let i = 0; i < 60; i += 1) h = push(h, { view: 'emails', shown: { kind: 'emails', id: i } });
  assert.equal(h.places.length, 50);
  assert.equal(current(h).shown.id, 59);
});
