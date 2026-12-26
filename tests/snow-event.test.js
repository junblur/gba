import assert from 'node:assert/strict';
import test from 'node:test';
import { castOf, dueEvent, eventPage, MARCH_WEEKS, rememberMatch } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { TALK_VERSIONS } from '../js/talk_versions.js';
import { renderEventScreen } from '../js/ui.js';

const NEVER = () => 0.99;
const ALWAYS = () => 0;
const MATCH_WEEK = ROYAL_MATCH_SCHEDULE[1].week;
const RESULTS = { win: { team: 3, enemy: 1 }, lose: { team: 0, enemy: 2 }, draw: { team: 1, enemy: 1 } };
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: MATCH_WEEK, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 2, items: [], front: 'south', screen: 'mission_result', visitedFronts: [],
  team: structuredClone(TEAM), eventFlags: { lastEventWeek: MATCH_WEEK }, eventCounts: { island: 3, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, washio: 3, smoke: 2, hayase: 1, trade: 1 }, ...scene,
});
const afterMatch = (score) => ({ ...rememberMatch(start({ screen: 'royal_match' }), score), week: MATCH_WEEK + 1 });
// 最後まで見て、出たせりふを返す。話す人は、必ず画面にいる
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

test('第2戦の直前に必ず1回起き、士気が5上がって試合になる', () => {
  const state = closeMissionResult(start(), NEVER); // 同じ週にほかの出来事があっても起きる
  assert.equal(state.event.id, 'snow');
  readAll(state);
  assert.deepEqual([state.screen, state.morale, state.eventCounts.snow], ['match_intro', 55, 1]);
  assert.equal(dueEvent(state, NEVER), null);
  [MATCH_WEEK - 1, MATCH_WEEK + 1].forEach((week) => assert.notEqual(dueEvent(start({ week }), ALWAYS), 'snow'));
});

test('第2戦のすぐあとに、ほかの出来事より先に1回だけ起き、ツキが1上がる', () => {
  const state = closeMissionResult(afterMatch(RESULTS.win), ALWAYS);
  assert.equal(state.event.id, 'thaw');
  readAll(state);
  assert.deepEqual([state.screen, state.luck, state.eventCounts.thaw], ['base', 6, 1]);
  assert.notEqual(dueEvent(state, ALWAYS), 'thaw');
  assert.notEqual(dueEvent(start({ week: MATCH_WEEK + 1 }), ALWAYS), 'thaw'); // 結果を残していない途中のセーブ
});

test('試合後は、はじめのやりとりだけが結果で変わり、飛ばしても同じ結果になる', () => {
  const talks = Object.entries(RESULTS).map(([result, score]) => {
    const state = closeMissionResult(afterMatch(score), NEVER);
    assert.equal(state.event.outcome, result);
    const lines = readAll(state);
    const skipped = skipTalk(closeMissionResult(afterMatch(score), NEVER));
    readAll(skipped);
    assert.deepEqual(skipped, state);
    return lines;
  });
  assert.equal(new Set(talks.map((lines) => lines.slice(2, 4).join())).size, 3);
  assert.equal(new Set(talks.map((lines) => [...lines.slice(0, 2), ...lines.slice(4)].join())).size, 1);
});

test('景色はいつも北方で、出てくる全員の立ち絵がある', () => {
  [closeMissionResult(start({ front: 'south' }), NEVER), closeMissionResult(afterMatch(RESULTS.win), NEVER)].forEach((state) => {
    const html = renderEventScreen(state);
    assert.match(html, /tk-stage stage-north/);
    assert.match(html, /img\/talk\/yukimura\.png/);
    castOf(state).forEach((id) => assert.ok(TALK_VERSIONS[id], id));
  });
});

const atMarch = (scene) => start({ week: MARCH_WEEKS.from, tourWeeksLeft: 0, eventFlags: {}, ...scene });

test('36週に転戦命令が必ず届き、どこにいても北方で第2戦までの4週間をすごす', () => {
  ['south', 'west', 'north', 'curse'].forEach((front) => {
    const state = closeMissionResult(atMarch({ front }), NEVER);
    assert.equal(state.event.id, 'march');
    readAll(state);
    assert.deepEqual([state.screen, state.front, state.tourWeeksLeft, state.stamina], ['base', 'north', MATCH_WEEK - MARCH_WEEKS.from, 80]);
    assert.ok(state.visitedFronts.includes('north'));
    assert.notEqual(dueEvent({ ...state, week: 37 }, NEVER), 'march');
  });
});

test('命令は、同じ週にほかの出来事があっても届き、途中のセーブでも試合の週に合わせる。試合のあとは帰還する', () => {
  assert.equal(dueEvent(atMarch({ eventFlags: { lastEventWeek: MARCH_WEEKS.from } }), NEVER), 'march');
  const late = closeMissionResult(atMarch({ week: MARCH_WEEKS.to }), NEVER);
  readAll(late);
  assert.equal(late.tourWeeksLeft, 1);
  [MARCH_WEEKS.from - 1, MARCH_WEEKS.to + 1].forEach((week) => assert.notEqual(dueEvent(atMarch({ week }), NEVER), 'march'));
  const home = closeMissionResult({ ...afterMatch(RESULTS.win), front: 'north', tourWeeksLeft: 0 }, NEVER);
  readAll(home);
  assert.equal(home.screen, 'command');
});

test('北方の会話だけに、雪と白い息が出る', () => {
  const cold = renderEventScreen(closeMissionResult(start(), NEVER));
  assert.equal(cold.match(/class="tk-snow/g).length, 2);
  assert.equal(cold.match(/class="tk-breath"/g).length, cold.match(/class="tk-actor"/g).length);
  const depot = renderEventScreen(closeMissionResult(atMarch(), NEVER)); // 転戦命令は補給基地
  assert.doesNotMatch(depot, /tk-snow|tk-breath/);
});
