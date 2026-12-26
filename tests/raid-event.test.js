import assert from 'node:assert/strict';
import test from 'node:test';
import { RAID } from '../js/config.js';
import { advanceEvent, dueEvent, dueRaidTalk, eventPage, openEvent, RAID_WEEK } from '../js/events.js';
import { chooseShelter, closeMissionResult, createHeroAndTeam, doMission, ensureNineMembers, resolveBomb } from '../js/flow.js';

const HIT = () => 0; // 必ず、隠れた壕に当たる
const MISS = () => 0.99; // 必ず、隠れていない壕に落ちる
const ALARMED = { washio: 3, alarm: 1 };
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: RAID_WEEK, food: 50, stamina: 60, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 2, items: [], front: 'south', screen: 'mission_result', visitedFronts: [],
  team: structuredClone(TEAM), eventFlags: {}, eventCounts: ALARMED, ...scene,
});
const readAll = (state, id) => {
  const lines = [];
  openEvent(state, id, MISS);
  let isDone = false;
  while (!isDone) {
    const { who, text, put } = eventPage(state);
    assert.ok(text && (!who || (put[who] && put[who] !== 'off')), text);
    lines.push(text);
    isDone = advanceEvent(state);
  }
  return lines;
};
const takeWave = (state, rng) => resolveBomb(chooseShelter(state, 0, rng, 0), 0, MISS);
// 会話があれば読み飛ばして、爆撃の画面まで進む
const enterRaid = (state) => {
  closeMissionResult(state, MISS);
  while (state.event) if (advanceEvent(state)) closeMissionResult(state, MISS);
  return state;
};

test('149週に1回だけ、どの戦線からも南方へ移る。いつもの帰還（152週）は変わらない', () => {
  ['north', 'west', 'south', 'curse'].forEach((front) => {
    const state = start({ week: RAID_WEEK - 1, front, eventCounts: { island: 3, washio: 3 }, eventFlags: { lastEventWeek: RAID_WEEK - 1 }, tourWeeksLeft: 0, hasRested: true });
    assert.equal(dueEvent(state, MISS), 'alarm');
    readAll(state, 'alarm');
    assert.deepEqual([state.front, state.tourWeeksLeft, state.stamina, state.hasRested, dueEvent(state, MISS)], ['south', 3, 90, false, null]);
  });
  assert.notEqual(dueEvent(start({ week: RAID_WEEK - 2, eventCounts: { washio: 3 } }), MISS), 'alarm');
});

test('大空襲の週は、ふつうの爆撃の代わりに、2回続けて来る', () => {
  const state = doMission(start({ week: RAID_WEEK - 1, luck: 0 }), 'safe', HIT);
  assert.deepEqual([state.week, state.screen], [RAID_WEEK, 'mission_result']);
  enterRaid(state);
  assert.deepEqual([state.screen, state.raid.wave], ['bomb', 0]);
  takeWave(state, MISS);
  assert.deepEqual([state.screen, state.raid.wave], ['bomb', 1]);
  assert.match(state.message, /第二波/);
  takeWave(state, MISS);
  assert.deepEqual([state.screen, state.raid, state.eventCounts.raid], ['mission_result', null, 1]);
});

test('よけた回数だけ経験点が入り、記録は起きた順に並ぶ', () => {
  [[[MISS, MISS], 2, 60], [[HIT, MISS], 1, 40], [[MISS, HIT], 1, 40], [[HIT, HIT], 0, 20]].forEach(([waves, dodged, stamina]) => {
    const state = enterRaid(start());
    waves.forEach((rng) => takeWave(state, rng));
    assert.deepEqual([state.points, state.stamina], [dodged * RAID.points, stamina]);
    const [, first, second] = state.lastMission.logs;
    assert.match(first, waves[0] === HIT ? /^第一波：.*直撃/ : /^第一波：.*回避/);
    assert.match(second, waves[1] === HIT ? /^第二波：.*直撃/ : /^第二波：.*回避/);
  });
});

test('体力15未満で直撃すると、第二波を待たずに力尽きる', () => {
  const state = takeWave(enterRaid(start({ stamina: 14 })), HIT);
  assert.equal(state.screen, 'gameover');
});

test('大空襲は1回だけで、命令を受けていない途中のセーブでは来ない', () => {
  const done = start({ eventCounts: { ...ALARMED, siren: 1, raid: 1, clock: 1 }, eventFlags: { lastEventWeek: RAID_WEEK } });
  assert.equal(closeMissionResult(done, MISS).screen, 'base');
  assert.equal(closeMissionResult(start({ eventCounts: { washio: 3 }, eventFlags: { lastEventWeek: RAID_WEEK } }), MISS).screen, 'base');
});

test('前とあとの会話は、爆撃をはさんで1回ずつ起き、時計が遅れていたと言う', () => {
  const state = start();
  assert.equal(dueRaidTalk(state), 'siren');
  assert.match(readAll(state, 'siren').join(), /定刻.*例外はない/);
  assert.equal(dueRaidTalk(state), null);
  state.eventCounts = { ...state.eventCounts, raid: 1 };
  assert.equal(dueRaidTalk(state), 'clock');
  assert.match(readAll(state, 'clock').join(), /三分.*時計が、遅れていた.*黒鉄大隊/);
  assert.deepEqual([state.morale, dueRaidTalk(state)], [55, null]);
});
