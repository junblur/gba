import assert from 'node:assert/strict';
import test from 'node:test';
import { ACE_SCENES } from '../js/ace_scenes.js';
import { createTeim } from '../js/characters.js';
import { ACE, canPitchersMeet, dueEvent, DUEL, DUEL_FROM_WEEK, eventPage, PITCHERS_CHANCE, WHISTLE } from '../js/events.js';
import { createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';

const NEVER = () => 0.99;
const { team: OWN } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const TEAM = [...OWN, createTeim('前田')];
const DONE = { bonfire: 3, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, power: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, scorpion: 3, teim: 3, akai: 4, mud: 1, shield: 1, ride: 1 };
const start = (scene = {}) => ({
  week: 52, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 3, items: [],
  eventFlags: {}, eventCounts: DONE, front: 'south', screen: 'base', visitedFronts: ['south'], team: structuredClone(TEAM), ...scene,
});
const play = (id, step = 0, scene = {}) => ({ ...start(scene), screen: 'event', event: { id, step, page: 0 } });
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const CASES = [[DUEL, 0], [WHISTLE, 0], ...ACE_SCENES.map((_, step) => [ACE, step])];

test('決闘は、第1戦のあとに、テイムが入って4週以上たつと、1回だけ起きる', () => {
  const can = (scene) => canPitchersMeet(start(scene), DUEL);
  assert.deepEqual([DUEL_FROM_WEEK - 1, DUEL_FROM_WEEK].map((week) => can({ week })), [false, true]);
  [{ team: OWN }, { front: 'curse' }, { eventFlags: { teimNextWeek: 53 } }, { eventCounts: { ...DONE, duel: 1 } }]
    .forEach((scene) => assert.equal(can(scene), false));
  assert.deepEqual([PITCHERS_CHANCE - 0.01, PITCHERS_CHANCE].map((roll) => dueEvent(start(), () => roll)), [DUEL, null]);
});

test('決闘のあと4週あけて口笛、今日のエースは決闘を見た人だけに起きる', () => {
  assert.equal(canPitchersMeet(start(), WHISTLE), false);
  const { eventCounts, eventFlags } = finish(play(DUEL));
  assert.deepEqual([55, 56].map((week) => canPitchersMeet(start({ week, eventCounts, eventFlags }), WHISTLE)), [false, true]);
  // 何度でも起きる話のうち、今日のエースだけが選べるようにする
  const others = Object.fromEntries(['marco', 'kiai', 'food', 'find', 'leech', 'nicotine', 'shimazaki', 'radio', 'watch'].map((id) => [`${id}NextWeek`, 999]));
  const due = (counts) => dueEvent(start({ eventFlags: others, eventCounts: { ...DONE, ...counts } }), () => 0.05);
  assert.deepEqual([due({ duel: 1, whistle: 1 }), due({ duel: 0, whistle: 1 })], [ACE, DUEL]);
});

test('決闘で、泉水の制球とテイムの持久力が3ずつ上がる', () => {
  const stat = (team, id, key) => team.find((member) => member.id === id)[key];
  const { team } = finish(play(DUEL));
  assert.equal(stat(team, 'unique_pitcher', 'control') - stat(TEAM, 'unique_pitcher', 'control'), 3);
  assert.equal(stat(team, 'teim', 'staminaStat') - stat(TEAM, 'teim', 'staminaStat'), 3);
});

test('書いてあるとおりに増減する', () => {
  const results = CASES.slice(1).map(([id, step]) => finish(play(id, step)))
    .map(({ stamina, food, morale, luck }) => [stamina - 50, food - 50, morale - 50, luck - 5]);
  assert.deepEqual(results, [[0, 0, 5, 1], [0, 0, 5, 0], [0, 10, 0, 0], [10, 0, 0, 0], [0, -5, 0, 0], [-5, 0, 0, 0]]);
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
