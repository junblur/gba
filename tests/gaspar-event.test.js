import assert from 'node:assert/strict';
import test from 'node:test';
import { dueEvent, eventPage, TRAINING_ABILITY_CHANCE, TRAININGS } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { GASPAR_POWER_SCENES } from '../js/gaspar_scenes.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';

const NEVER = () => 0.99;
const DONE = { kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, roast: 1 };
// 補充兵の番号には作った時刻が入るので、9人そろえた部隊を1回だけ作って写す
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: 77, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [], eventFlags: {},
  front: 'south', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const at = (power, scene) => start({ eventCounts: { ...DONE, power }, ...scene });
const open = (step, scene) => at(step, { screen: 'event', event: { id: 'power', step, page: 0 }, ...scene });
const gasparOf = ({ team }) => team.find(({ id }) => id === 'gaspar');
const abilityIds = ({ abilities }) => abilities.map(({ id }) => id);

test('第3戦のあと、1・2回目は運に関係なく、4週あけて必ず起きる', () => {
  assert.equal(TRAININGS.power.fromWeek, ROYAL_MATCH_SCHEDULE[2].week + 1);
  assert.equal(dueEvent(start({ week: 76 }), NEVER), null);
  const first = finish(closeMissionResult(start(), NEVER));
  assert.equal(first.eventCounts.power, 1);
  assert.deepEqual([80, 81].map((week) => dueEvent({ ...first, week }, NEVER)), [null, 'power']);
  const second = finish(closeMissionResult({ ...first, week: 81, screen: 'mission_result' }, NEVER));
  assert.equal(second.eventCounts.power, 2);
  assert.equal(dueEvent({ ...second, week: 85 }, NEVER), null); // 3回目は、必ずではない
});

test('3回目は低い確率で1回だけ起きる。ガスパルがいなければ、どの回も起きない', () => {
  const only = (roll) => () => roll;
  assert.deepEqual([TRAINING_ABILITY_CHANCE - 0.01, TRAINING_ABILITY_CHANCE].map((roll) => dueEvent(at(2), only(roll)) === 'power'), [true, false]);
  assert.notEqual(dueEvent(at(3), () => 0), 'power');
  const away = TEAM.filter(({ id }) => id !== 'gaspar');
  [0, 1, 2].forEach((times) => assert.notEqual(dueEvent(at(times, { team: away }), () => 0), 'power'));
});

test('強くなるのはガスパルだけ。能力値は100を超えない', () => {
  const before = gasparOf(start());
  const [first, second, third] = [0, 1, 2].map((step) => finish(open(step)));
  assert.equal(gasparOf(first).power, before.power + 4);
  assert.equal(gasparOf(second).meet, before.meet + 6);
  assert.deepEqual(abilityIds(gasparOf(third)), [...abilityIds(before), 'toyou']);
  const others = ({ team }) => team.filter(({ id }) => id !== 'gaspar');
  [first, second, third].forEach((state) => assert.deepEqual(others(state), others(start())));
  const strong = start().team.map((member) => (member.id === 'gaspar' ? { ...member, power: 98 } : member));
  assert.equal(gasparOf(finish(open(0, { team: strong }))).power, 100);
});

test('どの話も、話す人が画面にいて、飛ばしても同じ結果になる', () => {
  GASPAR_POWER_SCENES.forEach((_, step) => {
    const state = open(step);
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text && (!who || (put[who] && put[who] !== 'off')));
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(open(step))), state);
  });
});
