import test from 'node:test';
import assert from 'node:assert/strict';
import { drawDuelFires, lightNight } from '../js/night_light.js';

const plain = () => ({ w: 290, h: 200, data: new Uint8ClampedArray(290 * 200 * 4).fill(160) });
const at = (img, x, y) => [...img.data.slice((y * img.w + x) * 4, (y * img.w + x) * 4 + 4)];

for (const scene of ['duel', 'field']) {
  test(`延長の明かり（${scene}）: 照らされた所は空より明るく、透け具合は変えない`, () => {
    const img = lightNight(plain(), scene, 0);
    const [ground, sky] = [at(img, 160, 140), at(img, 145, 2)];
    assert.ok(ground[0] > sky[0] * 1.8, `${ground} / ${sky}`);
    assert.equal(ground[3], 160);
  });

  test(`延長の明かり（${scene}）: 炎はゆれて、時刻で絵が変わる`, () => {
    const shot = (ms) => { const img = plain(); if (scene === 'duel') drawDuelFires(img, img.w, ms); return lightNight(img, scene, ms).data; };
    assert.notDeepEqual(shot(0), shot(400));
  });
}

test('延長の明かり: 画面の大きさが変わっても、その大きさで照らす', () => {
  const small = { w: 200, h: 200, data: new Uint8ClampedArray(200 * 200 * 4).fill(160) };
  assert.ok(at(lightNight(small, 'duel', 0), 110, 140)[0] > 120);
});
