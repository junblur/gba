import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ORDER_ICONS, renderOrderTags } from '../js/ui_orders.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
const tagsOf = (scene) => [...renderOrderTags({ week: 33, front: 'north', tourWeeksLeft: 1, points: 18, team: [], ...scene })
  .matchAll(/class="ot-tag is-(\w+)( is-near)?" role="img" aria-label="([^"]+)">\s*<i class="([\w-]+)" style="--\w+:(-?\d+)"/g)]
  .map(([, kind, near, label, , icon]) => [kind, label, Number(icon), Boolean(near)]);

test('戦線・試合・経験の3枚を、絵と短い字で見せる', () => {
  assert.deepEqual(tagsOf(), [['front', '北方 残1週', 0, false], ['match', '試合 7週後', 4, false], ['exp', '経験 18', 5, false]]);
  assert.deepEqual(['west', 'south', 'curse'].map((front) => tagsOf({ front })[0].slice(1, 3)), [['西方 残1週', 1], ['南方 残1週', 2], ['鬼哭島 残1週', 3]]);
});

test('試合の1週前だけ、試合の札を目立たせる', () => {
  assert.deepEqual([38, 39].map((week) => tagsOf({ week })[1].slice(1)), [['試合 2週後', 4, false], ['試合 1週後', 4, true]]);
});

test('病気のときだけ、4枚目に病名と体力の害を出す', () => {
  const ill = (status) => tagsOf({ team: [{ id: 'hero', status, abilities: [] }] })[3]?.slice(0, 3);
  assert.deepEqual(ill('マラリア'), ['ill', 'マラリア 体力-5', 2]);
  assert.deepEqual(ill('戦病'), ['ill', '戦病 要休養', 6]); // 前のセーブの病名
  assert.equal(ill('負傷'), undefined);
});

test('途中のセーブに数がなくても、崩れない', () => {
  assert.doesNotMatch(renderOrderTags({ week: 1 }), /NaN|undefined|null/);
});

test('絵の並びは、描く道具と同じ', () => {
  const source = read('tools/art/order_icons.py').toString();
  assert.deepEqual([...source.matchAll(/^    '(\w+)': \[$/gm)].map(([, name]) => name), ORDER_ICONS);
  const png = read('img/hud/orders.png');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [16 * ORDER_ICONS.length, 14]);
});
