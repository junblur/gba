import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS, addAbility } from '../js/abilities.js';
import { blockOf, BOOK_COST, buyWare, costOf, isBook, rollStock, SHELVES } from '../js/exchange.js';
import { closeMissionResult, createHeroAndTeam, doMission } from '../js/flow.js';
import { ITEM_DEFS } from '../js/items.js';
import { giveMatchReward } from '../js/match_reward.js';
import { migrateState } from '../js/migrate.js';
import { createBlankState } from '../js/save_store.js';

const setup = (extra = {}) => ({ ...createBlankState(), week: 18, stamina: 90, food: 80, luck: 4, team: createHeroAndTeam('前田', '遊'), eventFlags: {}, eventCounts: {}, ...extra });
const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

test('任務のピョーは、帰還するまで預かりになり、帰るとまとめて入る', () => {
  const state = setup({ tourWeeksLeft: 1, pyo: 7, pyoTotal: 9 });
  doMission(state, 'danger', () => 0.5);
  assert.deepEqual([state.pyo, state.pyoPending, state.pyoTotal, state.lastMission.pyo], [7, 8, 17, 8]);
  Object.assign(state, { screen: 'mission_result', tourWeeksLeft: 0, eventCounts: { washio: 1, kuroda: 1 }, eventFlags: { washioNextWeek: 999 }, exchange: { goods: [], books: [], bought: [] } });
  closeMissionResult(state, () => 0.99);
  assert.deepEqual([state.pyo, state.pyoPending, state.pyoTotal, state.exchange], [15, 0, 17, null]);
  assert.match(state.message, /ピョー \+8／/);
});

test('失敗した任務では、ピョーは入らない', () => {
  const state = setup();
  doMission(state, 'normal', () => 0.99);
  assert.deepEqual([state.pyoPending, state.pyoTotal], [0, 0]);
});

test('試合のピョーは、すぐに入る。勝ちは10、負けは3、最後の試合はなし', () => {
  const play = (enemyTeam, team, enemy) => {
    const state = setup({ pyo: 1 });
    giveMatchReward(state, { enemyTeam, score: { team, enemy }, awards: [], feats: [], bench: [] });
    return state.pyo;
  };
  assert.deepEqual([play('北嶺守備隊', 3, 1), play('北嶺守備隊', 1, 3), play('帝国選抜隊', 3, 1)], [11, 4, 1]);
});

test('前のセーブの評価は、50を引いてピョーになる。2回読んでも増えない', () => {
  const read = (rating) => migrateState({ week: 90, rating });
  assert.deepEqual([100, 63, 50, 12, undefined, 'x'].map((rating) => read(rating).pyo), [50, 13, 0, 0, 0, 0]);
  const again = migrateState({ ...read(63), pyo: 2 });
  assert.deepEqual([again.pyo, again.pyoTotal, 'rating' in again], [2, 13, false]);
});

test('配給品は値段ごとに1つ、秘伝書は主人公が覚えられる丙だけが3冊並ぶ', () => {
  for (const pos of ['遊', '投']) {
    const state = setup({ team: createHeroAndTeam('前田', pos) });
    addAbility(state.team[0], 'cook_duty');
    for (let seed = 1; seed < 60; seed += 1) {
      const { goods, books } = rollStock(state, seeded(seed));
      assert.deepEqual(goods.map(costOf), SHELVES.map(({ cost }) => cost));
      assert.equal(new Set(books).size, 3);
      for (const id of books) {
        assert.equal(ABILITY_DEFS[id].rank, 'hei');
        assert.ok(['both', pos === '投' ? 'pitcher' : 'batter'].includes(ABILITY_DEFS[id].role));
        assert.notEqual(id, 'cook_duty');
      }
    }
  }
});

test('並べる品は、どれも道具の一覧にあり、能力と番号が重ならない', () => {
  for (const id of SHELVES.flatMap(({ ids }) => ids)) assert.ok(ITEM_DEFS[id] && !isBook(id), id);
});

test('もう3つ持っている物は、ほかの品があれば並ばない', () => {
  const state = setup({ items: [{ id: 'brown_sugar', qty: 3 }] });
  for (let seed = 1; seed < 40; seed += 1) assert.ok(!rollStock(state, seeded(seed)).goods.includes('brown_sugar'));
});

test('交換すると、ピョーが減って品が入る。合計は減らない', () => {
  const state = setup({ pyo: 20, pyoTotal: 30, exchange: { goods: ['old_map'], books: [], bought: [] } });
  assert.equal(buyWare(state, 'old_map'), true);
  assert.deepEqual([state.pyo, state.pyoTotal, state.items.find(({ id }) => id === 'old_map').qty], [10, 30, 1]);
  assert.equal(buyWare(state, 'old_map'), false);
  assert.equal(state.pyo, 10);
});

test('秘伝書は、帰還ごとに1冊。主人公が能力を覚える', () => {
  const state = setup({ pyo: BOOK_COST * 2, exchange: { goods: [], books: ['cook_duty', 'jinx'], bought: [] } });
  assert.equal(buyWare(state, 'cook_duty'), true);
  assert.ok(state.team[0].abilities.some(({ id }) => id === 'cook_duty'));
  assert.equal(blockOf(state, 'jinx'), 'next');
  assert.equal(buyWare(state, 'jinx'), false);
  assert.equal(state.pyo, BOOK_COST);
});

test('足りないとき、持てないとき、並んでいない品は、交換できない', () => {
  const state = setup({ pyo: 9, items: [{ id: 'brown_sugar', qty: 3 }], exchange: { goods: ['brown_sugar', 'old_map'], books: [], bought: [] } });
  assert.deepEqual(['brown_sugar', 'old_map'].map((id) => blockOf(state, id)), ['full', 'poor']);
  assert.deepEqual(['brown_sugar', 'old_map', 'hardtack'].map((id) => buyWare(state, id)), [false, false, false]);
  assert.equal(state.pyo, 9);
});

test('煙草で並ぶのは、12ピョーの蝙蝠だけ', () => {
  const tobaccos = SHELVES.flatMap(({ ids }) => ids).filter((id) => ITEM_DEFS[id].isTobacco);
  assert.deepEqual(tobaccos, ['tobacco_bat']);
  assert.equal(costOf('tobacco_bat'), 12);
});
