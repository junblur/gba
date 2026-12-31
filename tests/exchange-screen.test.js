import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { createCommandDesk, renderCommandDock } from '../js/command_dock.js';
import { createHeroAndTeam } from '../js/flow.js';
import { createPyoShow } from '../js/pyo_show.js';
import { createBlankState } from '../js/save_store.js';
import { STORE_SOUNDS } from '../js/store_data.js';
import { createExchangeDesk, moveOf, REST_MS } from '../js/ui_exchange.js';

const STOCK = { goods: ['brown_sugar', 'old_map', 'headband', 'oil_coat'], books: ['cook_duty', 'jinx', 'kouki_up'], bought: [], isVisited: true };

function setup(extra = {}) {
  const state = { ...createBlankState(), week: 50, screen: 'command', pyo: 100, team: createHeroAndTeam('<b>前田', '遊'), exchange: STOCK, eventFlags: {}, eventCounts: {}, ...extra };
  const log = [];
  let time = 0;
  const desk = createExchangeDesk({
    getState: () => state, commit() {}, leave(current) { current.screen = 'command'; },
    sound: { prepareStore() {}, playStore: (name) => log.push(name) }, now: () => time,
  });
  const press = (action, dataset = {}) => desk.handle(action, { dataset });
  return { state, log, desk, press, wait: (ms) => { time += ms; } };
}

test('はじめて入ると戸が開く。押すと飛ばせて、2回目からは戸は出ない', () => {
  const { state, log, desk, press } = setup({ exchange: null });
  press('exchange-enter');
  assert.equal(state.screen, 'exchange');
  assert.match(desk.render(state), /ex-doors/);
  press('exchange-skip');
  assert.doesNotMatch(desk.render(state), /ex-doors/);
  press('exchange-leave');
  press('exchange-enter');
  assert.doesNotMatch(desk.render(state), /ex-doors/);
  assert.deepEqual(log, ['door']);
});

test('同じ品を2回押しても交換しない。「交換する」で決まり、直後の連打では店を出ない', () => {
  const { state, log, press, wait } = setup();
  press('exchange-enter');
  press('exchange-pick', { id: 'old_map' });
  press('exchange-pick', { id: 'old_map' });
  assert.equal(state.pyo, 100);
  press('exchange-buy');
  press('pad-a');
  assert.deepEqual([state.pyo, state.screen, log], [90, 'exchange', ['buy']]);
  wait(REST_MS);
  press('pad-a');
  assert.equal(state.screen, 'command');
});

test('十字キーとAで選ぶとき、秘伝書は「やめる」から始まる', () => {
  const { state, press } = setup();
  press('exchange-enter');
  press('pad-dir', { dir: 'up' });
  press('pad-dir', { dir: 'up' }); // 台から棚へ
  press('pad-a');
  press('pad-a'); // やめる
  assert.equal(state.pyo, 100);
  press('exchange-pick', { id: 'cook_duty' });
  press('pad-a');
  press('pad-dir', { dir: 'left' }); // 「やめる」から「交換する」へ
  press('pad-a');
  assert.equal(state.pyo, 20);
});

test('十字キーは、端で止まる', () => {
  const state = { exchange: STOCK };
  assert.deepEqual(moveOf(state, { picked: 'oil_coat', dockAt: null }, 'right'), { picked: 'oil_coat', dockAt: null });
  assert.deepEqual(moveOf(state, { picked: 'oil_coat', dockAt: null }, 'up'), { picked: 'kouki_up', dockAt: null });
  assert.deepEqual(moveOf({ exchange: { ...STOCK, books: [] } }, { picked: 'old_map', dockAt: null }, 'up'), { picked: 'old_map', dockAt: null });
});

test('名前に記号が入っていても、画面を壊さない', () => {
  const { state, desk, press } = setup();
  press('exchange-enter');
  press('exchange-pick', { id: 'jinx' });
  press('exchange-buy');
  assert.match(desk.render(state), /&lt;b&gt;前田が「/);
});

test('交換所の音のファイルがそろっている', () => {
  for (const { src } of Object.values(STORE_SOUNDS)) assert.ok(existsSync(new URL(`../${src.split('?')[0]}`, import.meta.url)), src);
});

test('「保」の選択に、帰還できる週だけ帰還が出て、もう一度確かめる', () => {
  const dock = (extra) => renderCommandDock({ cursorIndex: 0, hasCurse: true, hasClinic: true, canReturn: true, ...extra });
  assert.match(dock({ canReturn: false }), /data-action="save-base"/);
  assert.doesNotMatch(dock({ canReturn: false, saveAsk: 'base' }), /save-end/);
  assert.match(dock(), /data-action="save-menu"/);
  assert.equal(dock().split('<button').length - 1, 9);
  assert.match(dock({ saveAsk: 'menu' }), /data-action="save-end"/);
  assert.doesNotMatch(dock({ saveAsk: 'menu' }), /do-early-return/);
  assert.match(dock({ saveAsk: 'end', cursorIndex: 1 }), /do-early-return[\s\S]*is-cursor" data-action="save-close"/);
});

test('「保」の選択は、やめる・B・地図を押すと閉じる', () => {
  const { state } = setup();
  let cursor = 0;
  const desk = createCommandDesk({ getState: () => state, setCursor(index) { cursor = index; }, save: () => true, render() {} });
  for (const [action, isDone] of [['save-close', true], ['pad-b', true], ['select-front', false]]) {
    desk.handle('save-menu');
    assert.equal(state.saveAsk, 'menu');
    assert.equal(desk.handle(action), isDone);
    assert.equal(state.saveAsk, null);
  }
  desk.handle('save-end');
  assert.equal(cursor, 1); // 「やめる」から始める
  assert.equal(desk.handle('open-missions'), false);
});

test('ピョーの数は、開いたときは動かさず、変わったときに1つずつ動かす', () => {
  const label = { textContent: '' };
  const looks = new Set();
  const box = { querySelector: () => label, classList: { toggle: (name, isOn) => (isOn ? looks.add(name) : looks.delete(name)) } };
  const root = { querySelector: () => box };
  let time = 0;
  let next = null;
  const show = createPyoShow({ raf(run) { next = run; }, now: () => time });
  show.sync(root, { pyo: 20 });
  assert.deepEqual([label.textContent, looks.size], [20, 0]);
  show.sync(root, { pyo: 10 });
  time = 350;
  next();
  assert.deepEqual([label.textContent, looks.size], [15, 1]);
  time = 700;
  next();
  assert.deepEqual([label.textContent, looks.size], [10, 0]);
});
