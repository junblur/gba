import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ITEM_DEFS } from '../js/items.js';
import { renderRosterScreen } from '../js/ui.js';

const ICON_SIZE = 32;
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
const ids = Object.keys(ITEM_DEFS);

test('道具の絵は、ITEM_DEFS と同じ順で、全部の道具の分がある', () => {
  const source = read('tools/art/item_icons.py').toString();
  const drawn = [...source.slice(source.indexOf('ICONS = {')).matchAll(/^ {4}'(\w+)':/gm)].map(([, id]) => id);
  assert.deepEqual(drawn, ids);
  const png = read('img/items.png');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [ICON_SIZE * ids.length, ICON_SIZE]);
});

test('道具袋の一覧には、持っている道具ごとに、その道具の絵が出る', () => {
  const html = renderRosterScreen({ week: 5, stamina: 80, luck: 3, morale: 50, team: [], viewTab: 'items', items: ids.map((id) => ({ id, qty: 1 })) });
  const shown = [...html.matchAll(/class="item-icon" style="--item:(\d+)"/g)].map(([, index]) => Number(index));
  assert.deepEqual(shown, ids.map((_, index) => index));
});
