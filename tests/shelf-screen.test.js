import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { createHeroAndTeam } from '../js/flow.js';
import { createBlankState } from '../js/save_store.js';
import { renderBaseScreen } from '../js/ui.js';
import { renderBag } from '../js/ui_bag.js';
import { createShelfDesk } from '../js/ui_shelf.js';

const tools = (kinds, quality = 'good') => kinds.map((kind) => ({ id: `kikoku_${kind}_${quality}`, qty: 1 }));

function setup(extra = {}) {
  const state = {
    ...createBlankState(), week: 50, screen: 'base', front: 'curse', tourWeeksLeft: 3, team: createHeroAndTeam('前田', '遊'), eventFlags: {}, eventCounts: { island: 1 },
    items: tools(['ball', 'glove', 'bat', 'band', 'boots']), shelf: { out: ['ball', 'glove', 'bat', 'boots'], bag: [] }, ...extra,
  };
  const desk = createShelfDesk({ getState: () => state, commit() {} });
  const press = (action, dataset = {}) => desk.handle(action, { dataset });
  return { state, desk, press, dir: (dir) => press('pad-dir', { dir }), html: () => desk.render(state) };
}

test('「棚」のボタンは、1回目の話を見たあと、鬼哭島にいる間だけ出る。下の字は、空き・入替・厄', () => {
  const tileOf = (extra) => renderBaseScreen(setup(extra).state).match(/tile-shelf[\s\S]*?tile-sub">([^<]+)/)?.[1];
  assert.equal(tileOf(), '空き1');
  assert.equal(tileOf({ items: tools(['ball', 'glove', 'bat', 'boots', 'cap']), shelf: { out: ['ball', 'glove', 'bat', 'boots', 'cap'], bag: [] } }), '入替');
  assert.equal(tileOf({ items: tools(['mask'], 'bad'), shelf: { out: ['mask'], bag: [] } }), '厄あり');
  assert.deepEqual([tileOf({ eventCounts: {} }), tileOf({ front: 'north' })], [undefined, undefined]);
});

test('道具を選び、相手を選んで入れ替える。種類のちがう枠は断る', () => {
  const { state, press, html } = setup();
  press('shelf-enter');
  press('shelf-pick', { kind: 'band' });
  assert.match(html(), /入れ替える/);
  press('shelf-swap');
  press('shelf-slot', { group: 'war', index: '0' });
  assert.match(html(), /光っている枠から選べ/);
  press('shelf-slot', { group: 'match', index: '1' });
  assert.deepEqual(state.shelf.out, ['ball', 'band', 'bat', 'boots']);
  assert.match(html(), /持ち出した。馴染みの革手袋は、棚へ戻した/);
});

test('厄は手放せない。戦線では見るだけで、入れ替えられない', () => {
  const cursed = setup({ items: tools(['mask'], 'bad'), shelf: { out: ['mask'], bag: [] } });
  cursed.press('shelf-enter');
  cursed.press('shelf-pick', { kind: 'mask' });
  assert.match(cursed.html(), /厄がついて、手放せない。/);
  assert.doesNotMatch(cursed.html(), /賭場/); // 賭場を見つけるまでは、直し方を言わない
  cursed.state.eventCounts = { island: 1, well: 1 };
  assert.match(cursed.html(), /手放せない。賭場で直せる。/);
  assert.doesNotMatch(cursed.html(), /shelf-store/);
  const north = setup({ front: 'north', screen: 'roster' });
  north.press('shelf-enter');
  north.press('shelf-pick', { kind: 'band' });
  north.press('shelf-take');
  assert.doesNotMatch(north.html(), /data-action="shelf-(take|swap|store)"/);
  assert.deepEqual(north.state.shelf.out, ['ball', 'glove', 'bat', 'boots']);
});

test('「戻る」で、入った所へ戻る。画面を開き直しても、行き止まりにならない', () => {
  const back = (extra, isReopened) => {
    const { state, press } = setup(extra);
    if (!isReopened) press('shelf-enter');
    press('shelf-leave');
    return state.screen;
  };
  assert.deepEqual([back(), back({ screen: 'roster' }), back({ screen: 'shelf' }, true), back({ screen: 'shelf', front: 'north' }, true)], ['base', 'roster', 'base', 'roster']);
});

test('十字キーとA・Bだけで、入れ替えて、拠点へ戻れる', () => {
  const { state, press, dir } = setup();
  press('shelf-enter');
  dir('up');
  dir('right');
  dir('right'); // 右の棚（布巻き）
  press('pad-a'); // 下のボタンへ
  press('pad-a'); // 入れ替える
  dir('right');
  press('pad-a'); // 2つ目の枠
  assert.deepEqual(state.shelf.out, ['ball', 'band', 'bat', 'boots']);
  press('pad-b');
  press('pad-b');
  assert.equal(state.screen, 'base');
});

test('道具袋の「持ち物」に、棚への帯と、道具の置き場所が出る', () => {
  const { state } = setup({ bagKind: 'keep' });
  assert.match(renderBag(state), /九つの棚<small>試合用 3\/3　任務用 1\/2[\s\S]*入れ替える[\s\S]*陽光の白球<span class="item-qty">\[持ち出し中\][\s\S]*紅の布巻き<span class="item-qty">\[島の棚\]/);
  assert.doesNotMatch(renderBag({ ...state, eventCounts: {} }), /shelf-band/);
  assert.ok(existsSync(new URL('../img/shelf.png', import.meta.url)));
});
