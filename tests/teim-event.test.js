import assert from 'node:assert/strict';
import test from 'node:test';
import { battingBonus, pitchingBonus } from '../js/match_abilities.js';
import { createTeim } from '../js/characters.js';
import { eventPage, isTeimDue, openEvent, TEIM_CHANCE } from '../js/events.js';
import { createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { autoLineup, canPitch } from '../js/lineup.js';
import { lookOf } from '../js/player_looks.js';
import { TEIM_SCENES } from '../js/teim_scenes.js';

const NEVER = () => 0.99;
const DONE = { washio: 3, trade: 1, dash: 3 };
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: 50, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [], eventFlags: {},
  front: 'west', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};

test('テイムには、7週目から西方でだけ、確率どおりに会う', () => {
  assert.deepEqual([6, 7].map((week) => isTeimDue(start({ week }), () => 0)), [false, true]);
  assert.deepEqual(['west', 'south', 'north', 'curse'].map((front) => isTeimDue(start({ front }), () => 0)), [true, false, false, false]);
  assert.deepEqual([TEIM_CHANCE - 0.01, TEIM_CHANCE].map((roll) => isTeimDue(start(), () => roll)), [true, false]);
});

test('4週以上あけて3回会うと部隊に入り、もう起きない', () => {
  let state = start();
  [50, 54, 58].forEach((week, met) => {
    state.week = week;
    assert.equal(state.team.some(({ id }) => id === 'teim'), false);
    finish(openEvent(state, 'teim', NEVER));
    assert.equal(state.eventCounts.teim, met + 1);
    assert.equal(isTeimDue({ ...state, week: week + 3 }, () => 0), false);
    assert.equal(isTeimDue({ ...state, week: week + 4 }, () => 0), met < 2);
  });
  assert.deepEqual([state.food, state.luck], [60, 6]);
  assert.equal(state.team.filter(({ id }) => id === 'teim').length, 1);
});

test('話す人がいつも画面にいて、文は2行に収まり、飛ばしても同じ結果になる', () => {
  TEIM_SCENES.forEach((_, step) => {
    const open = () => openEvent(start({ eventCounts: { ...DONE, teim: step } }), 'teim', NEVER);
    const state = open();
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(!who || (put[who] && put[who] !== 'off'), text);
      assert.ok([...text.replace(/<[^>]+>/g, '')].length <= 34, text);
      nextEventPage(state, NEVER);
    }
    const skipped = open();
    skipTalk(skipped);
    assert.deepEqual(finish(skipped), state);
  });
});

test('本職は投手で、二塁も守れる。打撃の力も持つ', () => {
  const teim = createTeim('前田');
  assert.deepEqual([teim.pos, teim.subPos, teim.speedKmh, teim.breakingBalls], ['投', ['二', '外'], 144, [{ name: 'シュート', lv: 4 }]]);
  assert.ok(canPitch(teim) && teim.meet && teim.power);
  const { positions } = autoLineup([...structuredClone(TEAM), teim]);
  assert.equal(positions.teim, '投');
  assert.equal(createTeim('テイム').name, 'テイム西');
});

test('早撃チは、1〜2回の打席と、登板してから3人目までに効く', () => {
  const teim = createTeim('前田');
  const bat = (inning) => battingBonus({ team: [teim], batter: teim, pitcher: null, scene: { inning, lead: 0, outs: 0 } });
  assert.deepEqual([1, 2, 3].map((inning) => bat(inning).bonus.meet), [10, 10, 0]);
  const pitch = (facedCount) => pitchingBonus({ team: [teim], pitcher: teim, scene: { inning: 8, facedCount } });
  assert.deepEqual([0, 2, 3].map((count) => pitch(count).bonus.enemyMeet ?? 0), [-10, -10, 0]);
  assert.deepEqual(pitch(0).labels, ['早撃チ']);
});

test('専用の絵がつながるまで、ほかの隊員の絵を借りない', () => {
  assert.ok(['own', 'teim'].includes(lookOf('teim')));
});
