import assert from 'node:assert/strict';
import test from 'node:test';
import { BUDDY_SCENES } from '../js/buddy_scenes.js';
import { createTeim, createWashio } from '../js/characters.js';
import { dueEvent, eventPage, TRAINING_ABILITY_CHANCE, TRAININGS } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';

const NEVER = () => 0.99;
const DONE = { kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, pair: 3, family: 3, captain: 3, wings: 3, mud: 1, shield: 1, ride: 1 };
// 補充兵の番号には作った時刻が入るので、9人そろえた部隊を1回だけ作って写す
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: 57, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [], eventFlags: {},
  front: 'south', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const at = (buddy, scene) => start({ eventCounts: { ...DONE, buddy }, ...scene });
const open = (step) => at(step, { screen: 'event', event: { id: 'buddy', step, page: 0 } });
const hirataOf = ({ team }) => team.find(({ id }) => id === 'hirata');

test('57週目から、1・2回目は運に関係なく、4週あけて必ず起きる', () => {
  assert.equal(TRAININGS.buddy.fromWeek, 57);
  assert.equal(dueEvent(start({ week: 56 }), NEVER), null);
  const first = finish(closeMissionResult(start(), NEVER));
  assert.equal(first.eventCounts.buddy, 1);
  assert.deepEqual([60, 61].map((week) => dueEvent({ ...first, week }, NEVER)), [null, 'buddy']);
  const second = finish(closeMissionResult({ ...first, week: 61, screen: 'mission_result' }, NEVER));
  assert.equal(second.eventCounts.buddy, 2);
  assert.equal(dueEvent({ ...second, week: 65 }, NEVER), null); // 3回目は、必ずではない
});

test('3回目は低い確率で、1回だけ起きる', () => {
  assert.deepEqual([TRAINING_ABILITY_CHANCE - 0.01, TRAINING_ABILITY_CHANCE].map((roll) => dueEvent(at(2), () => roll) === 'buddy'), [true, false]);
  assert.notEqual(dueEvent(at(3), () => 0), 'buddy');
});

test('隊員が強くなる話の時期が全部重なっても、どの1・2回目も起きる', () => {
  const { pair, family, captain, wings, ...rest } = DONE;
  const state = start({ week: 129, front: 'west', team: [...structuredClone(TEAM), createWashio('前田'), createTeim('前田')], eventCounts: rest });
  for (; state.week < 155; state.week += 1) finish(closeMissionResult(state, NEVER));
  assert.deepEqual(Object.keys(TRAININGS).map((id) => state.eventCounts[id]), [2, 2, 2, 2, 2, 2, 2]);
});

test('平田だけが強くなる。1回目は巧打、2回目は長打力、3回目は「進軍喇叭」', () => {
  const before = hirataOf(start());
  const [first, second, third] = [0, 1, 2].map((step) => finish(open(step)));
  assert.deepEqual(hirataOf(first), { ...before, meet: before.meet + 6 });
  assert.deepEqual(hirataOf(second), { ...before, power: before.power + 5 });
  assert.deepEqual(hirataOf(third).abilities.map(({ id }) => id), [...before.abilities.map(({ id }) => id), 'rappa']);
  const others = ({ team }) => team.filter(({ id }) => id !== 'hirata');
  [first, second, third].forEach((state) => assert.deepEqual(others(state), others(start())));
});

test('どの話も、話す人が画面にいて、飛ばしても同じ結果になる', () => {
  BUDDY_SCENES.forEach((_, step) => {
    const state = open(step);
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text && (!who || (put[who] && put[who] !== 'off')));
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(open(step))), state);
  });
});
