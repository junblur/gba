import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { ambienceFor } from '../js/ambience.js';
import { dueEvent, eventPage, SHEEP } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { SHEEP_SOUNDS } from '../js/sheep_data.js';
import { SHEEP_MATES, SHEEP_SCENES } from '../js/sheep_scenes.js';
import { talkSoundOf } from '../js/talk_sound.js';
import { renderEventScreen } from '../js/ui.js';
import { FACES, SPOTS } from '../js/ui_event.js';

const NEVER = () => 0.99;
const DONE = { island: 3, well: 1, shelf: 1, bonfire: 1, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, pair: 3, buddy: 3, power: 3, family: 3 };
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: 112, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 0, items: [], eventFlags: {},
  front: 'south', screen: 'mission_result', visitedFronts: [], hasRested: true, team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const seen = (count) => ({ ...DONE, [SHEEP]: count });
const begin = (scene) => closeMissionResult(start(scene), NEVER);
const readAll = (state) => {
  const pages = [];
  while (state.screen === 'event') {
    const page = eventPage(state);
    assert.ok(page.text && (!page.who || (page.put[page.who] && page.put[page.who] !== 'off')), page.text);
    pages.push(page);
    nextEventPage(state, NEVER);
  }
  return pages;
};

test('112週に、どこにいても西方への転戦命令が届き、4週すごす', () => {
  ['south', 'west', 'north', 'curse'].forEach((front) => {
    const state = begin({ front });
    assert.equal(state.event.id, SHEEP);
    readAll(state);
    assert.deepEqual([state.screen, state.front, state.tourWeeksLeft, state.stamina, state.food, state.hasRested], ['base', 'west', 4, 80, 60, false]);
    assert.equal(state.passage, front === 'west' ? undefined : 'out');
  });
});

test('116週は帰還せずに西方にとどまり、休養がまたでき、船も出ない', () => {
  const state = begin({ week: 116, front: 'west', eventCounts: seen(1) });
  assert.equal(state.event.step, 1);
  readAll(state);
  assert.deepEqual([state.screen, state.front, state.tourWeeksLeft, state.stamina, state.food, state.hasRested, state.passage], ['base', 'west', 4, 80, 35, false, undefined]);
});

test('119週に3回目が起き、次の120週に、いつもどおり帰る', () => {
  const state = begin({ week: 119, front: 'west', tourWeeksLeft: 1, eventCounts: seen(2) });
  assert.equal(state.event.step, 2);
  readAll(state);
  assert.deepEqual([state.stamina, state.morale, state.luck, state.tourWeeksLeft, state.screen], [35, 60, 6, 1, 'base']);
  const home = closeMissionResult({ ...state, week: 120, tourWeeksLeft: 0 }, NEVER);
  assert.deepEqual([home.passage, home.event?.id], ['home', 'award']); // 100週を越えた帰還なので、銀糸勲章の授与が続く
});

test('同じ週にほかの話があっても起き、遅れたセーブでも、週の区切りがそろう', () => {
  assert.equal(dueEvent(start({ eventFlags: { lastEventWeek: 112 } }), NEVER), SHEEP);
  const late = begin({ week: 115 });
  readAll(late);
  assert.equal(late.tourWeeksLeft, 1);
  [[111, 0], [116, 0], [113, 1], [119, 1], [118, 2], [120, 2], [119, 3]]
    .forEach(([week, count]) => assert.notEqual(dueEvent(start({ week, eventCounts: seen(count) }), NEVER), SHEEP, `${week}週・${count}回`));
});

test('話に出る人がそろっていなければ起きない', () => {
  SHEEP_MATES.forEach((id) => assert.notEqual(dueEvent(start({ team: TEAM.filter((member) => member.id !== id) }), NEVER), SHEEP, id));
});

test('体力は1より下がらず、飛ばしても同じものをもらう', () => {
  const weak = begin({ week: 119, front: 'west', stamina: 3, tourWeeksLeft: 1, eventCounts: seen(2) });
  readAll(weak);
  assert.equal(weak.stamina, 1);
  [112, 116, 119].forEach((week, count) => {
    const scene = { week, front: 'west', tourWeeksLeft: 1, eventCounts: seen(count) };
    const read = begin(scene);
    readAll(read);
    const skipped = skipTalk(begin(scene));
    readAll(skipped);
    assert.deepEqual(skipped, read);
  });
});

test('文に書いた数字は、もらうものと合っている', () => {
  const NAMES = { stamina: '体力', food: '食糧', morale: '士気', luck: 'ツキ' };
  SHEEP_SCENES.forEach(({ reward }) => Object.entries(NAMES).filter(([key]) => reward[key])
    .forEach(([key, name]) => assert.ok(reward.text.includes(`${name} ${reward[key] > 0 ? '+' : ''}${reward[key]}`), reward.text)));
});

test('骨・遺体・国の名前や、黒田が名前を数えるわけは出てこない', () => {
  const text = JSON.stringify(SHEEP_SCENES);
  assert.doesNotMatch(text, /骨|遺体|死|血|ビルマ|インパール|ジンギスカン|三人|四年前/);
});

test('立つ場所・表情・絵は、どれも画面の表にある', () => {
  SHEEP_SCENES.flatMap(({ pages }) => pages).forEach(({ put = {}, face = {}, looks = {} }) => {
    Object.entries(put).forEach(([id, spot]) => assert.ok(SPOTS[id]?.[spot], `${id} ${spot}`));
    Object.values(face).forEach((name) => assert.ok(FACES.includes(name), name));
    Object.values(looks).forEach((name) => assert.ok(existsSync(new URL(`../img/talk/${name}.png`, import.meta.url)), name));
  });
});

test('雨の道では雨が降って雨の音が流れ、翌朝にはいつもの西方に戻る', () => {
  const state = begin({ week: 119, front: 'west', tourWeeksLeft: 1, eventCounts: seen(2) });
  assert.match(renderEventScreen(state), /stage-west_rain[^]*go-rain/);
  assert.equal(ambienceFor(state), 'west_rain');
  const dawn = { ...state, event: { ...state.event, page: SHEEP_SCENES[2].pages.findIndex(({ place }) => place === 'west') } };
  assert.doesNotMatch(renderEventScreen(dawn), /go-rain/);
  assert.equal(ambienceFor(dawn), 'west');
});

test('羊の声などの音は全部使っていて、ファイルの番号も合っている', () => {
  const used = new Set(SHEEP_SCENES.flatMap(({ pages }) => pages.map(({ noise }) => noise).filter(Boolean)));
  assert.deepEqual([...used].sort(), Object.keys(SHEEP_SOUNDS).sort());
  Object.values(SHEEP_SOUNDS).forEach(({ src }) => {
    const [path, version] = src.split('?v=');
    assert.equal(createHash('md5').update(readFileSync(new URL(`../${path}`, import.meta.url))).digest('hex').slice(0, 8), version);
  });
  assert.equal(talkSoundOf(begin()).set, 'sheep');
});
