import test from 'node:test';
import assert from 'node:assert/strict';
import { migrate } from '../js/migrate.js';
import { deepFreeze } from './helpers.js';

test('同じ版なら何もしない', () => {
  const d = { x: 1 };
  assert.deepEqual(migrate(d, 3, 3, {}), { ok: true, data: d });
});
test('古い版から現在の版まで、順に移す', () => {
  const table = { 1: d => ({ ...d, a: 1 }), 2: d => ({ ...d, b: 2 }) };
  assert.deepEqual(migrate({ x: 0 }, 1, 3, table), { ok: true, data: { x: 0, a: 1, b: 2 } });
  assert.deepEqual(migrate({ x: 0 }, 2, 3, table), { ok: true, data: { x: 0, b: 2 } });   // 版2からは、1→2の手順を飛ばす
});
test('入力を書き換えない', () => {
  const d = deepFreeze({ x: { y: 1 } });
  const r = migrate(d, 1, 2, { 1: v => ({ ...v, z: 1 }) });
  assert.equal(r.ok, true);
  assert.deepEqual(d, { x: { y: 1 } });
});
test('新しい版（from > to）は newer', () => {
  const r = migrate({}, 4, 3, {});
  assert.equal(r.ok, false);
  assert.equal(r.code, 'newer');
  assert.match(r.message, /新しい版/);
});
test('版が不正（0、小数、文字列、未定義）、または表に手順がない場合は unknown', () => {
  for (const from of [0, 1.5, '1', undefined, null, NaN, -1]) {
    assert.equal(migrate({}, from, 2, { 1: d => d }).code, 'unknown', String(from));
  }
  assert.equal(migrate({}, 1, 3, { 1: d => d }).code, 'unknown');   // 2→3 の手順がない
  assert.equal(migrate({}, 1, 2, {}).code, 'unknown');
  assert.equal(migrate({}, 1, 2, { 1: 'x' }).code, 'unknown');
});
