import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceEvent, castOf, dueEvent, dueGuard, eventPage, INVITE_WEEKS, MIKAGE, openEvent, rememberMatch, skipToReward } from '../js/events.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { TALK_VERSIONS } from '../js/talk_versions.js';
import { renderEventScreen } from '../js/ui.js';
import { isSameTalk } from '../js/ui_event.js';

const NEVER = () => 0.99;
const MATCH_WEEK = ROYAL_MATCH_SCHEDULE[3].week;
const RESULTS = { win: { team: 3, enemy: 1 }, lose: { team: 0, enemy: 2 }, draw: { team: 1, enemy: 1 } };
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: MATCH_WEEK, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [], front: 'south', screen: 'mission_result', visitedFronts: [],
  team: structuredClone(TEAM), eventFlags: { lastEventWeek: MATCH_WEEK }, eventCounts: { washio: 3 }, ...scene,
});
const afterMatch = (score) => ({ ...rememberMatch(start(), score), week: MATCH_WEEK + 1 });
// 起きるはずの話を開いて、最後まで読む
const readAll = (state) => {
  const lines = [];
  openEvent(state, dueGuard(state), NEVER);
  let isDone = false;
  while (!isDone) {
    const { who, text, put } = eventPage(state);
    assert.ok(text && (!who || (put[who] && put[who] !== 'off')), text);
    lines.push(text);
    isDone = advanceEvent(state);
  }
  return lines;
};

test('招待状は、100週から試合の前まで、どの戦線でも1回だけ届く', () => {
  const at = (week, scene) => dueGuard(start({ week, ...scene }));
  assert.deepEqual([99, INVITE_WEEKS.from, INVITE_WEEKS.to].map((week) => at(week)), [null, 'invite', 'invite']);
  ['north', 'west', 'south', 'curse'].forEach((front) => assert.equal(at(INVITE_WEEKS.from, { front }), 'invite'));
  const state = start({ week: INVITE_WEEKS.from });
  assert.match(readAll(state).join(), /白い封筒/);
  assert.deepEqual([state.morale, state.front, state.tourWeeksLeft, dueGuard(state)], [55, 'south', 4, null]);
});

test('第4戦の直前に1回だけ起き、御影が握手を断る', () => {
  const state = start();
  assert.equal(dueGuard(state), 'glove');
  assert.match(readAll(state).join(), /握らなかった/);
  assert.deepEqual([state.morale, dueGuard(state)], [55, null]);
});

test('第4戦のすぐあとに1回だけ起き、手袋を外す。結果を残していないセーブでは起きない', () => {
  const state = afterMatch(RESULTS.win);
  assert.equal(dueGuard(state), 'bare');
  assert.match(readAll(state).join(), /白木の箱.*手袋を外した/);
  assert.deepEqual([state.luck, dueGuard(state)], [6, null]);
  assert.equal(dueGuard(start({ week: MATCH_WEEK + 1 })), null);
});

test('試合後は、はじめのやりとりだけが結果で変わり、飛ばしてももらえるものは同じ', () => {
  const talks = Object.values(RESULTS).map((score) => readAll(afterMatch(score)));
  assert.equal(new Set(talks.map((lines) => lines.slice(1, 3).join())).size, 3);
  assert.equal(new Set(talks.map((lines) => [lines[0], ...lines.slice(3)].join())).size, 1);
  const skipped = skipToReward(openEvent(afterMatch(RESULTS.lose), 'bare', NEVER));
  assert.ok(advanceEvent(skipped));
  assert.equal(skipped.luck, 6);
});

test('手袋を外したページから、御影の絵が素手に替わる', () => {
  const state = openEvent(afterMatch(RESULTS.win), 'bare', NEVER);
  assert.match(renderEventScreen(state), /mikage_bare\.png\?v=\w+/);
  assert.ok(TALK_VERSIONS.mikage_bare);
  let isOff = false;
  let isDone = false;
  while (!isDone) {
    const { text, looks } = eventPage(state);
    isOff ||= text.includes('手袋を外した');
    assert.equal(looks[MIKAGE], isOff ? 'mikage_bare' : undefined);
    isDone = advanceEvent(state);
  }
  assert.ok(isOff);
});

test('会話の景色は司令本部で、御影の絵があるときだけ起きる', () => {
  [start(), afterMatch(RESULTS.draw)].forEach((state) => {
    const id = dueGuard(state);
    const isDrawn = Object.hasOwn(TALK_VERSIONS, MIKAGE);
    assert.equal(dueEvent(state, NEVER) === id, isDrawn);
    openEvent(state, id, NEVER);
    assert.match(renderEventScreen(state), /tk-stage stage-hq/);
    castOf(state).filter((person) => person !== MIKAGE || isDrawn).forEach((person) => assert.ok(TALK_VERSIONS[person], person));
  });
});

test('続けて別の話が始まったら、画面を作り直す', () => {
  const showing = (page) => ({ querySelector: () => page && { dataset: { page } } });
  const event = { id: 'glove', step: 0, page: 3 };
  assert.deepEqual(['glove-0-2', 'washio-0-9', 'glove-1-0', null].map((page) => isSameTalk(showing(page), { event })), [true, false, false, false]);
});
