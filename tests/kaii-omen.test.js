import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceEvent, chooseInTalk, dueEvent, eventPage, openEvent } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { dueKaii, isOmenTeaDue, nextOmen, OMEN_AWAY_CHANCE, OMEN_CHANCE, OMEN_LAST_WEEK, OMEN_NAME, OMEN_RADIO, OMEN_REPLY, OMEN_ROAD, OMEN_TEA, OMEN_TIN, OMENS, senseOf, TAG, TAG_TWIN, TEA_LEAF } from '../js/kaii.js';
import { BROTHERS } from '../js/kaii_omen_scenes.js';
import { useBagItem } from '../js/ration_use.js';
import { createBlankState } from '../js/save_store.js';
import { talkSoundOf } from '../js/talk_sound.js';
import { renderEventDock, renderEventStage, SPOTS } from '../js/ui_event.js';

const NEVER = () => 0.99;
const { team: BASE_TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const TEAM = [...BASE_TEAM, ...BROTHERS.map((id) => ({ ...BASE_TEAM[1], id, name: id }))];
// 先に起きる、ほかの話は、もう見たことにする
const SEEN = Object.fromEntries(['smoke', 'dash', 'pair', 'buddy', 'power', 'manzai', 'taicho_meet', 'bonfire', 'family', 'captain', 'wings', 'washio', 'kuroda', 'gaspar', 'saeki', 'bond', 'trade', 'hayase', 'mud', 'shield', 'tag_find', 'tag_body', 'island', 'tank', 'well', 'dare'].map((id) => [id, 9]));
const NO_ELDEST = { [OMEN_ROAD]: 1, [OMEN_REPLY]: 1, [OMEN_NAME]: 1 };
// 二枚目を見て、三兄弟がそろったあと
const start = ({ sense = 20, isPlaced = true, ...extra } = {}) => ({
  ...createBlankState(), week: 60, food: 50, stamina: 80, luck: 4, morale: 50, tourWeeksLeft: 3, items: [{ id: TAG, qty: 1 }], front: 'west', screen: 'mission_result',
  kaii: { isPlaced, sense, leftWeek: 40 }, team: structuredClone(TEAM), eventFlags: {}, ...extra,
  eventCounts: { ...SEEN, [TAG_TWIN]: 1, akai: 4, radio: 1, pyo_guide: 1, tea: 1, ...extra.eventCounts },
});
const without = (id) => TEAM.filter((member) => member.id !== id);
const pagesOf = (state, answer) => {
  const pages = [];
  do {
    if (eventPage(state).choices) { pages.push(eventPage(state)); chooseInTalk(state, state.event.order.indexOf(answer)); }
    pages.push(eventPage(state));
  } while (!advanceEvent(state));
  return pages;
};
const talk = (id, extra, answer = 'akai_1') => { const state = openEvent(start(extra), id, NEVER); return { pages: pagesOf(state, answer), state }; };

test('話ごとに、戦線・隊員・見た話の条件がある', () => {
  assert.equal(nextOmen(start({ front: 'south' })), OMEN_RADIO);
  assert.equal(nextOmen(start({ front: 'south', eventCounts: { radio: 0 } })), OMEN_ROAD); // ラジオが直る前
  assert.equal(nextOmen(start({ front: 'south', team: without('saeki') })), OMEN_ROAD);
  assert.equal(nextOmen(start()), OMEN_TIN);
  assert.equal(nextOmen(start({ front: 'north' })), OMEN_TIN);
  assert.equal(nextOmen(start({ team: without('kuroda') })), OMEN_ROAD);
  [{ front: 'curse' }, { week: OMEN_LAST_WEEK + 1 }, { eventCounts: { [TAG_TWIN]: 0 } }, { eventFlags: { omenNextWeek: 61 } }]
    .forEach((extra) => assert.equal(nextOmen(start(extra)), null, JSON.stringify(extra)));
});

test('赤井男の話は、三兄弟がそろったあと、気配が強まるにつれて、順に起きる', () => {
  const after = (sense, counts = {}, extra = {}) => nextOmen(start({ sense, ...extra, eventCounts: { [OMEN_TIN]: 1, ...counts } }));
  assert.deepEqual([after(19), after(20), after(100)], [null, OMEN_ROAD, OMEN_ROAD]);
  assert.deepEqual([after(29, { [OMEN_ROAD]: 1 }), after(30, { [OMEN_ROAD]: 1 })], [null, OMEN_REPLY]);
  const two = { [OMEN_ROAD]: 1, [OMEN_REPLY]: 1 };
  assert.deepEqual([after(39, two), after(40, two), after(40, two, { team: without('akai_3') })], [null, OMEN_NAME, null]);
  assert.equal(after(100, NO_ELDEST), null);
  assert.equal(after(100, { akai: 3 }), null);
});

test('起きる確率は、札を棚に置いていれば15%、取っていれば5%。条件がそろわなければ、乱数を使わない', () => {
  const roll = (chance, extra) => dueKaii(start(extra), () => chance);
  assert.deepEqual([roll(OMEN_CHANCE - 0.001), roll(OMEN_CHANCE)], [OMEN_TIN, null]);
  assert.deepEqual([roll(OMEN_AWAY_CHANCE - 0.001, { isPlaced: false }), roll(OMEN_AWAY_CHANCE, { isPlaced: false })], [OMEN_TIN, null]);
  assert.equal(dueKaii(start({ eventFlags: { omenNextWeek: 61 } }), () => assert.fail('乱数を使った')), null);
});

test('怪異の話のあとは、4週あける。二枚目のあとも同じ', () => {
  [TAG_TWIN, ...OMENS].forEach((id) => {
    const state = openEvent(start({ eventCounts: { [TAG_TWIN]: 0 } }), id, NEVER);
    pagesOf(state, 'akai_1');
    assert.equal(state.eventFlags.omenNextWeek, 64, id);
  });
});

test('冷めないお茶は、司令本部へ帰ると必ず起き、終わると戦線を選ぶ画面へ戻る。1回だけ', () => {
  const state = start({ tourWeeksLeft: 0, eventCounts: NO_ELDEST, eventFlags: { lastEventWeek: 60 } });
  closeMissionResult(state, NEVER);
  assert.deepEqual([state.screen, state.event?.id], ['event', OMEN_TEA]);
  while (state.screen === 'event') nextEventPage(state, NEVER);
  assert.deepEqual([state.screen, senseOf(state), isOmenTeaDue(state)], ['command', 30, false]);
  assert.ok(!isOmenTeaDue(start({ team: without('hirata') })));
});

test('「お茶を一杯」を見ていない人には、平田のせりふが変わる', () => {
  assert.match(talk(OMEN_TEA).pages[1].text, /出たッス/);
  assert.match(talk(OMEN_TEA, { eventCounts: { tea: 0 } }).pages[1].text, /九条少佐/);
});

test('九条の茶葉は、「名前を呼べ」を見るまで飲めず、飲むとツキ+2・気配-10', () => {
  const { state, pages } = talk(OMEN_TEA);
  assert.match(pages.at(-3).text, /飲まないように/);
  assert.match(talk(OMEN_TEA, { eventCounts: { [OMEN_NAME]: 1 } }).pages.at(-3).text, /温かいうちに/);
  const qty = () => state.items.find(({ id }) => id === TEA_LEAF)?.qty ?? 0;
  assert.deepEqual([useBagItem(state, TEA_LEAF).ok, qty(), senseOf(state)], [false, 1, 30]);
  const ready = { ...state, eventCounts: { ...state.eventCounts, [OMEN_NAME]: 1 } };
  assert.equal(useBagItem(ready, TEA_LEAF).ok, true);
  assert.deepEqual([ready.luck, senseOf(ready), ready.items.some(({ id }) => id === TEA_LEAF)], [6, 20, false]);
});

test('もらえるものと「気配」。合計は、当てると30、外すと60になる', () => {
  const results = (answer) => [OMEN_RADIO, OMEN_TIN, OMEN_TEA, OMEN_ROAD, OMEN_REPLY, OMEN_NAME].reduce((state, id) => {
    pagesOf(openEvent(state, id, NEVER), answer);
    return state;
  }, start());
  const right = results('akai_1');
  assert.deepEqual([senseOf(right), right.stamina, right.morale], [30, 85, 60]);
  const wrong = results('akai_2');
  assert.deepEqual([senseOf(wrong), wrong.stamina, wrong.morale], [60, 85, 50]);
});

test('「名前を呼べ」は、並ぶ順番が変わっても、選んだ場所の人を呼ぶ', () => {
  const rolls = [0.5, 0.9, 0.1];
  const state = openEvent(start(), OMEN_NAME, () => rolls.shift());
  assert.deepEqual(state.event.order, ['akai_3', 'akai_1', 'akai_2']);
  const { put, named, who } = (advanceEvent(state), eventPage(state));
  assert.deepEqual([put.akai_3, put.akai_1, put.akai_2, who, named], ['trio_left', 'trio_middle', 'trio_right', 'akai_3', '赤井']);
  skipTalk(state);
  chooseInTalk(state, 1);
  assert.equal(state.event.answer, 'akai_1');
  assert.match(talk(OMEN_NAME, {}, 'akai_2').pages[10].text, /^……<em>俺じゃ/);
  assert.match(talk(OMEN_NAME, {}, 'akai_3').pages[10].text, /はい。/);
  assert.match(talk(OMEN_NAME, {}, 'akai_1').pages.at(-2).text, /k-crimson">シヨ/);
  assert.match(talk(OMEN_NAME, {}, 'akai_3').pages.at(-2).text, /k-crimson">メダ/);
});

test('選ぶまで先へ進めない。飛ばしても、選ぶページで止まり、選んだあとは、もう一度飛ばせる', () => {
  const state = openEvent(start({ sense: 40 }), OMEN_NAME, NEVER);
  assert.match(renderEventDock(state), /event-skip/);
  skipTalk(state);
  const { page } = state.event;
  assert.match(renderEventDock(state), /tk-choice[\s\S]*data-choice="0" disabled[\s\S]*左[\s\S]*真ん中[\s\S]*右/);
  assert.doesNotMatch(renderEventDock(state), /event-skip|event-next/);
  nextEventPage(state);
  skipTalk(state);
  assert.deepEqual([state.event.page, senseOf(state)], [page, 40]);
  chooseInTalk(state, 5);
  assert.equal(state.event.answer, undefined);
  chooseInTalk(state, state.event.order.indexOf('akai_1'));
  chooseInTalk(state, 0); // 選び直せない
  assert.deepEqual([state.event.answer, state.event.page], ['akai_1', page + 1]);
  skipTalk(state);
  assert.match(eventPage(state).text, /気配/);
  nextEventPage(state, NEVER);
  assert.deepEqual([senseOf(state), state.eventCounts[OMEN_NAME]], [20, 1]);
});

test('夜の話は、開いた瞬間から夜。暗いページは続かず、朝になると明るい', () => {
  assert.match(renderEventStage(openEvent(start(), OMEN_TIN, NEVER)), /class="tk-stage stage-west is-night"/);
  assert.doesNotMatch(renderEventStage(openEvent(start(), OMEN_REPLY, NEVER)), /is-night/);
  const { pages } = talk(OMEN_TIN);
  const dark = pages.findIndex(({ isDark }) => isDark);
  assert.deepEqual([pages.filter(({ isDark }) => isDark).length, pages[dark].isNight, pages[dark + 1].isNight], [1, true, false]);
  assert.equal(talk(OMEN_ROAD).pages.at(-1).isNight, false);
  assert.equal(talk(OMEN_NAME).pages.at(-1).isNight, true);
});

test('話す人は、姿のない声のほかは、画面の中にいる。立つ場所の名前は、全部ある', () => {
  OMENS.forEach((id) => BROTHERS.forEach((answer) => talk(id, {}, answer).pages.forEach(({ who, put, text }) => {
    Object.entries(put).forEach(([person, spot]) => assert.ok(SPOTS[person][spot], `${person} ${spot}`));
    const speaker = who === 'tin_voice' ? 'tin_man' : who;
    if (who && who !== 'voice') assert.ok(put[speaker] && put[speaker] !== 'off', `${id} ${text}`);
  })));
});

test('逆さの通信は、ラジオの雑音を鳴らす。任務のあとの出来事として選ばれる', () => {
  assert.deepEqual(talkSoundOf(openEvent(start({ front: 'south' }), OMEN_RADIO, NEVER)), { key: 'omen_radio:0:0', set: 'radio', noise: 'static', hasLoop: false });
  assert.equal(dueEvent(start({ front: 'south' }), () => 0), OMEN_RADIO);
});
