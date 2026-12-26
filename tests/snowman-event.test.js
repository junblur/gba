import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { dueEvent, eventPage, isSnowmanDue } from '../js/events.js';
import { createHeroAndTeam, ensureNineMembers, nextEventPage } from '../js/flow.js';
import { battingBonus, pitchingBonus } from '../js/match_abilities.js';
import { SNOWMAN_SCENES } from '../js/snowman_scenes.js';
import { renderEventScreen } from '../js/ui.js';

const NEVER = () => 0.99;
const DONE = { island: 3, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, trade: 1, dash: 3, resolve: 1, manzai: 3, march: 1, snow: 1, thaw: 1, pair: 3 };
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: 42, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [], eventFlags: {},
  front: 'north', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const watch = (step) => {
  const state = start({ screen: 'event', event: { id: 'snowman', step, page: 0 } });
  const pages = [];
  while (state.screen === 'event') {
    pages.push(eventPage(state));
    assert.doesNotMatch(renderEventScreen(state), /undefined|NaN/);
    nextEventPage(state, NEVER);
  }
  return { pages, state };
};

test('第2戦のあとの話を見てから、北方にいるときだけ起きる', () => {
  assert.equal(dueEvent(start(), NEVER), 'snowman');
  assert.deepEqual(['west', 'south', 'curse'].map((front) => isSnowmanDue(start({ front }))), [false, false, false]);
  assert.equal(isSnowmanDue(start({ eventCounts: { ...DONE, thaw: 0 } })), false);
  assert.equal(isSnowmanDue(start({ team: TEAM.filter(({ id }) => id !== 'kuroda') })), false);
});

test('4週以上あけて1回ずつ進み、3回で終わる', () => {
  [0, 1, 2].forEach((step) => {
    const { state } = watch(step);
    assert.equal(state.eventCounts.snowman, step + 1);
    assert.deepEqual([45, 46].map((week) => isSnowmanDue({ ...state, week })), [false, step < 2]);
  });
});

test('話す人は画面の中にいて、雪をかぶった雪村は、名乗るまで名前が出ない', () => {
  SNOWMAN_SCENES.forEach((_, step) => watch(step).pages.forEach(({ who, text, put, looks }) => {
    assert.ok(text && (!who || (put[who] && put[who] !== 'off')));
    assert.ok(who !== 'yukimura' || looks.yukimura !== 'snowman_yuki');
  }));
});

test('士気、経験点と体力、最後に主人公の「雪中不動」がもらえる', () => {
  const [first, second, third] = [0, 1, 2].map((step) => watch(step).state);
  assert.deepEqual([first.morale, second.stamina, second.points], [55, 45, 10]);
  assert.deepEqual(third.team.filter(({ abilities = [] }) => abilities.some(({ id }) => id === 'secchu')).map(({ id }) => id), ['hero']);
});

test('「雪中不動」は、打席と登板中だけ、四球の確率を変える', () => {
  const plain = { name: '前田', pos: '投', abilities: [] };
  const calm = { ...plain, abilities: [ABILITY_DEFS.secchu] };
  const other = { name: '平田', pos: '二', abilities: [] };
  const scene = { inning: 4, outs: 0, lead: 0, facedCount: 5 };
  const batting = (batter) => battingBonus({ team: [calm, other], batter, pitcher: other, scene }).bonus.walkDrawn ?? 0;
  const pitching = (pitcher) => pitchingBonus({ team: [calm, other], pitcher, scene }).bonus.walkGiven ?? 0;
  assert.deepEqual([batting(calm), batting(other)], [0.05, 0]);
  assert.deepEqual([pitching(calm), pitching(other)], [-0.03, 0]);
});
