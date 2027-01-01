import assert from 'node:assert/strict';
import test from 'node:test';
import { ambienceFor } from '../js/ambience.js';
import { advanceEvent, castOf, chooseInTalk, dueEvent, eventPage, openEvent, placeOf, skipToReward } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, enterDen, ensureNineMembers, nextEventPage } from '../js/flow.js';
import { DEEP_AWAY_CHANCE, DEEP_CALL, DEEP_CHANCE, DEEP_DREAM, DEEP_GUEST, DEEP_WALK, DEEPS, dueKaii, isGuestDue, nextDeep, OMEN_LAST_WEEK, OMEN_NAME, OMEN_TEA, OMEN_TIN, OMENS, senseOf, TAG, TAG_TWIN, TEA_LEAF } from '../js/kaii.js';
import { DEEP_SCENES, SILENT, SPOKEN } from '../js/kaii_deep_scenes.js';
import { createBlankState } from '../js/save_store.js';
import { FACES, renderEventDock, renderEventStage, SPOTS } from '../js/ui_event.js';

const NEVER = () => 0.99;
const POSES = ['base', 'out', 'safe'];
const { team: BASE_TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const TEAM = [...BASE_TEAM, { ...BASE_TEAM[1], id: 'akai_1', name: '赤井男' }];
// 2段目まで見終わり、先に起きるほかの話も、もう見たあと
const SEEN = Object.fromEntries(['smoke', 'dash', 'pair', 'buddy', 'power', 'manzai', 'taicho_meet', 'bonfire', 'family', 'captain', 'wings', 'washio', 'kuroda', 'gaspar', 'saeki', 'bond', 'trade', 'hayase', 'mud', 'shield', 'tag_find', 'tag_seat', 'tag_body', TAG_TWIN, 'island', 'tank', 'well', 'dare', 'radio', 'pyo_guide', 'tea', ...OMENS].map((id) => [id, 9]));
const start = ({ sense = 30, isPlaced = true, ...extra } = {}) => ({
  ...createBlankState(), week: 90, food: 50, stamina: 80, luck: 4, morale: 50, tourWeeksLeft: 3, items: [{ id: TAG, qty: 1 }], front: 'south', screen: 'mission_result',
  lastMission: { riskId: 'normal', label: '', logs: [] }, kaii: { isPlaced, sense, leftWeek: 40 }, team: structuredClone(TEAM), eventFlags: {}, ...extra,
  eventCounts: { ...SEEN, akai: 4, ...extra.eventCounts },
});
const REST = { lastMission: { riskId: 'rest', label: '', logs: [] } };
const without = (id) => TEAM.filter((member) => member.id !== id);
const ANSWERS = [SPOKEN, SILENT];
const pagesOf = (state, answer) => {
  const pages = [];
  do {
    if (eventPage(state).choices) { pages.push(eventPage(state)); chooseInTalk(state, ANSWERS.indexOf(answer)); }
    pages.push({ ...eventPage(state), place: placeOf(state) });
  } while (!advanceEvent(state));
  return pages;
};
const talk = (id, extra, answer = SILENT) => { const state = openEvent(start(extra), id, NEVER); return { pages: pagesOf(state, answer), state }; };
const reversed = (word) => [...word].reverse().join('');

test('散歩は、冷めないお茶のあと、南方で、平田と黒田がいるときに30%で起きる', () => {
  assert.deepEqual(nextDeep(start()), { id: DEEP_WALK, chance: DEEP_CHANCE });
  [{ front: 'west' }, { front: 'curse' }, { week: OMEN_LAST_WEEK + 1 }, { eventFlags: { omenNextWeek: 91 } }, { team: without('kuroda') }, { eventCounts: { [OMEN_TEA]: 0 } }]
    .forEach((extra) => assert.equal(nextDeep(start(extra)), null, JSON.stringify(extra)));
  const roll = (chance) => dueKaii(start(), () => chance);
  assert.deepEqual([roll(DEEP_CHANCE - 0.001), roll(DEEP_CHANCE)], [DEEP_WALK, null]);
});

test('夢は、休養のあとだけ、確率を使わずに起きる。鬼哭島では起きない', () => {
  const sure = (extra) => dueKaii(start({ front: 'west', ...REST, ...extra }), NEVER);
  assert.equal(sure(), DEEP_DREAM);
  assert.equal(dueEvent(start({ front: 'west', ...REST }), NEVER), DEEP_DREAM);
  [{ front: 'curse' }, { lastMission: start().lastMission }, { eventCounts: { well: 0 } }, { eventCounts: { [OMEN_NAME]: 0 } }, { eventCounts: { [DEEP_DREAM]: 1 } }, { lastMission: null }]
    .forEach((extra) => assert.equal(sure(extra), null, JSON.stringify(extra)));
});

test('呼ぶ密林は、散歩と夢のあと。札を取っていると、起きにくい', () => {
  const both = { [DEEP_WALK]: 1, [DEEP_DREAM]: 1 };
  assert.deepEqual(nextDeep(start({ eventCounts: both })), { id: DEEP_CALL, chance: DEEP_CHANCE });
  assert.deepEqual(nextDeep(start({ eventCounts: both, isPlaced: false })), { id: DEEP_CALL, chance: DEEP_AWAY_CHANCE });
  assert.equal(nextDeep(start({ eventCounts: { [DEEP_WALK]: 1 } })), null);
  assert.equal(nextDeep(start({ eventCounts: both, team: without('akai_1') })), null);
  assert.equal(nextDeep(start({ eventCounts: { ...both, [DEEP_CALL]: 1 } })), null);
});

test('3つの話のあとは、4週あける。招かれない客は、あけない', () => {
  DEEPS.forEach((id) => assert.equal(talk(id).state.eventFlags.omenNextWeek, 94, id));
  assert.equal(talk(DEEP_GUEST).state.eventFlags.omenNextWeek, undefined);
});

test('招かれない客は、賭場に入る前に1回だけ起き、終わると賭場へ進む。週もツキも減らない', () => {
  const den = (extra) => start({ front: 'curse', screen: 'base', luck: 4, ...extra, eventCounts: { [DEEP_DREAM]: 1, ...extra?.eventCounts } });
  assert.equal(isGuestDue(den({ eventCounts: { [DEEP_DREAM]: 0 } })), false);
  assert.equal(enterDen(den({ luck: 0 })).screen, 'base'); // 入れないときは、会話も起きない
  const state = enterDen(den());
  assert.deepEqual([state.screen, state.event.id], ['event', DEEP_GUEST]);
  while (state.screen === 'event') nextEventPage(state, NEVER);
  assert.deepEqual([state.screen, state.week, state.luck, senseOf(state)], ['den', 90, 5, 30]);
  assert.equal(enterDen({ ...state, screen: 'base' }).screen, 'den');
});

test('夢の2択は、いつも同じ順。選ぶまで進めず、飛ばしても選ぶページで止まる', () => {
  const state = openEvent(start({ front: 'west' }), DEEP_DREAM, NEVER);
  skipToReward(state);
  assert.deepEqual(eventPage(state).choices, ['名前を言う', 'だまっている']);
  assert.deepEqual([advanceEvent(state), eventPage(state).isLast], [false, false]);
  chooseInTalk(state, 2); // ないボタン
  assert.equal(state.event.answer, undefined);
  chooseInTalk(state, 0);
  assert.equal(state.event.answer, SPOKEN);
});

test('散歩では、九条の茶葉を1つもらう', () => {
  const { state, pages } = talk(DEEP_WALK);
  assert.equal(state.items.find(({ id }) => id === TEA_LEAF).qty, 1);
  assert.deepEqual(pages.slice(-2).map(({ gift }) => gift), [TEA_LEAF, null]);
});

test('夢の答えで、気配と士気が変わる。終わると、いまの戦線の朝に戻る', () => {
  const result = (answer) => { const { state, pages } = talk(DEEP_DREAM, { front: 'west' }, answer); return [senseOf(state), state.morale, pages.at(-1).place]; };
  assert.deepEqual(result(SILENT), [30, 55, null]);
  assert.deepEqual(result(SPOKEN), [40, 45, null]);
});

test('気配は、答えの組み合わせで45・55・75・85になる', () => {
  const total = (sense, answer) => [DEEP_WALK, DEEP_DREAM, DEEP_CALL, DEEP_GUEST].reduce((now, id) => senseOf(talk(id, { sense: now }, answer).state), sense);
  assert.deepEqual([total(30, SILENT), total(30, SPOKEN), total(60, SILENT), total(60, SPOKEN)], [45, 55, 75, 85]);
});

test('休養の結果を閉じると夢が始まり、終わると拠点へ戻る', () => {
  const state = closeMissionResult(start({ front: 'west', ...REST }), NEVER);
  assert.equal(state.event?.id, DEEP_DREAM);
  while (state.screen === 'event') { if (eventPage(state).choices) chooseInTalk(state, 1); nextEventPage(state, NEVER); }
  assert.deepEqual([state.screen, state.week], ['base', 90]);
});

test('飯盒の昔話を見ていない人には、飯盒の男が初対面になる', () => {
  const line = (count) => talk(DEEP_CALL, { eventCounts: { [OMEN_TIN]: count } }).pages[9].text;
  assert.deepEqual([line(1), line(0)], ['あんた……<em>飯盒の</em>。', 'あんた……<em>だれだ</em>。']);
});

test('夢と散歩の間は環境音を止め、目が覚めたらまた流す', () => {
  const soundAt = (id, page, extra) => ambienceFor({ ...start(extra), screen: 'event', event: { id, step: 0, page, answer: SILENT } });
  assert.deepEqual([soundAt(DEEP_DREAM, 0), soundAt(DEEP_DREAM, 15), soundAt(DEEP_DREAM, 16)], [null, null, 'south']);
  assert.deepEqual([soundAt(DEEP_WALK, 0), soundAt(DEEP_WALK, 2), soundAt(DEEP_WALK, 11)], ['south', null, 'south']);
});

test('真紅の文字は審判だけが話し、後ろから読むと意味が通る', () => {
  const pages = [talk(DEEP_DREAM), talk(DEEP_DREAM, {}, SPOKEN), talk(DEEP_CALL), talk(DEEP_GUEST)].flatMap((shown) => shown.pages);
  const red = pages.filter(({ text }) => text.includes('k-crimson'));
  assert.ok(red.every(({ who, named }) => who === 'umpire' || named === '審判'));
  const words = new Set(red.map(({ text }) => reversed(text.match(/k-crimson">([^<]+)</)[1])));
  assert.deepEqual([...words].sort(), ['ダメ', 'ダレダ', 'ヨクキタ', 'ヨシ', 'ナマエ、ヲイエ', 'ヒトリ、オイテイケ', 'ヒトリ、オオイ'].sort());
});

test('立つ場所と表情は、どれも画面にある。幕は夢にだけ出て、開くまで審判は見えない', () => {
  Object.keys(DEEP_SCENES).forEach((id) => ANSWERS.forEach((answer) => {
    const { pages } = talk(id, {}, answer);
    pages.forEach(({ put, face }) => {
      Object.entries(put).forEach(([who, spot]) => assert.ok(SPOTS[who]?.[spot], `${id} ${who} ${spot}`));
      Object.entries(face).forEach(([who, name]) => assert.ok((who === 'umpire' ? POSES : FACES).includes(name), `${id} ${who} ${name}`));
    });
  }));
  const state = openEvent(start({ front: 'west' }), DEEP_DREAM, NEVER);
  const stage = renderEventStage(state);
  assert.ok(stage.includes('stage-den') && stage.includes('tk-curtain is-closed'));
  assert.match(stage, /data-who="umpire" style="[^"]*opacity:0/);
  assert.ok(!renderEventStage(openEvent(start(), DEEP_WALK, NEVER)).includes('tk-curtain'));
  assert.ok(castOf(state).includes('umpire') && renderEventDock(state).length > 0);
});
