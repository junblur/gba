import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { createTeim } from '../js/characters.js';
import { dueEvent, eventPage, TRAINING_ABILITY_CHANCE } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { pitchingBonus } from '../js/match_abilities.js';
import { SCORPION_SCENES } from '../js/scorpion_scenes.js';

const NEVER = () => 0.99;
const DONE = { island: 3, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, teim: 3, tank: 3 };
// 補充兵の番号には作った時刻が入るので、9人そろえた部隊を1回だけ作って写す
const { team: TEAM } = ensureNineMembers({ team: [...createHeroAndTeam('前田', '遊'), createTeim('前田')] });
const start = (scene = {}) => ({
  week: 22, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [], eventFlags: {},
  front: 'west', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const at = (scorpion, scene) => start({ eventCounts: { ...DONE, scorpion }, ...scene });
const open = (step) => at(step, { screen: 'event', event: { id: 'scorpion', step, page: 0 } });
const teimOf = ({ team }) => team.find(({ id }) => id === 'teim');

test('テイムが入って4週たつと、1・2回目は運に関係なく、4週あけて必ず起きる', () => {
  assert.equal(dueEvent(start({ week: 16, eventFlags: {} }), NEVER) === 'scorpion', false);
  const joined = start({ eventFlags: { teimNextWeek: 22 } });
  assert.deepEqual([21, 22].map((week) => dueEvent({ ...joined, week }, NEVER)), [null, 'scorpion']);
  const first = finish(closeMissionResult(joined, NEVER));
  assert.deepEqual([25, 26].map((week) => dueEvent({ ...first, week }, NEVER)), [null, 'scorpion']);
  const second = finish(closeMissionResult({ ...first, week: 26, screen: 'mission_result' }, NEVER));
  assert.equal(second.eventCounts.scorpion, 2);
  assert.equal(dueEvent({ ...second, week: 30 }, NEVER), null); // 3回目は、必ずではない
});

test('西方にいるときだけ起きる', () => {
  assert.equal(dueEvent(start(), NEVER), 'scorpion');
  ['north', 'south', 'curse'].forEach((front) => assert.notEqual(dueEvent(start({ front }), NEVER), 'scorpion'));
});

test('テイムが部隊にいなければ起きない。3回目は低い確率で、1回だけ起きる', () => {
  assert.equal(dueEvent(start({ team: TEAM.filter(({ id }) => id !== 'teim') }), NEVER), null);
  assert.deepEqual([TRAINING_ABILITY_CHANCE - 0.01, TRAINING_ABILITY_CHANCE].map((roll) => dueEvent(at(2), () => roll) === 'scorpion'), [true, false]);
  assert.notEqual(dueEvent(at(3), () => 0), 'scorpion');
});

test('テイムだけが強くなる。1回目は制球、2回目は持久力、3回目は「一撃必中」', () => {
  const before = teimOf(start());
  const [first, second, third] = [0, 1, 2].map((step) => finish(open(step)));
  assert.deepEqual(teimOf(first), { ...before, control: before.control + 5 });
  assert.deepEqual(teimOf(second), { ...before, staminaStat: before.staminaStat + 6 });
  assert.deepEqual(teimOf(third).abilities.map(({ id }) => id), ['hayauchi', 'ichigeki']);
  const others = ({ team }) => team.filter(({ id }) => id !== 'teim');
  [first, second, third].forEach((state) => assert.deepEqual(others(state), others(start())));
});

test('どの話も、話す人が画面にいて、飛ばしても同じ結果になる', () => {
  SCORPION_SCENES.forEach((_, step) => {
    const state = open(step);
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text && (!who || (put[who] && put[who] !== 'off')));
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(open(step))), state);
  });
});

test('「一撃必中」は、登板中の得点圏のピンチだけで効く', () => {
  const pitcher = { ...createTeim('前田'), abilities: [ABILITY_DEFS.ichigeki] };
  const pitch = (isScoring) => pitchingBonus({ team: [pitcher], pitcher, scene: { inning: 5, facedCount: 9, isScoring } });
  const { bonus, labels } = pitch(true);
  assert.deepEqual([bonus.control, bonus.enemyMeet, labels], [12, -10, ['一撃必中']]);
  assert.deepEqual([pitch(false).bonus.control, pitch(false).labels], [0, []]);
});
