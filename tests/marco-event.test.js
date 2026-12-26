import assert from 'node:assert/strict';
import test from 'node:test';
import { canMeetMarco, castOf, eventPage, MARCO, openEvent } from '../js/events.js';
import { createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { MARCO_SCENES } from '../js/marco_scenes.js';

const NEVER = () => 0.99;
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
// ほかの出来事が続けて起きないように、済みにしておく
const DONE = { kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, trade: 1, dash: 3, resolve: 1, manzai: 3, power: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, scorpion: 3, mud: 1, shield: 1, ride: 1 };
const GAGS = [1, 2, 3, 4, 5, 6];
const LAST = MARCO_SCENES.length - 1;
const start = (scene = {}) => ({
  week: 50, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [],
  eventFlags: {}, front: 'west', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const visit = (state, roll = 0) => finish(openEvent(state, MARCO, () => roll));
const playStep = (step, scene = {}) => {
  const state = start(scene);
  return { ...state, screen: 'event', event: { id: MARCO, step, page: 0 } };
};

test('20週目から、鬼哭島のほかで、4週以上あけて起きる', () => {
  assert.deepEqual([19, 20].map((week) => canMeetMarco(start({ week }))), [false, true]);
  assert.deepEqual(['north', 'west', 'south', 'curse'].map((front) => canMeetMarco(start({ front }))), [true, true, true, false]);
  const once = visit(start());
  assert.deepEqual([53, 54].map((week) => canMeetMarco({ ...once, week })), [false, true]);
});

test('初対面から始まり、違う話を3つ見たあとに最終回になり、そのあとは来ない', () => {
  [0, 0.5, 0.99].forEach((roll) => {
    let state = start();
    const seen = [];
    while (canMeetMarco(state)) {
      openEvent(state, MARCO, () => roll);
      seen.push(state.event.step);
      state = { ...finish(state), week: state.week + 4 };
    }
    assert.equal(seen.length, 5);
    assert.deepEqual([seen[0], seen[4]], [0, LAST]);
    assert.equal(new Set(seen).size, 5);
    assert.ok(seen.slice(1, 4).every((step) => GAGS.includes(step)));
  });
});

test('良い話と悪い話が3つずつあり、書いてあるとおりに増減する', () => {
  const results = MARCO_SCENES.map((_, step) => finish(playStep(step)))
    .map(({ food, stamina, morale, luck }) => [food - 50, stamina - 50, morale - 50, luck - 5]);
  assert.deepEqual(results, [[0, 0, 5, 0], [10, 0, 0, 0], [0, 0, 0, 1], [0, 10, 0, 0], [0, -5, 0, 0], [-5, 0, 0, 0], [0, 0, -5, 0], [0, 10, 0, 1]]);
});

test('くり返す話は、出だしが同じで、良い話か悪い話かわからない', () => {
  GAGS.forEach((step) => assert.deepEqual(MARCO_SCENES[step].pages.slice(0, 2), MARCO_SCENES[1].pages.slice(0, 2)));
});

test('出てくる隊員がいない話は選ばない', () => {
  const state = start({ eventCounts: { ...DONE, marco: 1 }, team: TEAM.filter(({ id }) => id !== 'gaspar') });
  const picked = [0, 0.2, 0.4, 0.6, 0.8, 0.99].map((roll) => openEvent({ ...state }, MARCO, () => roll).event.step);
  assert.ok(picked.every((step) => !castOf({ event: { id: MARCO, step } }).includes('gaspar')));
});

test('マルコの「です」は、いつも「デース」と書く', () => {
  const words = MARCO_SCENES.flatMap(({ pages }) => pages).filter(({ who }) => who === MARCO).map(({ text }) => text.replace(/<[^>]+>/g, ''));
  assert.ok(words.length > 0);
  words.forEach((text) => assert.doesNotMatch(text, /です|デス/));
});

test('どの話も、話す人が画面にいて、飛ばしても同じ結果になる', () => {
  MARCO_SCENES.forEach((_, step) => {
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
