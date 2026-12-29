import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { eventPage } from '../js/events.js';
import { FIND_SCENES } from '../js/find_scenes.js';
import { FOUND_THINGS, iconIndex } from '../js/item_icon.js';
import { ITEM_DEFS } from '../js/items.js';
import { renderRosterScreen } from '../js/ui.js';
import { BAG_KINDS } from '../js/ui_bag.js';
import { renderResultStage } from '../js/ui_result.js';
import { renderRewardScreen } from '../js/ui_reward.js';

const ICON_SIZE = 32;
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
const ids = Object.keys(ITEM_DEFS);

const all = [...ids, ...FOUND_THINGS];
const iconsIn = (html) => [...html.matchAll(/class="item-icon" style="--item:(\d+)"/g)].map(([, index]) => all[index]);

test('道具の絵は、ITEM_DEFS・FOUND_THINGS と同じ順で、全部の分がある', () => {
  const source = read('tools/art/item_icons.py').toString();
  const drawn = [...source.slice(source.indexOf('ICONS = {')).matchAll(/^ {4}'(\w+)':/gm)].map(([, id]) => id);
  assert.deepEqual(drawn, all);
  const png = read('img/items.png');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [ICON_SIZE * all.length, ICON_SIZE]);
});

test('道具袋では、種類のボタンごとに、持っている道具とその絵が出る。どの道具も、どこかの種類に1回だけ出る', () => {
  const bag = (bagKind) => renderRosterScreen({ week: 5, stamina: 80, luck: 3, morale: 50, team: [], viewTab: 'items', bagKind, items: ids.map((id) => ({ id, qty: 1 })) });
  const shown = Object.keys(BAG_KINDS).flatMap((kind) => iconsIn(bag(kind)));
  assert.deepEqual([...shown].sort(), [...ids].sort());
});

test('ごほうびの道具の行に、その道具の絵が出る', () => {
  const royalMatch = { title: '親善試合', enemyTeam: '第二遊撃隊', score: { team: 3, enemy: 2 } };
  assert.deepEqual(iconsIn(renderRewardScreen({ points: 0, royalMatch })), ['fruit']);
});

test('鬼哭島で見つけた道具の行にだけ、その道具の絵が出る', () => {
  const html = renderResultStage({ logs: ['任務に成功した！', '「陽光の白球」を見つけた！', '前田 が特殊能力「俊足駆け」を取得！'] });
  assert.deepEqual(iconsIn(html), ['kikoku_ball_good']);
});

test('会話では、道具をもらうページに、もらう道具の絵が出る', () => {
  const giftAt = (event) => eventPage({ event }).gift;
  assert.equal(giftAt({ id: 'food', step: 0, page: 0 }), null);
  assert.equal(giftAt({ id: 'food', step: 0, page: 5 }), 'enemy_ration');
});

test('拾い物は、何かわかるまで絵を出さない。描いていない物の名前は書かない', () => {
  FIND_SCENES.forEach(({ pages }, step) => {
    [0, 1].forEach((page) => assert.equal(eventPage({ event: { id: 'find', step, page } }).gift, null));
    const gifts = pages.map(({ gift }) => gift).filter(Boolean);
    assert.ok(gifts.length > 0);
    gifts.forEach((gift) => assert.ok(iconIndex(gift) >= 0, gift));
  });
});
