import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { renderRosterTabs, TAB_ICONS } from '../js/ui_roster_tabs.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
const tabsOf = (...args) => [...renderRosterTabs(...args).matchAll(/class="roster-tab-btn( is-active)?" data-action="([\w-]+)"[^>]*><i class="rt-pic" style="--tab:(-?\d+)"><\/i>([^<]+)</g)]
  .map(([, active, action, icon, label]) => [label, action, Number(icon), Boolean(active)]);

test('切り替えボタンに絵を付け、開いているほうを目立たせる', () => {
  assert.deepEqual(tabsOf('team', false), [['隊員', 'switch-view-tab', 0, true], ['道具袋', 'switch-view-tab', 1, false]]);
  assert.deepEqual(tabsOf('items', false).map(([, , , isActive]) => isActive), [false, true]);
});

test('対戦のボタンは、残した部隊があるときだけ出す', () => {
  assert.deepEqual(tabsOf('team', true)[2], ['対戦', 'versus-open', 2, false]);
});

test('絵の並びは、描く道具と同じ', () => {
  const source = read('tools/art/tab_icons.py').toString();
  assert.deepEqual([...source.matchAll(/^    '(\w+)': \[$/gm)].map(([, name]) => name), TAB_ICONS);
  const png = read('img/hud/tabs.png');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [16 * TAB_ICONS.length, 14]);
});
