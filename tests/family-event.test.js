import assert from 'node:assert/strict';
import test from 'node:test';
import { dueEvent, eventPage, TRAINING_ABILITY_CHANCE, TRAININGS } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { FAMILY_SCENES } from '../js/saeki_scenes.js';

const NEVER = () => 0.99;
const DONE = { kuroda: 1, gaspar: 1, invite: 1, glove: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, pair: 3, buddy: 3, power: 3, captain: 3, wings: 3, sheep: 3 };
// 補充兵の番号には作った時刻が入るので、9人そろえた部隊を1回だけ作って写す
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: 105, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [], eventFlags: {},
  front: 'south', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const at = (family, scene) => start({ eventCounts: { ...DONE, family }, ...scene });
const open = (step) => at(step, { screen: 'event', event: { id: 'family', step, page: 0 } });
const saekiOf = ({ team }) => team.find(({ id }) => id === 'saeki');

test('第4戦のあと、1・2回目は運に関係なく、4週あけて必ず起きる', () => {
  assert.equal(TRAININGS.family.fromWeek, ROYAL_MATCH_SCHEDULE[3].week + 1);
  assert.equal(dueEvent(start({ week: 104 }), NEVER), null);
  const first = finish(closeMissionResult(start(), NEVER));
  assert.equal(first.eventCounts.family, 1);
  assert.deepEqual([108, 109].map((week) => dueEvent({ ...first, week }, NEVER)), [null, 'family']);
  const second = finish(closeMissionResult({ ...first, week: 109, screen: 'mission_result' }, NEVER));
  assert.equal(second.eventCounts.family, 2);
  assert.equal(dueEvent({ ...second, week: 113 }, NEVER), null); // 3回目は、必ずではない
});

test('3回目は低い確率で、1回だけ起きる', () => {
  assert.deepEqual([TRAINING_ABILITY_CHANCE - 0.01, TRAINING_ABILITY_CHANCE].map((roll) => dueEvent(at(2), () => roll) === 'family'), [true, false]);
  assert.notEqual(dueEvent(at(3), () => 0), 'family');
});

test('佐伯だけが強くなる。1回目は巧打、2回目は長打力、3回目は「必ズ還ル」', () => {
  const before = saekiOf(start());
  const [first, second, third] = [0, 1, 2].map((step) => finish(open(step)));
  assert.deepEqual(saekiOf(first), { ...before, meet: before.meet + 5 });
  assert.deepEqual(saekiOf(second), { ...before, power: before.power + 5 });
  assert.deepEqual(saekiOf(third).abilities.map(({ id }) => id), [...before.abilities.map(({ id }) => id), 'seikan']);
  const others = ({ team }) => team.filter(({ id }) => id !== 'saeki');
  [first, second, third].forEach((state) => assert.deepEqual(others(state), others(start())));
});

test('どの話も、話す人が画面にいて、飛ばしても同じ結果になる', () => {
  FAMILY_SCENES.forEach((_, step) => {
    const state = open(step);
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text && (!who || (put[who] && put[who] !== 'off')));
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(open(step))), state);
  });
});
