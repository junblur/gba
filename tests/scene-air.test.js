import test from 'node:test';
import assert from 'node:assert/strict';
import { idlePose } from '../js/duel_motion.js';
import { composeDuel } from '../js/duel_view.js';
import { hazeColor, swayTrees, windAt } from '../js/scene_air.js';

const WIDTH = 262;
const FENCE_TOP = 63;
const rows = (image, from, to) => Buffer.from(image.data.slice(from * image.w * 4, to * image.w * 4));

test('風は一定の間は同じ値を保ち、時間がたつと変わる', () => {
  assert.equal(windAt(40, 1000), windAt(40, 1124));
  assert.notEqual(windAt(40, 1000), windAt(40, 1125));
});

test('となりの列との差は小さく、絵が裂けない', () => {
  for (let ms = 0; ms < 12000; ms += 125) {
    for (let x = 1; x < 480; x++) assert.ok(Math.abs(windAt(x, ms) - windAt(x - 1, ms)) * 3 < 1);
  }
});

test('風で動くのは柵より上の森だけ', () => {
  const calm = composeDuel(idlePose(true), WIDTH, undefined, 0);
  const windy = composeDuel(idlePose(true), WIDTH, undefined, 1250);
  assert.ok(!rows(calm, 0, FENCE_TOP).equals(rows(windy, 0, FENCE_TOP)));
  assert.ok(rows(calm, FENCE_TOP, 200).equals(rows(windy, FENCE_TOP, 200)));
});

test('揺らしても元の絵は変えず、新しい色も作らない', () => {
  const base = { w: 40, h: 4, data: new Uint8ClampedArray(640).map((_, i) => i % 251) };
  const before = base.data.slice();
  const img = { ...base, data: base.data.slice() };
  swayTrees(img, base, 4, 700);
  assert.deepEqual(base.data, before);
  const reds = new Set(base.data.filter((_, i) => i % 4 === 0));
  assert.ok(img.data.filter((_, i) => i % 4 === 0).every((red) => reds.has(red)));
});

test('かすみは暗い色を空の色に近づける', () => {
  assert.deepEqual(hazeColor([0, 0, 0]), [37, 46, 50]);
  assert.deepEqual(hazeColor([184, 232, 250]), [184, 232, 250]);
});
