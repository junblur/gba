import assert from 'node:assert/strict';
import test from 'node:test';
import { createWashio } from '../js/characters.js';
import { dueEvent, eventPage, TRAINING_ABILITY_CHANCE, TRAININGS } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { WINGS_SCENES } from '../js/washio_scenes.js';

const NEVER = () => 0.99;
const DONE = { wreck_count: 1, flying: 1, no_ride: 1, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, pair: 3, buddy: 3, power: 3, family: 3, captain: 3 };
// 補充兵の番号には作った時刻が入るので、9人そろえた部隊を1回だけ作って写す
const { team: TEAM } = ensureNineMembers({ team: [...createHeroAndTeam('前田', '遊'), createWashio('前田')] });
const start = (scene = {}) => ({
  week: 90, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [], eventFlags: {},
  front: 'south', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const at = (wings, scene) => start({ eventCounts: { ...DONE, wings }, ...scene });
const open = (step) => at(step, { screen: 'event', event: { id: 'wings', step, page: 0 } });
const washioOf = ({ team }) => team.find(({ id }) => id === 'washio');

test('第3戦と第4戦のまん中あたり、1・2回目は運に関係なく、4週あけて必ず起きる', () => {
  assert.equal(TRAININGS.wings.fromWeek, 90);
  assert.equal(dueEvent(start({ week: 89 }), NEVER), null);
  const first = finish(closeMissionResult(start(), NEVER));
  assert.equal(first.eventCounts.wings, 1);
  assert.deepEqual([93, 94].map((week) => dueEvent({ ...first, week }, NEVER)), [null, 'wings']);
  const second = finish(closeMissionResult({ ...first, week: 94, screen: 'mission_result' }, NEVER));
  assert.equal(second.eventCounts.wings, 2);
  assert.equal(dueEvent({ ...second, week: 98 }, NEVER), null); // 3回目は、必ずではない
});

test('鷲尾が部隊にいなければ起きない', () => {
  assert.equal(dueEvent(start({ team: TEAM.filter(({ id }) => id !== 'washio') }), NEVER), null);
});

test('3回目は低い確率で、1回だけ起きる', () => {
  assert.deepEqual([TRAINING_ABILITY_CHANCE - 0.01, TRAINING_ABILITY_CHANCE].map((roll) => dueEvent(at(2), () => roll) === 'wings'), [true, false]);
  assert.notEqual(dueEvent(at(3), () => 0), 'wings');
});

test('鷲尾だけが強くなる。1回目は巧打、2回目は長打力、3回目は「起死回生」', () => {
  const before = washioOf(start());
  const [first, second, third] = [0, 1, 2].map((step) => finish(open(step)));
  assert.deepEqual(washioOf(first), { ...before, meet: before.meet + 5 });
  assert.deepEqual(washioOf(second), { ...before, power: before.power + 6 });
  assert.deepEqual(washioOf(third).abilities.map(({ id }) => id), [...before.abilities.map(({ id }) => id), 'kishi']);
  const others = ({ team }) => team.filter(({ id }) => id !== 'washio');
  [first, second, third].forEach((state) => assert.deepEqual(others(state), others(start())));
});

test('どの話も、話す人が画面にいて、飛ばしても同じ結果になる', () => {
  WINGS_SCENES.forEach((_, step) => {
    const state = open(step);
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text && (!who || (put[who] && put[who] !== 'off')));
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(open(step))), state);
  });
});
