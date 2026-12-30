import assert from 'node:assert/strict';
import test from 'node:test';
import { renderStatusHeader } from '../js/ui_hud.js';

const hud = (scene = {}) => renderStatusHeader({ week: 8, stamina: 100, luck: 5, food: 60, morale: 50, ...scene });
const count = (html, name, look) => html.split(`is-${name} is-${look}"`).length - 1;
const hearts = (stamina) => ['full', 'half', 'empty'].map((look) => count(hud({ stamina }), 'heart', look));
const stars = (luck) => ['full', 'empty'].map((look) => count(hud({ luck }), 'star', look));

test('体力は、ハート10個を半分ずつ使って見せる', () => {
  assert.deepEqual([100, 65, 60, 0].map(hearts), [[10, 0, 0], [6, 1, 3], [6, 0, 4], [0, 0, 10]]);
  assert.deepEqual(hearts(1), [0, 1, 9]); // 少しでも残っていれば、空には見せない
});

test('ツキは星10個で見せ、範囲の外の数でも10個のまま', () => {
  assert.deepEqual([0, 7, 10, 12, -1].map(stars), [[0, 10], [7, 3], [10, 0], [10, 0], [0, 10]]);
});

test('食糧と士気は、数に合わせた長さのゲージになり、25以下で赤くなる', () => {
  const html = hud({ food: 26, morale: 25 });
  assert.match(html, /is-food" role="img" aria-label="食糧 26／100"/);
  assert.match(html, /is-morale is-low" role="img" aria-label="士気 25／100"/);
  assert.deepEqual([...html.matchAll(/style="width:(\d+)%"/g)].map(([, width]) => width), ['26', '25']);
});

test('途中のセーブに数がなくても、崩れない', () => {
  assert.doesNotMatch(renderStatusHeader({ week: 1 }), /NaN|undefined/);
});

test('ピョーは、週の下に数で見せる。まだ持っていなければ0', () => {
  assert.match(hud({ pyo: 26 }), /aria-label="ピョー 26"/);
  assert.match(hud({ pyo: 26 }), /class="hud-pyo"[^>]*>.*<b>26<\/b>/);
  assert.match(hud(), /aria-label="ピョー 0"/);
});
