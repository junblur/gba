import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { closeMissionResult, createHeroAndTeam, nextEventPage, selectFront, startStory } from '../js/flow.js';
import { CLINIC, leaveClinic } from '../js/clinic.js';
import { openEvent } from '../js/events.js';
import { createInserts } from '../js/insert.js';
import { createBlankState } from '../js/save_store.js';
import { passageScene, STRANDED_MS, takePassage, VOYAGE_MS } from '../js/voyage.js';
import { VOYAGE_SOUNDS } from '../js/voyage_data.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
const KINDS = ['out', 'home', 'stranded'];
const POSTPONED = () => 0.14; // 帰還が延期になる乱数
const RETURNED = () => 0.99;

// 派遣の終わり。決まった出来事も試合もない週
const tourEnd = (patch = {}) => ({
  ...createBlankState(), team: createHeroAndTeam('主人公', '遊'), week: 33, front: 'north', screen: 'mission_result', tourWeeksLeft: 0,
  visitedFronts: ['north'], ...patch,
});

test('戦線でも孤島でも、出発すると船が出る', () => {
  ['north', 'west', 'south', 'curse', CLINIC].forEach((front) => {
    const state = tourEnd({ screen: 'command', clinic: { week: 33 } });
    assert.equal(takePassage(selectFront(state, front)), 'out', front);
  });
});

// 任務の結果を閉じて、その週に起きる会話を最後まで進める
const closeTour = (rng) => {
  let state = closeMissionResult(tourEnd(), rng);
  for (let i = 0; i < 200 && state.screen === 'event'; i += 1) state = nextEventPage(state, rng);
  return state;
};

test('派遣が終わると、会話のあとでも船で帰り、延期なら迎えの船が来ない', () => {
  const home = closeTour(RETURNED);
  assert.deepEqual([home.screen, takePassage(home)], ['command', 'home']);
  const late = closeTour(POSTPONED);
  assert.deepEqual([late.screen, late.tourWeeksLeft, takePassage(late)], ['base', 2, 'stranded']);
  assert.match(late.message, /迎えの船が来ない/);
});

test('派遣の途中は、船が出ない', () => {
  assert.equal(takePassage(closeMissionResult(tourEnd({ tourWeeksLeft: 2 }), RETURNED)), null);
});

test('入隊の話のあとと、軍医の孤島から戻るときも、船が出る', () => {
  let state = startStory({ ...createBlankState(), team: createHeroAndTeam('主人公', '遊') });
  for (let i = 0; i < 60 && state.screen === 'event'; i += 1) state = nextEventPage(state);
  assert.deepEqual([state.screen, takePassage(state)], ['command', 'out']);
  const back = leaveClinic(tourEnd({ screen: 'clinic', clinic: {} }));
  assert.deepEqual([back.screen, takePassage(back)], ['command', 'home']);
});

// 転戦命令の会話を始めから終わりまで進め、始めと終わりに出る船を返す
function followOrder(id, front) {
  const state = openEvent(tourEnd({ week: 12, front, tourWeeksLeft: 2 }), id);
  const before = takePassage(state);
  while (state.event?.id === id) nextEventPage(state, RETURNED);
  return { before, after: takePassage(state), front: state.front };
}

test('転戦命令で戦線が替わるときは、会話のあとに船が出る。もうそこにいるときは出ない', () => {
  Object.entries({ cargo: 'south', march: 'north', alarm: 'south', summons: 'south' }).forEach(([id, front]) => {
    assert.deepEqual(followOrder(id, 'west'), { before: null, after: 'out', front }, id);
    assert.deepEqual(followOrder(id, front), { before: null, after: null, front }, id);
  });
});

test('西方への転戦命令は、着いたあとの話なので、会話の前に船が出る', () => {
  assert.deepEqual(followOrder('ride', 'north'), { before: 'out', after: null, front: 'west' });
  assert.deepEqual(followOrder('ride', 'west'), { before: null, after: null, front: 'west' });
});

test('受け取ると消えるので、セーブに残らず、2回は流れない', () => {
  const state = { passage: 'home' };
  assert.equal(takePassage(state), 'home');
  assert.deepEqual([state, takePassage(state)], [{}, null]);
});

test('どの差し込みにも、題字・長さ・音・絵がある', () => {
  const css = read('style.css').toString();
  const titles = { out: '出航', home: '帰還', stranded: '迎船、来ズ' };
  KINDS.forEach((kind) => {
    const { sound, html, totalMs } = passageScene(kind);
    assert.match(html, new RegExp(`is-${kind}[\\s\\S]*--total:${totalMs}ms[\\s\\S]*${titles[kind]}`));
    const [path, version] = VOYAGE_SOUNDS[sound].src.split('?v=');
    assert.equal(createHash('md5').update(read(path)).digest('hex').slice(0, 8), version, 'tools/sound/voyage.py を実行してください');
  });
  const images = [...css.matchAll(/img\/voyage\/\w+\.png/g)].map(([path]) => path);
  assert.equal(new Set(images).size, 11);
  images.forEach((path) => assert.ok(existsSync(new URL(`../${path}`, import.meta.url)), path));
});

test('船を見せてから次の画面に替わり、押すと飛ばせる', () => {
  const log = [];
  const running = [];
  const inserts = createInserts({
    sound: { playBugle: (name) => log.push(name), stopBugle: () => log.push('音を止める') },
    render: () => log.push('画面'), screenOf: () => null,
    start: (options) => { running.push(options); return { tap: () => options.onDone(true) }; },
  });
  inserts.sail('home');
  assert.deepEqual([log, running[0].totalMs], [['sail'], VOYAGE_MS]);
  running[0].onDone(false);
  inserts.sail('stranded');
  assert.equal(running[1].totalMs, STRANDED_MS);
  inserts.tap();
  assert.deepEqual(log, ['sail', '画面', 'stranded', '音を止める', '画面']);
});
