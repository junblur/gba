import assert from 'node:assert/strict';
import test from 'node:test';
import { dueEvent, eventPage, rememberFirstMatch, TRADE_WEEKS } from '../js/events.js';
import { FEAST_SCENES } from '../js/feast_scenes.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';

const NEVER = () => 0.99;
const ALWAYS = () => 0;
const RESULTS = { win: { team: 3, enemy: 1 }, lose: { team: 0, enemy: 2 }, draw: { team: 1, enemy: 1 } };
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const atMatch = (scene = {}) => ({
  week: 16, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 2, items: [], front: 'south', screen: 'royal_match', visitedFronts: [],
  team: structuredClone(TEAM), eventFlags: { lastEventWeek: 16 }, eventCounts: { kuroda: 1, gaspar: 1, saeki: 1, bond: 1, washio: 3, smoke: 2, hayase: 1 }, ...scene,
});
const afterMatch = (score, scene) => ({ ...rememberFirstMatch(atMatch(scene), score), week: 17 });
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};

test('第1戦のすぐあとに、ほかの出来事より先に、1回だけ起きる', () => {
  const state = afterMatch(RESULTS.win);
  assert.equal(dueEvent(state, ALWAYS), 'feast');
  assert.notEqual(dueEvent({ ...state, week: 18 }, ALWAYS), 'feast');
  const done = finish(closeMissionResult(state, NEVER));
  assert.deepEqual([done.screen, done.stamina, done.eventCounts.feast], ['base', 60, 1]);
  assert.notEqual(dueEvent(done, ALWAYS), 'feast');
});

test('結果を残していない途中のセーブでは起きず、第1戦のほかの試合では結果を残さない', () => {
  assert.notEqual(dueEvent(atMatch({ week: 17 }), ALWAYS), 'feast');
  assert.equal(rememberFirstMatch(atMatch({ week: 40 }), RESULTS.win).eventFlags.firstMatch, undefined);
});

test('はじめのやりとりだけが、勝ち・負け・引き分けで変わる', () => {
  const talks = Object.entries(RESULTS).map(([result, score]) => {
    const state = closeMissionResult(afterMatch(score), NEVER);
    assert.equal(state.event.outcome, result);
    const lines = [];
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text && (!who || (put[who] && put[who] !== 'off')));
      lines.push(text);
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(closeMissionResult(afterMatch(score), NEVER))), state);
    return lines;
  });
  assert.equal(new Set(talks.map((lines) => lines.slice(1, 3).join())).size, FEAST_SCENES.length * 3);
  assert.equal(new Set(talks.map((lines) => [lines[0], ...lines.slice(3)].join())).size, 1);
});

test('そのあと、いつもどおり早瀬が着任する', () => {
  const done = finish(closeMissionResult(afterMatch(RESULTS.lose), NEVER));
  const joined = finish(closeMissionResult({ ...done, week: TRADE_WEEKS.from, screen: 'mission_result' }, NEVER));
  assert.ok(joined.team.some(({ id }) => id === 'hayase'));
});
