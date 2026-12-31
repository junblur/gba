import assert from 'node:assert/strict';
import test from 'node:test';
import { CARGO_WEEKS, castOf, dueEvent, eventPage, rememberMatch } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { TALK_VERSIONS } from '../js/talk_versions.js';
import { renderEventScreen } from '../js/ui.js';

const NEVER = () => 0.99;
const MATCH_WEEK = ROYAL_MATCH_SCHEDULE[0].week;
const FRONTS = ['north', 'west', 'south', 'curse'];
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: CARGO_WEEKS.from, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 0, items: [], front: 'north', screen: 'mission_result', visitedFronts: ['north'],
  team: structuredClone(TEAM), eventFlags: {}, eventCounts: { island: 3, well: 1, shelf: 1, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, washio: 3, smoke: 2, taicho_meet: 1 }, ...scene,
});
const readAll = (state) => {
  const lines = [];
  while (state.screen === 'event') {
    const { who, text, put } = eventPage(state);
    assert.ok(text && (!who || (put[who] && put[who] !== 'off')));
    lines.push(text);
    nextEventPage(state, NEVER);
  }
  return lines;
};

test('12週に転戦命令が必ず届き、どこにいても南方で第1戦までの4週間をすごす', () => {
  FRONTS.forEach((front) => {
    const state = closeMissionResult(start({ front }), NEVER);
    assert.equal(state.event.id, 'cargo');
    castOf(state).forEach((id) => assert.ok(TALK_VERSIONS[id], id));
    readAll(state);
    assert.deepEqual([state.screen, state.front, state.tourWeeksLeft, state.stamina], ['base', 'south', MATCH_WEEK - CARGO_WEEKS.from, 80]);
    assert.ok(state.visitedFronts.includes('south'));
    assert.equal(dueEvent({ ...state, week: 13 }, NEVER), null);
  });
});

test('命令は、鷲尾が仲間になる話のすぐあとに続けて届く。飛ばしても同じ結果になる', () => {
  const state = closeMissionResult(start({ eventCounts: { ...start().eventCounts, washio: 2 } }), NEVER);
  assert.equal(state.event.id, 'washio');
  while (state.event?.id === 'washio') nextEventPage(state, NEVER);
  assert.equal(state.event?.id, 'cargo');

  const [read, skipped] = [closeMissionResult(start(), NEVER), skipTalk(closeMissionResult(start(), NEVER))];
  readAll(read);
  readAll(skipped);
  assert.deepEqual(skipped, read);
});

test('途中のセーブでも、15週までなら届き、残りは試合の週に合わせる', () => {
  const late = closeMissionResult(start({ week: CARGO_WEEKS.to, tourWeeksLeft: 1 }), NEVER);
  assert.equal(late.event.id, 'cargo');
  readAll(late);
  assert.equal(late.tourWeeksLeft, 1);
  [CARGO_WEEKS.from - 1, MATCH_WEEK].forEach((week) => assert.notEqual(dueEvent(start({ week }), NEVER), 'cargo'));
});

test('第1戦の前後の会話は、いつも南方の景色。注文書の「球とバット」に、早瀬が答える', () => {
  const before = closeMissionResult(start({ week: MATCH_WEEK, front: 'curse' }), NEVER);
  assert.equal(before.event.id, 'hayase');
  assert.match(renderEventScreen(before), /tk-stage stage-south/);
  assert.match(readAll(before).join(), /小さく書いた/);
  const after = closeMissionResult({ ...rememberMatch(start({ week: MATCH_WEEK, front: 'curse' }), { team: 2, enemy: 1 }), week: MATCH_WEEK + 1 }, NEVER);
  assert.equal(after.event.id, 'feast');
  assert.match(renderEventScreen(after), /tk-stage stage-south/);
});
