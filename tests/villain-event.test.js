import assert from 'node:assert/strict';
import test from 'node:test';
import { createTeim } from '../js/characters.js';
import { dueEvent, dueVillain, eventPage, FAVOR, RAIDER, RAIDER_CHANCE, REMATCH } from '../js/events.js';
import { createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { RAIDER_SCENES } from '../js/villain_scenes.js';

const NEVER = () => 0.99;
const { team: OWN } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const TEAM = [...OWN, createTeim('前田')];
const DONE = { kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, power: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, scorpion: 3, teim: 3, akai: 4, mud: 1, shield: 1, ride: 1, duel: 1, whistle: 1 };
const start = (scene = {}) => ({
  week: 52, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 3, items: [],
  eventFlags: {}, eventCounts: DONE, front: 'west', screen: 'base', visitedFronts: ['west'], team: structuredClone(TEAM), ...scene,
});
const play = (id, step = 0) => ({ ...start(), screen: 'event', event: { id, step, page: 0 } });
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const CASES = [[REMATCH, 0], [FAVOR, 0], ...RAIDER_SCENES.map((_, step) => [RAIDER, step])];

test('約束の一球は、果たし状を3回見た人だけに、西方で4週あけて必ず起きる', () => {
  const can = (scene) => dueVillain(start(scene));
  assert.equal(dueEvent(start(), NEVER), REMATCH);
  assert.deepEqual([51, 52].map((week) => can({ week, eventFlags: { scorpionNextWeek: 52 } })), [null, REMATCH]);
  [{ front: 'south' }, { eventCounts: { ...DONE, scorpion: 2 } }, { team: OWN }].forEach((scene) => assert.equal(can(scene), null));
});

test('悪党の頼みごとは、約束の一球から4週あけて起き、どちらも1回だけ', () => {
  const { eventCounts, eventFlags } = finish(play(REMATCH));
  assert.deepEqual([55, 56].map((week) => dueVillain(start({ week, eventCounts, eventFlags }))), [null, FAVOR]);
  assert.equal(dueVillain(start({ week: 90, eventCounts: { ...eventCounts, favor: 1 }, eventFlags })), null);
});

test('黒サソリ参上は、果たし状が届いたあと、西方で確率どおりに何度でも起きる', () => {
  // 先に選ばれる、ほかのくり返しの話を止める
  const others = Object.fromEntries(['food', 'find', 'leech', 'nicotine', 'marco', 'kiai', 'ace'].map((id) => [`${id}NextWeek`, 999]));
  const due = (scene, roll) => dueEvent(start({ eventFlags: others, eventCounts: { ...DONE, rematch: 1, favor: 1, lesson_jam: 1 }, ...scene }), () => roll);
  assert.deepEqual([due({}, RAIDER_CHANCE - 0.01), due({}, RAIDER_CHANCE)], [RAIDER, null]);
  assert.notEqual(due({ front: 'south' }, 0), RAIDER);
  assert.notEqual(due({ eventCounts: { ...DONE, scorpion: 0 } }, 0), RAIDER);
});

test('黒サソリ参上では、影だけを見せ、黒サソリは話さない。出だしの3ページはいつも同じ', () => {
  RAIDER_SCENES.forEach(({ pages }) => {
    assert.ok(pages.every(({ who }) => who !== 'scorpion'));
    pages.filter(({ put }) => put?.scorpion === 'far').forEach(({ looks }) => assert.equal(looks.scorpion, 'scorpion_shadow'));
  });
  assert.equal(new Set(RAIDER_SCENES.map(({ pages }) => JSON.stringify(pages.slice(0, 3)))).size, 1);
});

test('書いてあるとおりに増減する', () => {
  const results = CASES.map(([id, step]) => finish(play(id, step)))
    .map(({ stamina, food, morale, luck, points }) => [stamina - 50, food - 50, morale - 50, luck - 5, points]);
  assert.deepEqual(results, [[0, 0, 0, 0, 20], [0, 0, 5, 1, 0], [0, 0, 5, 0, 0], [0, -5, 0, 0, 0], [0, 10, 0, 0, 0], [-5, 0, 0, 0, 0], [0, 0, 0, 1, 0]]);
});

test('話す人が画面にいて、飛ばしても同じ結果になる', () => {
  CASES.forEach(([id, step]) => {
    const state = play(id, step);
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text);
      if (who) assert.ok(put[who] && put[who] !== 'off', `${id} ${step}: ${who}`);
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(play(id, step))), state);
  });
});
