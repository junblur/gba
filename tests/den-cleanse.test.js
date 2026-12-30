import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { bagOf, foldBet, leaveDen, nextGame, openBowl, openDen, placeBet, stayBet, stopFirst, yieldTool, finishShow } from '../js/den.js';
import { badTools, canCleanse, closeTray, missesOf, openTray, pickTool, setTool, triesLeft, turnTool } from '../js/den_cleanse.js';
import { createHeroAndTeam } from '../js/flow.js';
import { renderDenScreen } from '../js/ui_den.js';

const tools = (kinds, quality) => kinds.map((kind) => ({ id: `kikoku_${kind}_${quality}`, qty: 1 }));
const start = (scene = {}) => ({
  week: 60, front: 'curse', screen: 'base', luck: 5, stamina: 50, food: 50, morale: 50, eventCounts: { well: 1, island: 1 }, eventFlags: {}, visitedFronts: ['curse'],
  team: createHeroAndTeam('前田', '遊'), items: [...tools(['ball', 'glove'], 'bad'), ...tools(['bat'], 'good')], shelf: { out: ['ball', 'bat'], bag: [] }, ...scene,
});
const rolls = (...values) => () => values.shift() ?? 0;
const die = (face) => (face - 0.5) / 6;
const reveal = (state) => openBowl(stayBet(stopFirst(state)));
const endShow = (state) => {
  while (state.den.game.isShowing) finishShow(state);
  return state;
};
const cleanse = (state, kind, side, a, b) => endShow(reveal(placeBet(setTool(pickTool(openTray(state), kind)), side, rolls(die(a), die(b)))));
const has = (state, id) => state.items.some((item) => item.id === id);

test('浄化で当たると、悪い道具が良い道具に直り、能力はもらえない。星は1つ減る', () => {
  const state = cleanse(openDen(start()), 'glove', 'high', 5, 6);
  assert.deepEqual([has(state, 'kikoku_glove_good'), has(state, 'kikoku_glove_bad')], [true, false]);
  assert.deepEqual([bagOf(state), state.luck, triesLeft(state)], [[], 4, 1]);
});

test('持ち出し中の厄が直ると、直した道具は枠に残り、次の厄が空いた枠をふさぐ', () => {
  const state = cleanse(openDen(start()), 'ball', 'high', 5, 6);
  assert.ok(state.shelf.out.includes('ball') && state.shelf.out.includes('glove'));
  assert.match(state.den.game.mended.note, /枠をふさいだ/);
});

test('外れても道具は残り、外れが1つ付く。降りたときは付かないが、1度分は使う', () => {
  const missed = cleanse(openDen(start()), 'glove', 'low', 5, 6);
  assert.deepEqual([has(missed, 'kikoku_glove_bad'), missesOf(missed, 'glove'), triesLeft(missed)], [true, 1, 1]);
  const folded = openDen(start());
  endShow(openBowl(foldBet(stopFirst(placeBet(setTool(pickTool(openTray(folded), 'glove')), 'low', rolls(die(5), die(6)))))));
  assert.deepEqual([missesOf(folded, 'glove'), triesLeft(folded)], [0, 1]);
});

test('2回外れた道具は、次は振らずに必ず直り、外れの数は0に戻る', () => {
  const state = yieldTool(pickTool(openTray(openDen(start({ toolMisses: { glove: 2 } }))), 'glove'));
  assert.deepEqual([has(state, 'kikoku_glove_good'), missesOf(state, 'glove'), state.luck, triesLeft(state), state.den.played], [true, 0, 4, 1, 1]);
  const early = yieldTool(pickTool(openTray(openDen(start({ toolMisses: { glove: 1 } }))), 'glove'));
  assert.equal(has(early, 'kikoku_glove_bad'), true);
});

test('1回の派遣で2度まで。5番目では挑めない。悪い道具がなければ、盆は開かない', () => {
  const state = openDen(start());
  cleanse(state, 'glove', 'low', 5, 6);
  cleanse(nextGame(state), 'glove', 'low', 5, 6);
  assert.deepEqual([triesLeft(state), canCleanse(nextGame(state))], [0, false]);
  const last = openDen(start());
  last.den = { ...last.den, played: 4 };
  assert.equal(canCleanse(last), false);
  assert.equal(openTray(openDen(start({ items: tools(['bat'], 'good') }))).den.cleanse ?? null, null);
});

test('盆は、押しても十字キーでも選べ、やめると元の盤に戻る。賭場を出れば、選びかけは残らない', () => {
  const state = openTray(openDen(start()));
  assert.deepEqual(badTools(state), ['ball', 'glove']);
  assert.equal(state.den.cleanse.kind, 'ball');
  assert.deepEqual([turnTool(state, 'down').den.cleanse.kind, turnTool(state, 'down').den.cleanse.kind, turnTool(state, 'up').den.cleanse.kind], ['glove', 'ball', 'glove']);
  assert.match(renderDenScreen(state), /cz-tray/);
  assert.equal(closeTray(state).den.cleanse, null);
  openTray(state);
  assert.equal(openDen(leaveDen(state)).den.cleanse ?? null, null);
});

test('浄化の7でも、雑嚢の中身は没収される', () => {
  const state = openDen(start());
  state.den = { ...state.den, bag: ['taihou'] };
  cleanse(state, 'glove', 'high', 3, 4);
  assert.deepEqual([bagOf(state), missesOf(state, 'glove')], [[], 1]);
  assert.ok(ABILITY_DEFS.taihou);
});
