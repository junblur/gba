import assert from 'node:assert/strict';
import test from 'node:test';
import { ambienceFor } from '../js/ambience.js';
import { ABILITY_DEFS } from '../js/abilities.js';
import { createTeim } from '../js/characters.js';
import { advanceEvent, dueEvent, eventPage, looksIn, openEvent, rememberMatch, skipToReward } from '../js/events.js';
import { EXTRA_MATCHES, extraMatchOf } from '../js/extra_matches.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, weeksUntilMatch } from '../js/flow.js';
import { duePirate, PIRATE_BONUS_CHANCE, PIRATE_WEEKS } from '../js/pirate_events.js';
import { createRoyalMatchState, createStoryPrep, ROYAL_MATCH_SCHEDULE, scheduledMatchOf } from '../js/royal_match.js';
import { TALK_VERSIONS } from '../js/talk_versions.js';
import { renderEventStage } from '../js/ui_event.js';
import { renderLineupScreen } from '../js/ui_lineup.js';

const NEVER = () => 0.99;
const [{ week: MATCH_WEEK, enemyTeam: TEAM_NAME }] = EXTRA_MATCHES;
const RESULTS = { win: { team: 3, enemy: 1 }, lose: { team: 0, enemy: 2 }, draw: { team: 1, enemy: 1 } };
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: MATCH_WEEK, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 0, items: [], front: 'south', screen: 'mission_result', visitedFronts: [],
  team: structuredClone(TEAM), eventFlags: { lastEventWeek: MATCH_WEEK }, eventCounts: { washio: 3, pirate: 1 }, ...scene,
});
const afterMatch = (result) => ({ ...rememberMatch(start(), RESULTS[result]), week: MATCH_WEEK + 1 });
// 起きるはずの話を開いて、最後まで読む
const readAll = (state, rng = NEVER) => {
  const lines = [];
  openEvent(state, duePirate(state), rng);
  let isDone = false;
  while (!isDone) {
    const { who, text, put } = eventPage(state);
    assert.ok(text && (!who || (put[who] && put[who] !== 'off')), text);
    lines.push(text);
    isDone = advanceEvent(state);
  }
  return lines;
};

test('遭遇の話は、176週から試合の前まで1回だけ。どこにいても南方へ移り、試合の週に派遣が終わる', () => {
  const at = (week) => duePirate(start({ week, eventCounts: {} }));
  assert.deepEqual([PIRATE_WEEKS.from - 1, PIRATE_WEEKS.from, PIRATE_WEEKS.to, MATCH_WEEK].map(at), [null, 'pirate', 'pirate', null]);
  ['north', 'west', 'south', 'curse'].forEach((front) => {
    const state = start({ week: PIRATE_WEEKS.from, front, eventCounts: { washio: 3 } });
    assert.match(readAll(state).join(), /宇宙船.*隕石.*重力/);
    assert.deepEqual([state.front, state.tourWeeksLeft, state.stamina, duePirate(state)], ['south', 4, 80, null]);
  });
});

test('遭遇の話を見た人だけに番外試合があり、試合までの週も変わる。正式な6試合は変わらない', () => {
  const [met, unmet] = [{ pirate: 1 }, {}].map((eventCounts) => start({ eventCounts }));
  assert.deepEqual([scheduledMatchOf(met)?.enemyTeam, scheduledMatchOf(unmet), extraMatchOf(unmet)], [TEAM_NAME, null, null]);
  assert.deepEqual([weeksUntilMatch(176, met), weeksUntilMatch(176, unmet), weeksUntilMatch(181, met)], [4, 24, 19]);
  assert.ok(ROYAL_MATCH_SCHEDULE.length === 6 && ROYAL_MATCH_SCHEDULE.every(({ enemyTeam }) => enemyTeam !== TEAM_NAME));
  const opened = closeMissionResult(start({ eventCounts: { washio: 3, pirate: 1, pirate_eve: 1 } }), NEVER);
  assert.deepEqual([opened.screen, /番外試合/.test(opened.message)], ['match_intro', true]);
});

test('番外試合の準備と試合を、海王団を相手に始められる', () => {
  const state = start();
  const prep = createStoryPrep(state);
  const html = renderLineupScreen({ ...state, matchPrep: { ...prep, tab: 'scout' } });
  for (const word of ['シャーク', '黒サソリ', '虚空ノ牙', '毒針一閃', '船酔イ']) assert.ok(html.includes(word), word);
  const match = createRoyalMatchState(state, null, prep);
  assert.deepEqual([match.enemyTeam, match.title], [TEAM_NAME, '番外試合']);
});

test('試合の直前の話は、果たし状を3回見てテイムがいるときだけ、約束のやりとりになる', () => {
  const withTeim = [...structuredClone(TEAM), createTeim('前田')];
  const talk = (scorpion, team) => readAll(start({ eventCounts: { pirate: 1, scorpion }, team: structuredClone(team) }));
  assert.match(talk(3, withTeim).join(), /約束の試合.*外れる.*飾り/);
  for (const lines of [talk(2, withTeim), talk(3, TEAM)]) assert.match(lines.join(), /誰ッスか.*西部の悪党.*外れる.*飾り/);
});

test('試合のあとの話は、結果で出だしが変わる。結果を残していないセーブでは起きない', () => {
  const talks = Object.keys(RESULTS).map((result) => readAll(afterMatch(result)));
  assert.equal(new Set(talks.map((lines) => lines.slice(1, 3).join())).size, 3);
  assert.equal(new Set(talks.map((lines) => [lines[0], ...lines.slice(3)].join())).size, 1);
  assert.equal(duePirate(start({ week: MATCH_WEEK + 1 })), null);
});

test('面舵一杯は、勝ったときだけ、決めた割合で覚える。もう覚えていれば付かない', () => {
  const learnt = (result, roll, scene = {}) => {
    const state = { ...afterMatch(result), ...scene };
    openEvent(state, duePirate(state), () => roll);
    skipToReward(state);
    while (!advanceEvent(state));
    return state.team[0].abilities.filter(({ id }) => id === 'omokaji').length;
  };
  assert.equal(PIRATE_BONUS_CHANCE, 0.1);
  assert.deepEqual([learnt('win', 0.09), learnt('win', 0.1), learnt('lose', 0), learnt('draw', 0)], [1, 0, 0, 0]);
  const [hero, ...mates] = structuredClone(TEAM);
  assert.equal(learnt('win', 0, { team: [{ ...hero, abilities: [ABILITY_DEFS.omokaji] }, ...mates] }), 1);
});

test('「次は、試合で会おうぜ」は、番外試合の話が始まる週からは起きない', () => {
  const front = 'west';
  const eventFlags = Object.fromEntries(['food', 'find', 'leech', 'nicotine', 'marco', 'kiai', 'ace', 'raider'].map((id) => [`${id}NextWeek`, 999]));
  const others = ['kuroda', 'gaspar', 'saeki', 'bond', 'hayase', 'taicho_meet', 'trade', 'resolve', 'rematch', 'favor', 'lesson_jam'].map((id) => [id, 1]);
  const series = ['washio', 'smoke', 'dash', 'manzai', 'power', 'pair', 'buddy', 'family', 'captain', 'wings', 'akai', 'tank', 'duel'].map((id) => [id, 9]);
  const eventCounts = { ...Object.fromEntries([...others, ...series]), scorpion: 2, pirate: 1 };
  const at = (week) => dueEvent(start({ week, front, eventFlags, eventCounts, team: [...structuredClone(TEAM), createTeim('前田')] }), () => 0);
  assert.notEqual(at(PIRATE_WEEKS.from), 'scorpion');
});

test('実際の順番でも3つとも起き、絵がそろっている。船は、最後に沖へ出ていく', () => {
  const cases = [['pirate', start({ week: PIRATE_WEEKS.from, eventCounts: { washio: 3 } })], ['pirate_eve', start()], ['pirate_after', afterMatch('win')]];
  cases.forEach(([id, state]) => {
    assert.equal(dueEvent(state, NEVER), id);
    openEvent(state, id, NEVER);
    ['shark', 'ship', 'ship_sail', 'ship_far', ...looksIn(state)].forEach((name) => assert.ok(TALK_VERSIONS[name], name));
    assert.match(renderEventStage(state), id === 'pirate_eve' ? /stage-pier_day[\s\S]*shark\.png/ : /stage-pier"[\s\S]*shark\.png/);
    assert.equal(ambienceFor(state), 'south');
  });
});
