import assert from 'node:assert/strict';
import test from 'node:test';
import { DARE, dueEvent, dueIsleTale, eventPage, ISLE_NIGHT, ISLE_NIGHT_CHANCE, placeOf, SHELF, WELL } from '../js/events.js';
import { createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { ISLE_NIGHT_SCENES } from '../js/isle_night_scenes.js';

const NEVER = () => 0.99;
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const DONE = { island: 1, dare: 1, well: 1, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, trade: 1, dash: 3, resolve: 1, manzai: 3, power: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, akai: 4, mud: 1, shield: 1, ride: 1 };
const start = (scene = {}) => ({
  week: 52, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 3, items: [],
  eventFlags: {}, eventCounts: DONE, front: 'curse', screen: 'base', visitedFronts: ['curse'], team: structuredClone(TEAM), ...scene,
});
const play = (id, step = 0) => ({ ...start(), screen: 'event', event: { id, step, page: 0 } });
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const CASES = [[DARE, 0], [WELL, 0], [SHELF, 0], ...ISLE_NIGHT_SCENES.map((_, step) => [ISLE_NIGHT, step])];

test('肝試しは九つの棚の1回目のあと、十個目の棚は3回目のあとに、島にいるときだけ1回起きる', () => {
  const at = (island, scene = {}) => dueIsleTale(start({ eventCounts: { island, well: 1 }, ...scene }));
  assert.deepEqual([0, 1, 2, 3].map((island) => at(island)), [null, DARE, null, SHELF]);
  assert.deepEqual([at(1, { front: 'south' }), at(3, { front: 'south' })], [null, null]);
  assert.deepEqual([{ island: 1, dare: 1, well: 1 }, { island: 3, shelf: 1, well: 1 }].map((eventCounts) => dueIsleTale(start({ eventCounts }))), [null, null]);
  assert.equal(dueEvent(start({ eventCounts: { ...DONE, dare: 0 } }), NEVER), DARE);
});

test('島の夜は、鬼哭島だけで、確率どおりに、4週以上あけて何度でも起きる。ほかのくり返しの話は島では起きない', () => {
  const due = (scene, roll) => dueEvent(start(scene), () => roll);
  assert.deepEqual([due({}, ISLE_NIGHT_CHANCE - 0.01), due({}, ISLE_NIGHT_CHANCE), due({}, 0)], [ISLE_NIGHT, null, ISLE_NIGHT]);
  assert.notEqual(due({ front: 'south' }, 0), ISLE_NIGHT);
  const { eventCounts, eventFlags } = finish(play(ISLE_NIGHT, 2));
  assert.equal(eventFlags.lastIsleNight, 2);
  assert.deepEqual([55, 56].map((week) => due({ week, eventCounts, eventFlags }, 0)), [null, ISLE_NIGHT]);
});

test('書いてあるとおりに増減する', () => {
  const results = CASES.map(([id, step]) => finish(play(id, step)))
    .map(({ stamina, food, morale, luck }) => [stamina - 50, food - 50, morale - 50, luck - 5]);
  assert.deepEqual(results, [[-5, 0, 5, 0], [0, 0, 0, 1], [0, 0, 10, 1], [0, 10, 0, 0], [0, 0, 5, 0], [10, 0, 0, 0], [0, -5, 0, 0], [-5, 0, 0, 0]]);
});

test('島の夜は、はじめの3ページでは、良い話か悪い話かわからない', () => {
  const openings = ISLE_NIGHT_SCENES.map(({ pages }) => JSON.stringify(pages.slice(0, 3)));
  assert.equal(new Set(openings).size, 1);
});

test('話す人が画面にいて、飛ばしても同じ結果になる', () => {
  CASES.forEach(([id, step]) => {
    const state = play(id, step);
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text);
      if (who) assert.ok(put[who] && put[who] !== 'off', `${id} ${step}: ${who}`);
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(play(id, step))), state);
  });
});

test('井戸の話は、九つの棚の1回目のあとに1回だけ起き、途中で景色が井戸の底に替わる', () => {
  const at = (eventCounts) => dueIsleTale(start({ eventCounts }));
  assert.deepEqual([at({}), at({ island: 1 }), at({ island: 1, dare: 1 }), at({ island: 2 }), at({ island: 2, well: 1 })], [null, DARE, WELL, WELL, null]);
  const placeAt = (page) => placeOf({ event: { id: WELL, step: 0, page } });
  assert.deepEqual([placeAt(0), placeAt(4), placeAt(5), placeAt(14)], [undefined, undefined, 'den', 'den']);
});
