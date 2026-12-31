import assert from 'node:assert/strict';
import test from 'node:test';
import { dueEvent, eventPage, TRAINING_ABILITY_CHANCE, TRAININGS } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { PAIR_SCENES } from '../js/pair_scenes.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';

const NEVER = () => 0.99;
const DONE = { kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, buddy: 3, family: 3, captain: 3, wings: 3, mud: 1, shield: 1, ride: 1 };
const PAIR = ['unique_pitcher', 'unique_shortstop'];
// 補充兵の番号には作った時刻が入るので、9人そろえた部隊を1回だけ作って写す
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: 41, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [], eventFlags: {},
  front: 'south', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const at = (pair, scene) => start({ eventCounts: { ...DONE, pair }, ...scene });
const open = (step) => at(step, { screen: 'event', event: { id: 'pair', step, page: 0 } });
const pairOf = ({ team }) => PAIR.map((id) => team.find((member) => member.id === id));
const abilityIds = ({ abilities }) => abilities.map(({ id }) => id);

test('第2戦のあと、1・2回目は運に関係なく、4週あけて必ず起きる', () => {
  assert.equal(TRAININGS.pair.fromWeek, ROYAL_MATCH_SCHEDULE[1].week + 1);
  assert.notEqual(dueEvent(start({ week: 40 }), NEVER), 'pair');
  const first = finish(closeMissionResult(start(), NEVER));
  assert.equal(first.eventCounts.pair, 1);
  assert.deepEqual([44, 45].map((week) => dueEvent({ ...first, week }, NEVER)), [null, 'pair']);
  const second = finish(closeMissionResult({ ...first, week: 45, screen: 'mission_result' }, NEVER));
  assert.equal(second.eventCounts.pair, 2);
  assert.equal(dueEvent({ ...second, week: 49 }, NEVER), null); // 3回目は、必ずではない
});

test('3回目は低い確率で1回だけ起きる。どちらかがいなければ、どの回も起きない', () => {
  assert.deepEqual([TRAINING_ABILITY_CHANCE - 0.01, TRAINING_ABILITY_CHANCE].map((roll) => dueEvent(at(2), () => roll) === 'pair'), [true, false]);
  assert.notEqual(dueEvent(at(3), () => 0), 'pair');
  PAIR.forEach((away) => [0, 1, 2].forEach((times) => {
    assert.notEqual(dueEvent(at(times, { team: TEAM.filter(({ id }) => id !== away) }), () => 0), 'pair');
  }));
});

test('ガスパルの特訓と時期が重なっても、どちらの1・2回目も起きる', () => {
  const state = start({ week: 77 });
  for (; state.week < 90; state.week += 1) finish(closeMissionResult(state, NEVER));
  assert.deepEqual([state.eventCounts.pair, state.eventCounts.power], [2, 2]);
});

test('毎回2人そろって強くなり、3回目は弱点が消えて固有の異名を覚える。ほかの隊員は変わらない', () => {
  const [pitcher, shortstop] = pairOf(start());
  const [first, second, third] = [0, 1, 2].map((step) => finish(open(step)));
  assert.deepEqual(pairOf(first), [{ ...pitcher, control: pitcher.control + 4 }, { ...shortstop, meet: shortstop.meet + 4 }]);
  assert.deepEqual(pairOf(second), [{ ...pitcher, staminaStat: pitcher.staminaStat + 6 }, { ...shortstop, power: shortstop.power + 4 }]);
  assert.deepEqual(pairOf(third).map(abilityIds), [
    [...abilityIds(pitcher).filter((id) => id !== 'keidan'), 'juuhou'],
    [...abilityIds(shortstop).filter((id) => id !== 'kouki_weak_e'), 'reikan'],
  ]);
  const others = ({ team }) => team.filter(({ id }) => !PAIR.includes(id));
  [first, second, third].forEach((state) => assert.deepEqual(others(state), others(start())));
});

test('どの話も、話す人が画面にいて、飛ばしても同じ結果になる', () => {
  PAIR_SCENES.forEach((_, step) => {
    const state = open(step);
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text && (!who || (put[who] && put[who] !== 'off')));
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(open(step))), state);
  });
});
