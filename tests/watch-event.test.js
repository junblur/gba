import assert from 'node:assert/strict';
import test from 'node:test';
import { createTeim } from '../js/characters.js';
import { castOf, dueEvent, eventPage, WATCH_CHANCE } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { WATCH_SCENES } from '../js/watch_scenes.js';

const NEVER = () => 0.99;
const DONE = { island: 3, tag_find: 1, well: 1, shelf: 1, rematch: 1, favor: 1, lesson_jam: 1, bonfire: 3, duel: 1, whistle: 1, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, power: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, scorpion: 3, mud: 1, shield: 1, ride: 1, touji: 3 };
const { team: OWN } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const TEAM = [...OWN, createTeim('前田')];
const start = (scene = {}) => ({
  week: 50, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [],
  eventFlags: { isle_nightNextWeek: 999, ambushNextWeek: 999, aceNextWeek: 999, raiderNextWeek: 999, marcoNextWeek: 999, kiaiNextWeek: 999, taichoNextWeek: 999, shimazakiNextWeek: 999, radioNextWeek: 999, foodNextWeek: 999, findNextWeek: 999, leechNextWeek: 999, nicotineNextWeek: 999, akaiNextWeek: 999 },
  front: 'north', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
// rolls は順に、起きるか・どの話か
const meet = (state, step) => {
  const rolls = [0, (step + 0.5) / WATCH_SCENES.length];
  return closeMissionResult(state, () => rolls.shift() ?? 0.99);
};
const STEPS = WATCH_SCENES.map((_, step) => step);

test('北方にいるときだけ、7週目から確率どおりに、4週以上あけて何度でも起きる。同じ話は続かない', () => {
  assert.deepEqual(['north', 'west', 'south', 'curse'].map((front) => dueEvent(start({ front }), () => 0)), ['watch', null, null, null]);
  assert.deepEqual([6, 7].map((week) => dueEvent(start({ week }), () => 0)), [null, 'watch']);
  assert.deepEqual([WATCH_CHANCE - 0.01, WATCH_CHANCE].map((roll) => dueEvent(start(), () => roll)), ['watch', null]);
  const once = finish(meet(start(), 0));
  assert.deepEqual([53, 54].map((week) => dueEvent({ ...once, week }, () => 0)), [null, 'watch']);
  assert.notEqual(meet({ ...once, week: 54 }, 0).event.step, 0);
});

test('良い夜と悪い夜が4つずつあり、書いてあるとおりに増減する', () => {
  const results = STEPS.map((step) => finish(meet(start(), step))).map(({ stamina, morale, luck }) => [stamina - 50, morale - 50, luck - 5]);
  assert.deepEqual(results, [[10, 0, 0], [0, 5, 0], [5, 0, 1], [5, 5, 0], [-5, 0, 0], [-10, 0, 0], [-5, -3, 0], [0, -5, 0]]);
});

test('体力は1、士気は0より下がらない', () => {
  assert.equal(finish(meet(start({ stamina: 3 }), 5)).stamina, 1);
  assert.equal(finish(meet(start({ morale: 2 }), 7)).morale, 0);
});

test('テイムがいなければ、テイムの話は出ず、残りの良い夜と悪い夜は3つずつ', () => {
  const picked = STEPS.map((step) => {
    const rolls = [0, (step + 0.5) / STEPS.length];
    return closeMissionResult(start({ team: structuredClone(OWN) }), () => rolls.shift() ?? 0.99).event.step;
  });
  assert.deepEqual([...new Set(picked)], [0, 1, 2, 4, 5, 6]);
  assert.deepEqual(STEPS.filter((step) => castOf({ event: { id: 'watch', step } }).includes('teim')), [3, 7]);
});

test('平田とテイムは、はじめの3ページでは良い夜か悪い夜かわからない', () => {
  [[2, 4], [3, 7]].forEach(([good, bad]) => assert.deepEqual(WATCH_SCENES[good].pages.slice(0, 3), WATCH_SCENES[bad].pages.slice(0, 3)));
});

test('どの話も、話す人が画面にいて、飛ばしても同じ結果になる', () => {
  STEPS.forEach((step) => {
    const state = meet(start(), step);
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text);
      if (who) assert.ok(put[who] && put[who] !== 'off', `${step}: ${who}`);
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(meet(start(), step))), state);
  });
});
