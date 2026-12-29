import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceEvent, dueEvent, dueFinal, eventPage, openEvent, rememberMatch, RELEASE_WEEKS, skipToReward } from '../js/events.js';
import { closeCitation, closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage } from '../js/flow.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { TALK_VERSIONS } from '../js/talk_versions.js';

const NEVER = () => 0.99;
const MATCH_WEEK = ROYAL_MATCH_SCHEDULE[5].week;
const IS_DRAWN = ['shishidou', 'amagi'].every((id) => TALK_VERSIONS[id]);
const RESULTS = { win: { team: 3, enemy: 1 }, lose: { team: 0, enemy: 2 }, draw: { team: 1, enemy: 1 } };
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: MATCH_WEEK, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 0, items: [], front: 'south', screen: 'mission_result', visitedFronts: [],
  team: structuredClone(TEAM), eventFlags: { lastEventWeek: MATCH_WEEK }, eventCounts: { washio: 3 }, ...scene,
});
const afterMatch = (score) => ({ ...rememberMatch(start(), score), week: MATCH_WEEK + 1 });
// 起きるはずの話を開いて、最後まで読む
const readAll = (state) => {
  const lines = [];
  openEvent(state, dueFinal(state), NEVER);
  let isDone = false;
  while (!isDone) {
    const { who, text, put } = eventPage(state);
    assert.ok(text && (!who || (put[who] && put[who] !== 'off')), text);
    lines.push(text);
    isDone = advanceEvent(state);
  }
  return lines;
};

test('最後の命令は、196週から試合の前まで1回だけ。戦線は移らない', () => {
  const at = (week) => dueFinal(start({ week }));
  assert.deepEqual([RELEASE_WEEKS.from - 1, RELEASE_WEEKS.from, RELEASE_WEEKS.to].map(at), [null, 'release', 'release']);
  const state = start({ week: RELEASE_WEEKS.from, front: 'west', tourWeeksLeft: 4 });
  assert.match(readAll(state).join(), /任を解く.*全員で/);
  assert.deepEqual([state.front, state.tourWeeksLeft, state.morale, dueFinal(state)], ['west', 4, 55, null]);
});

test('最終戦の直前に1回だけ起き、選抜隊の秘密はまだ明かさない', () => {
  const state = start();
  assert.equal(dueFinal(state), 'muster');
  const talk = readAll(state).join();
  assert.match(talk, /背嚢/);
  assert.doesNotMatch(talk, /最後の一人/);
  assert.deepEqual([state.morale, dueFinal(state)], [55, null]);
});

test('最終戦のすぐあとは、はじめのやりとりだけが結果で変わり、必ず全員の点呼で終わる', () => {
  const talks = Object.values(RESULTS).map((score) => readAll(afterMatch(score)));
  assert.equal(new Set(talks.map((lines) => lines.slice(1, 3).join())).size, 3);
  assert.equal(new Set(talks.map((lines) => [lines[0], ...lines.slice(3)].join())).size, 1);
  assert.match(talks[0].join(), /最後の一人.*全員、いるか.*全員、いる<.*帰ろう/);
  assert.equal(dueFinal(start({ week: MATCH_WEEK + 1 })), null); // 結果を残していない途中のセーブ
});

test('点呼の話が終わるか、飛ばすと、金糸勲章の勲記を見せて、終幕へ進む', () => {
  const state = afterMatch(RESULTS.lose);
  openEvent(state, 'rollcall', NEVER);
  skipToReward(state);
  nextEventPage(state, NEVER);
  assert.deepEqual([state.screen, state.event], ['medal', null]);
  assert.equal(closeCitation(state, NEVER).screen, 'ending');
});

test('200週のあとは、点呼のほかの出来事は起きない。立ち絵ができるまでは、すぐ終幕になる', () => {
  const state = closeMissionResult(afterMatch(RESULTS.win), () => 0);
  assert.equal(state.screen, IS_DRAWN ? 'event' : 'ending');
  assert.equal(closeMissionResult(start({ week: MATCH_WEEK + 1 }), () => 0).screen, 'ending');
  assert.equal(dueEvent(start(), NEVER), IS_DRAWN ? 'muster' : null);
});
