import assert from 'node:assert/strict';
import test from 'node:test';
import { canMeetShimazaki, dueEvent, eventPage, openEvent, SHIMAZAKI, SHIMAZAKI_CHANCE } from '../js/events.js';
import { createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { SHIMAZAKI_SCENES } from '../js/shimazaki_scenes.js';

const NEVER = () => 0.99;
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
// ほかの出来事が続けて起きないように、済みにしておく
const DONE = { kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, power: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, scorpion: 3, mud: 1, shield: 1, ride: 1 };
const start = (scene = {}) => ({
  week: 50, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [],
  eventFlags: {}, front: 'south', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const playStep = (step, scene = {}) => ({ ...start(scene), screen: 'event', event: { id: SHIMAZAKI, step, page: 0 } });
const OPENING_PAGES = [0, 1, 2];

test('7週目から、南方だけで、4週以上あけて何度でも起きる', () => {
  assert.deepEqual([6, 7].map((week) => canMeetShimazaki(start({ week }))), [false, true]);
  assert.deepEqual(['north', 'west', 'south', 'curse'].map((front) => canMeetShimazaki(start({ front }))), [false, false, true, false]);
  const once = finish(openEvent(start(), SHIMAZAKI, NEVER));
  assert.deepEqual([53, 54].map((week) => canMeetShimazaki({ ...once, week })), [false, true]);
  assert.notEqual(openEvent({ ...once, week: 54 }, SHIMAZAKI, NEVER).event.step, once.eventFlags.lastShimazaki); // 同じ話は続かない
});

test('立ち絵があるので、確率どおりに起きる', () => {
  const eventFlags = Object.fromEntries(['marco', 'kiai', 'food', 'find', 'leech', 'nicotine', 'teim'].map((id) => [`${id}NextWeek`, 999]));
  const due = (roll) => dueEvent(start({ eventFlags, eventCounts: { ...DONE, akai: 4 } }), () => roll);
  assert.deepEqual([SHIMAZAKI_CHANCE - 0.01, SHIMAZAKI_CHANCE].map(due), [SHIMAZAKI, null]);
});

test('出だしは、どの話でも同じ', () => {
  const openings = SHIMAZAKI_SCENES.map((_, step) => OPENING_PAGES.map((page) => eventPage({ event: { id: SHIMAZAKI, step, page } }).text));
  openings.forEach((opening) => assert.deepEqual(opening, openings[0]));
});

test('書いてあるとおりに増減し、体力は1より下がらない', () => {
  const results = SHIMAZAKI_SCENES.map((_, step) => finish(playStep(step)))
    .map(({ stamina, morale, luck }) => [stamina - 50, morale - 50, luck - 5]);
  assert.deepEqual(results, [[5, 5, 0], [10, 0, 0], [0, 10, 0], [0, -5, 0], [-5, 0, 1]]);
  SHIMAZAKI_SCENES.forEach((_, step) => assert.ok(finish(playStep(step, { stamina: 3 })).stamina >= 1));
});

test('佐伯がいなければ、手紙の話は選ばない', () => {
  const state = start({ team: TEAM.filter(({ id }) => id !== 'saeki') });
  const picked = [0, 0.3, 0.6, 0.99].map((roll) => openEvent({ ...state }, SHIMAZAKI, () => roll).event.step);
  assert.deepEqual(picked, [0, 1, 3, 4]);
});

test('どの話も、話す人が画面にいて、飛ばしても同じ結果になる', () => {
  SHIMAZAKI_SCENES.forEach((_, step) => {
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
