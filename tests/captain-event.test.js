import assert from 'node:assert/strict';
import test from 'node:test';
import { dueEvent, eventPage, TRAINING_ABILITY_CHANCE, TRAININGS } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { CAPTAIN_SCENES } from '../js/kuroda_scenes.js';

const NEVER = () => 0.99;
const DONE = { kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, pair: 3, buddy: 3, power: 3, family: 3, wings: 3 };
// 補充兵の番号には作った時刻が入るので、9人そろえた部隊を1回だけ作って写す
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: 129, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [], eventFlags: {},
  front: 'south', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const at = (captain, scene) => start({ eventCounts: { ...DONE, captain }, ...scene });
const open = (step) => at(step, { screen: 'event', event: { id: 'captain', step, page: 0 } });
const kurodaOf = ({ team }) => team.find(({ id }) => id === 'kuroda');

test('第4戦と第5戦のまん中あたり、1・2回目は運に関係なく、4週あけて必ず起きる', () => {
  assert.equal(TRAININGS.captain.fromWeek, 129);
  assert.equal(dueEvent(start({ week: 128 }), NEVER), null);
  const first = finish(closeMissionResult(start(), NEVER));
  assert.equal(first.eventCounts.captain, 1);
  assert.deepEqual([132, 133].map((week) => dueEvent({ ...first, week }, NEVER)), [null, 'captain']);
  const second = finish(closeMissionResult({ ...first, week: 133, screen: 'mission_result' }, NEVER));
  assert.equal(second.eventCounts.captain, 2);
  assert.equal(dueEvent({ ...second, week: 137 }, NEVER), null); // 3回目は、必ずではない
});

test('3回目は低い確率で、1回だけ起きる', () => {
  assert.deepEqual([TRAINING_ABILITY_CHANCE - 0.01, TRAINING_ABILITY_CHANCE].map((roll) => dueEvent(at(2), () => roll) === 'captain'), [true, false]);
  assert.notEqual(dueEvent(at(3), () => 0), 'captain');
});

test('黒田だけが強くなる。1回目は巧打、2回目は長打力、3回目は「殿軍」', () => {
  const before = kurodaOf(start());
  const [first, second, third] = [0, 1, 2].map((step) => finish(open(step)));
  assert.deepEqual(kurodaOf(first), { ...before, meet: before.meet + 6 });
  assert.deepEqual(kurodaOf(second), { ...before, power: before.power + 5 });
  assert.deepEqual(kurodaOf(third).abilities.map(({ id }) => id), [...before.abilities.map(({ id }) => id), 'shingari']);
  const others = ({ team }) => team.filter(({ id }) => id !== 'kuroda');
  [first, second, third].forEach((state) => assert.deepEqual(others(state), others(start())));
});

test('どの話も、話す人が画面にいて、飛ばしても同じ結果になる', () => {
  CAPTAIN_SCENES.forEach((_, step) => {
    const state = open(step);
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text && (!who || (put[who] && put[who] !== 'off')));
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(open(step))), state);
  });
});
