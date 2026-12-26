import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceEvent, dueBridge, dueEvent, eventPage, looksIn, openEvent, rememberMatch, skipToReward, SUMMONS_WEEKS } from '../js/events.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { TALK_VERSIONS } from '../js/talk_versions.js';
import { renderEventStage } from '../js/ui_event.js';

const NEVER = () => 0.99;
const MATCH_WEEK = ROYAL_MATCH_SCHEDULE[4].week;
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
  openEvent(state, dueBridge(state), NEVER);
  let isDone = false;
  while (!isDone) {
    const { who, text, put } = eventPage(state);
    assert.ok(text && (!who || (put[who] && put[who] !== 'off')), text);
    lines.push(text);
    isDone = advanceEvent(state);
  }
  return lines;
};

test('転戦命令は、152週から試合の前まで1回だけ。どこにいても南方へ移り、試合の週に帰還になる', () => {
  const at = (week, scene) => dueBridge(start({ week, ...scene }));
  assert.deepEqual([SUMMONS_WEEKS.from - 1, SUMMONS_WEEKS.from, SUMMONS_WEEKS.to].map((week) => at(week)), [null, 'summons', 'summons']);
  ['north', 'west', 'south', 'curse'].forEach((front) => {
    const state = start({ week: SUMMONS_WEEKS.from, front });
    assert.match(readAll(state).join(), /行きたくない/);
    assert.deepEqual([state.front, state.tourWeeksLeft, state.stamina, dueBridge(state)], ['south', 4, 80, null]);
  });
});

test('第5戦の直前に1回だけ起き、三人の話をもう聞いたかどうかで、1か所だけ変わる', () => {
  const [untold, told] = [2, 3].map((captain) => {
    const state = start({ eventCounts: { washio: 3, captain } });
    assert.equal(dueBridge(state), 'bridge');
    const lines = readAll(state);
    assert.deepEqual([state.morale, dueBridge(state)], [55, null]);
    return lines;
  });
  assert.match(told.join(), /足りなかった三人/);
  assert.equal(told.filter((line, i) => line !== untold[i]).length, 1);
});

test('第5戦のすぐあとに1回だけ起き、手帳と時計のわけを明かす。結果を残していないセーブでは起きない', () => {
  const state = afterMatch(RESULTS.win);
  assert.equal(dueBridge(state), 'minutes');
  assert.match(readAll(state).join(), /数字じゃない.*三分.*一度も.*待ってくれた/);
  assert.deepEqual([state.luck, dueBridge(state)], [6, null]);
  assert.equal(dueBridge(start({ week: MATCH_WEEK + 1 })), null);
});

test('試合後は、はじめのやりとりだけが結果で変わり、飛ばしてももらえるものは同じ', () => {
  const talks = Object.values(RESULTS).map((score) => readAll(afterMatch(score)));
  assert.equal(new Set(talks.map((lines) => lines.slice(1, 3).join())).size, 3);
  assert.equal(new Set(talks.map((lines) => [lines[0], ...lines.slice(3)].join())).size, 1);
  const state = afterMatch(RESULTS.lose);
  openEvent(state, 'minutes', NEVER);
  skipToReward(state);
  assert.equal(advanceEvent(state), true);
  assert.equal(state.luck, 6);
});

test('実際の順番でも3つとも起き、氷室の手帳と懐中時計の絵がそろっている', () => {
  const cases = [['summons', start({ week: SUMMONS_WEEKS.from })], ['bridge', start()], ['minutes', afterMatch(RESULTS.draw)]];
  cases.forEach(([id, state]) => {
    assert.equal(dueEvent(state, NEVER), id);
    openEvent(state, id, NEVER);
    looksIn(state).forEach((name) => assert.ok(TALK_VERSIONS[name], name));
    assert.match(renderEventStage(state), id === 'summons' ? /stage-depot/ : /stage-south[\s\S]*himuro\.png/);
  });
});
