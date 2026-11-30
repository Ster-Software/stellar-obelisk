import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newerThan, toNotify } from '../lib/fresh.mjs';

const recent = [{ id: 9 }, { id: 7 }, { id: 4 }];

test('newerThan: the ones above the id', () => {
  assert.deepEqual(newerThan(recent, 6).map((s) => s.id), [9, 7]);
  assert.deepEqual(newerThan(null, 0), []);
});

test('toNotify: nothing the first time, then only what is new', () => {
  assert.deepEqual(toNotify(recent, undefined), { fresh: [], remember: 9 });
  assert.deepEqual(toNotify(recent, 7), { fresh: [{ id: 9 }], remember: 9 });
  assert.deepEqual(toNotify([], 7), { fresh: [], remember: 7 });
});
