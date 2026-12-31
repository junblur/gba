import assert from 'node:assert/strict';
import test from 'node:test';
import { canMeetKujo, castOf, dueEvent, eventPage, KIAI, KIAI_CHANCE, openEvent } from '../js/events.js';
import { createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { KIAI_SCENES } from '../js/kiai_scenes.js';

const NEVER = () => 0.99;
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
// ほかの出来事が続けて起きないように、済みにしておく
const DONE = { kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, power: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, scorpion: 3, mud: 1, shield: 1, ride: 1 };
const start = (scene = {}) => ({
  week: 50, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [],
  eventFlags: {}, front: 'west', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const playStep = (step, outcome = 'hit', scene = {}) => ({ ...start(scene), screen: 'event', event: { id: KIAI, step, page: 0, outcome } });
const stepsAt = (front) => new Set(Array.from({ length: 50 }, (_, i) => openEvent(start({ front }), KIAI, () => i / 50).event.step));

test('7週目から、鬼哭島のほかで、4週以上あけて何度でも起きる', () => {
  assert.deepEqual([6, 7].map((week) => canMeetKujo(start({ week }))), [false, true]);
  assert.deepEqual(['north', 'west', 'south', 'curse'].map((front) => canMeetKujo(start({ front }))), [true, true, true, false]);
  const once = finish(openEvent(start(), KIAI, NEVER));
  assert.deepEqual([53, 54].map((week) => canMeetKujo({ ...once, week })), [false, true]);
  const others = Object.fromEntries(['marco', 'food', 'find', 'leech', 'nicotine', 'watch', 'akai', 'teim', 'tank'].map((id) => [`${id}NextWeek`, 999]));
  const due = (roll) => dueEvent(start({ front: 'south', eventCounts: { ...DONE, akai: 4 }, eventFlags: others }), () => roll);
  assert.deepEqual([KIAI_CHANCE - 0.01, KIAI_CHANCE].map(due), [KIAI, null]); // 立ち絵があるので、確率どおりに起きる
  assert.notEqual(openEvent({ ...once, week: 54 }, KIAI, NEVER).event.step, once.eventFlags.lastKiai); // 同じ話は続かない
});

test('寒い朝礼は北方だけ、暑い朝礼と沼は北方のほかだけに出る', () => {
  assert.deepEqual([...stepsAt('north')].sort(), [0, 1, 2, 4, 6]);
  assert.deepEqual([...stepsAt('south')].sort(), [0, 1, 3, 4, 5, 6]);
});

test('黒田の忠告は、初めての回だけ入る', () => {
  const linesOf = (state) => {
    const opened = openEvent(state, KIAI, () => 0);
    return [0, 1].map((page) => eventPage({ event: { ...opened.event, page } }).who);
  };
  assert.deepEqual(linesOf(start()), ['hirata', 'kuroda']);
  assert.deepEqual(linesOf(start({ eventCounts: { ...DONE, kiai: 1 } })), ['hirata', 'kujo_gozo']);
});

test('書いてあるとおりに増減し、体力は1より下がらない', () => {
  const results = KIAI_SCENES.map((_, step) => finish(playStep(step)))
    .map(({ stamina, food, morale, luck }) => [stamina - 50, food - 50, morale - 50, luck - 5]);
  assert.deepEqual(results, [[-15, 0, 0, 0], [-10, 5, 0, 0], [-15, 0, 0, 0], [-15, 0, 0, 0], [-20, 0, 0, 0], [-15, 0, 0, -1], [-5, 0, 10, 0]]);
  KIAI_SCENES.forEach((_, step) => assert.equal(finish(playStep(step, 'hit', { stamina: 3 })).stamina, 1));
});

test('出てくる隊員がいない話は選ばない', () => {
  const state = start({ team: TEAM.filter(({ id }) => id !== 'gaspar') });
  const picked = [0, 0.2, 0.4, 0.6, 0.8, 0.99].map((roll) => openEvent({ ...state }, KIAI, () => roll).event.step);
  assert.ok(picked.every((step) => !castOf({ event: { id: KIAI, step } }).includes('gaspar')));
});

test('どの話も、話す人が画面にいて、飛ばしても同じ結果になる', () => {
  ['first', 'hit'].forEach((outcome) => KIAI_SCENES.forEach((_, step) => {
    const state = playStep(step, outcome);
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text);
      if (who) assert.ok(put[who] && put[who] !== 'off', `${step}: ${who}`);
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(playStep(step, outcome))), state);
  }));
});
