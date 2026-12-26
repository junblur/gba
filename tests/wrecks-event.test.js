import assert from 'node:assert/strict';
import test from 'node:test';
import { createWashio } from '../js/characters.js';
import { dueWrecks, eventPage, FLYING, NO_RIDE, openEvent, WRECK_COUNT, WRECKS_WEEKS } from '../js/events.js';
import { createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { FLYING_CHANCE } from '../js/wrecks_scenes.js';

const NEVER = () => 0.99;
const { team: OWN } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const TEAM = [...OWN, createWashio('前田')];
const start = (scene = {}) => ({
  week: 78, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 3, items: [],
  eventFlags: {}, eventCounts: {}, front: 'west', screen: 'base', visitedFronts: ['west'], team: structuredClone(TEAM), ...scene,
});
const play = (id, outcome) => ({ ...start(), screen: 'event', event: { id, step: 0, page: 0, ...(outcome && { outcome }) } });
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const CASES = [[WRECK_COUNT], [FLYING, 'hit'], [FLYING, 'miss'], [NO_RIDE]];

test('第3戦のあとの話を聞ける78週から、鷲尾が隊にいれば起きる', () => {
  assert.equal(WRECKS_WEEKS.from, 78);
  assert.deepEqual([77, 78, 195, 196].map((week) => dueWrecks(start({ week }))), [null, WRECK_COUNT, WRECK_COUNT, null]);
  assert.equal(dueWrecks(start({ team: OWN })), null);
  assert.equal(dueWrecks(start({ front: 'curse' })), null);
});

test('3つの話は、4週あけて順に1回ずつ起きる', () => {
  let state = start();
  const seen = [WRECK_COUNT, FLYING, NO_RIDE].map((id) => {
    const { week } = state;
    const isDue = dueWrecks(state) === id;
    const { eventCounts, eventFlags } = finish({ ...play(id, id === FLYING ? 'hit' : undefined), week, eventCounts: state.eventCounts, eventFlags: state.eventFlags });
    const isTooSoon = dueWrecks(start({ week: week + 3, eventCounts, eventFlags })) === null;
    state = start({ week: week + 4, eventCounts, eventFlags });
    return isDue && isTooSoon;
  });
  assert.deepEqual(seen, [true, true, true]);
  assert.equal(dueWrecks(state), null);
});

test('戦車が浮くかどうかは、始めに決まる', () => {
  const outcomes = [FLYING_CHANCE - 0.01, FLYING_CHANCE].map((roll) => openEvent(start(), FLYING, () => roll).event.outcome);
  assert.deepEqual(outcomes, ['hit', 'miss']);
});

test('書いてあるとおりに増減する', () => {
  const defenseOf = ({ team }) => team.find(({ id }) => id === 'washio').defense;
  const results = CASES.map(([id, outcome]) => finish(play(id, outcome)))
    .map((state) => [state.stamina - 50, state.morale - 50, state.luck - 5, defenseOf(state) - defenseOf(start())]);
  assert.deepEqual(results, [[0, 5, 0, 0], [0, 10, 1, 0], [-5, 5, 0, 0], [0, 5, 0, 4]]);
});

test('話す人が画面にいて、飛ばしても同じ結果になる', () => {
  CASES.forEach(([id, outcome]) => {
    const state = play(id, outcome);
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text);
      if (who) assert.ok(put[who] && put[who] !== 'off', `${id}: ${who}`);
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(play(id, outcome))), state);
  });
});
