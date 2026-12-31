import assert from 'node:assert/strict';
import test from 'node:test';
import { dueEvent, eventPage, isTeaDue, openEvent, TEA, TEA_CHANCE } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { TEA_SCENES } from '../js/tea_scenes.js';

const NEVER = () => 0.99;
const UNCLE_STEP = 2;
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
// ほかの出来事が起きないように、済みにしておく
const DONE = { kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, power: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, scorpion: 3, teim: 3, akai: 4, mud: 1, shield: 1, ride: 1, pyo_guide: 1 };
const start = (scene = {}) => ({
  week: 52, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 0, items: [],
  eventFlags: {}, front: 'south', screen: 'mission_result', visitedFronts: ['south'], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const playStep = (step, scene = {}) => ({ ...start(scene), screen: 'event', event: { id: TEA, step, page: 0 } });
// 出来事が全部外れてから、包囲による延期・（ケガはなし）・お茶の順に決まるので、最後の1回だけを当てる
const goHome = (state) => {
  let isHome = false;
  const rng = () => (isHome ? 0 : 0.99);
  const watched = new Proxy(state, { set: (target, key, value) => { if (key === 'message') isHome = true; target[key] = value; return true; } });
  closeMissionResult(watched, rng);
  return state;
};

test('司令本部へ帰ったときだけ、7週目から、確率どおりに起きる', () => {
  assert.deepEqual([6, 7].map((week) => isTeaDue(start({ week }), () => 0)), [false, true]);
  assert.deepEqual([TEA_CHANCE - 0.01, TEA_CHANCE].map((roll) => isTeaDue(start(), () => roll)), [true, false]);
  assert.equal(isTeaDue(start({ eventFlags: { lastEventWeek: 52 } }), () => 0), false);
  assert.equal(isTeaDue(start({ eventFlags: { teaNextWeek: 53 } }), () => 0), false);
  ['north', 'west', 'south', 'curse'].forEach((front) => assert.notEqual(dueEvent(start({ front }), () => 0), TEA));
});

test('お茶のあとは、帰還の回復を2回受けずに、戦線を選ぶ画面へ進む', () => {
  const plain = closeMissionResult(start(), NEVER);
  const state = goHome(start());
  assert.equal(state.event.id, TEA);
  assert.deepEqual([state.stamina, state.luck], [plain.stamina, plain.luck]);
  state.event = { id: TEA, step: 4, page: 0 };
  finish(state);
  assert.deepEqual([state.screen, state.message, state.stamina, state.luck, state.week], ['command', `${plain.message}「慰問袋」も届いた！`, plain.stamina, plain.luck, 52]);
  assert.equal(state.eventFlags.teaNextWeek, 56);
});

test('おじの話は、九条剛に会った人だけに出る', () => {
  const steps = (eventCounts) => new Set(Array.from({ length: 20 }, (_, i) => openEvent(start({ eventCounts }), TEA, () => i / 20).event.step));
  assert.deepEqual([...steps(DONE)], [0, 1, 3, 4]);
  assert.ok(steps({ ...DONE, kiai: 1 }).has(UNCLE_STEP));
});

test('書いてあるとおりに増減し、体力は1より下がらない', () => {
  const results = TEA_SCENES.map((_, step) => finish(playStep(step)))
    .map(({ stamina, food, morale }) => [stamina - 50, food - 50, morale - 50]);
  assert.deepEqual(results, [[0, -5, 0], [-10, 0, 0], [0, 0, 5], [10, 5, 0], [0, 0, -5]]);
  TEA_SCENES.forEach((_, step) => assert.ok(finish(playStep(step, { stamina: 3 })).stamina >= 1));
});

test('どの話も出だしは同じで、話す人が画面にいて、飛ばしても同じ結果になる', () => {
  TEA_SCENES.forEach((_, step) => {
    [0, 1, 2].forEach((page) => assert.equal(eventPage({ event: { id: TEA, step, page } }).text, eventPage({ event: { id: TEA, step: 0, page } }).text));
    const state = playStep(step);
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text);
      if (who) assert.ok(put[who] && put[who] !== 'off', `${step}: ${who}`);
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(playStep(step))), state);
  });
});
