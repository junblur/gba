import assert from 'node:assert/strict';
import test from 'node:test';
import { castOf, dueEvent, eventPage, rememberMatch } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { TALK_VERSIONS } from '../js/talk_versions.js';
import { renderEventScreen } from '../js/ui.js';

const NEVER = () => 0.99;
const ALWAYS = () => 0;
const MATCH_WEEK = 76;
const RESULTS = { win: { team: 3, enemy: 1 }, lose: { team: 0, enemy: 2 }, draw: { team: 1, enemy: 1 } };
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: MATCH_WEEK, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 2, items: [], front: 'west', screen: 'mission_result', visitedFronts: [],
  team: structuredClone(TEAM), eventFlags: { lastEventWeek: MATCH_WEEK }, eventCounts: { washio: 3, hayase: 1 }, ...scene,
});
const afterMatch = (score, tank = 0) => ({
  ...rememberMatch(start({ screen: 'royal_match', eventCounts: { washio: 3, hayase: 1, tank } }), score), week: MATCH_WEEK + 1,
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

test('第3戦の直前に必ず1回起き、士気が5上がって試合になる', () => {
  const state = closeMissionResult(start(), NEVER); // 同じ週にほかの出来事があっても起きる
  assert.equal(state.event.id, 'roast');
  assert.match(readAll(state).join(), /戦車を七台も捨てた男/);
  assert.deepEqual([state.screen, state.morale, state.eventCounts.roast], ['match_intro', 55, 1]);
  assert.equal(dueEvent(state, NEVER), null);
  [MATCH_WEEK - 1, MATCH_WEEK + 1].forEach((week) => assert.notEqual(dueEvent(start({ week }), ALWAYS), 'roast'));
});

test('第3戦のすぐあとに、ほかの出来事より先に1回だけ起きる', () => {
  const state = closeMissionResult(afterMatch(RESULTS.win), ALWAYS);
  assert.equal(state.event.id, 'truth');
  assert.match(readAll(state).join(), /死なせた部下、零/);
  assert.deepEqual([state.screen, state.luck, state.eventCounts.truth], ['base', 6, 1]);
  assert.notEqual(dueEvent(state, ALWAYS), 'truth');
  assert.notEqual(dueEvent(start({ week: MATCH_WEEK + 1 }), ALWAYS), 'truth'); // 結果を残していない途中のセーブ
});

test('試合後は、はじめのやりとりだけが結果で変わる', () => {
  const talks = Object.values(RESULTS).map((score) => readAll(closeMissionResult(afterMatch(score), NEVER)));
  assert.equal(new Set(talks.map((lines) => lines.slice(1, 3).join())).size, 3);
  assert.equal(new Set(talks.map((lines) => [lines[0], ...lines.slice(3)].join())).size, 1);
});

test('最初の3台とも見た人だけ、轟のひとことが付いて、ツキが2上がる。飛ばしても同じ', () => {
  Object.values(RESULTS).forEach((score) => [0, 2, 3].forEach((tank) => {
    const state = closeMissionResult(afterMatch(score, tank), NEVER);
    const isWitness = /最初の三台/.test(readAll(state).join());
    assert.equal(isWitness, tank === 3);
    assert.equal(state.luck, isWitness ? 7 : 6);
    const skipped = skipTalk(closeMissionResult(afterMatch(score, tank), NEVER));
    readAll(skipped);
    assert.deepEqual(skipped, state);
  }));
});

test('景色はいつも西方で、出てくる全員の立ち絵がある', () => {
  [closeMissionResult(start({ front: 'south' }), NEVER), closeMissionResult(afterMatch(RESULTS.lose), NEVER)].forEach((state) => {
    const html = renderEventScreen(state);
    assert.match(html, /tk-stage stage-west/);
    assert.match(html, /img\/talk\/kitou\.png/);
    castOf(state).forEach((id) => assert.ok(TALK_VERSIONS[id], id));
  });
});
