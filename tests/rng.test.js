import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../js/rng.js';

test('同じシードなら同じ列', () => {
  const a = createRng(42), b = createRng(42);
  for (let i = 0; i < 100; i++) assert.equal(a.next(), b.next());
});
test('値は0以上1未満', () => {
  const r = createRng(1);
  for (let i = 0; i < 1000; i++) { const v = r.next(); assert.ok(v >= 0 && v < 1); }
});
test('シードが違えば最初の値も違う', () => {
  assert.notEqual(createRng(1).next(), createRng(2).next());
});
test('シード0でも動く', () => {
  assert.ok(Number.isFinite(createRng(0).next()));
});
test('状態を保存して復元すると、続きが同じ', () => {
  const a = createRng(7); a.next(); a.next();
  const s = a.getState();
  const expected = [a.next(), a.next(), a.next()];
  const b = createRng(0); b.setState(s);
  assert.deepEqual([b.next(), b.next(), b.next()], expected);
  assert.ok(Number.isInteger(s) && s >= 0 && s < 2 ** 32);
});
