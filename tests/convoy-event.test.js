import assert from 'node:assert/strict';
import test from 'node:test';
import { dueEvent, eventPage } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { renderEventScreen } from '../js/ui.js';

const NEVER = () => 0.99;
const MATCH_WEEK = 76;
const DONE = { island: 3, well: 1, shelf: 1, bonfire: 3, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, pair: 3, buddy: 3 };
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: 49, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 1, items: [], eventFlags: {},
  front: 'south', screen: 'mission_result', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const begin = (scene) => closeMissionResult(start(scene), NEVER);
const readAll = (state) => {
  const pages = [];
  while (state.screen === 'event') {
    const page = eventPage(state);
    assert.ok(page.text && (!page.who || (page.put[page.who] && page.put[page.who] !== 'off')));
    pages.push(page);
    nextEventPage(state, NEVER);
  }
  return pages;
};
const seenAll = { ...DONE, mud: 1, shield: 1 };

test('49週に泥の話、65週に砲撃の話が、どの戦線でも必ず1回起きる', () => {
  ['north', 'south', 'west'].forEach((front) => {
    assert.deepEqual([48, 49, 64, 65].map((week) => dueEvent(start({ week, front }), NEVER)), [null, 'mud', 'mud', 'shield']);
    assert.deepEqual([64, 65, 71].map((week) => dueEvent(start({ week, front, eventCounts: { ...DONE, mud: 1 } }), NEVER)), [null, 'shield', 'shield']);
  });
  assert.equal(dueEvent(start({ week: 65, eventCounts: seenAll }), NEVER), null);
});

test('鬼哭島では起きず、出たあとに起きる', () => {
  assert.deepEqual([49, 65].map((week) => dueEvent(start({ week, front: 'curse' }), NEVER)), [null, null]);
  assert.equal(dueEvent(start({ week: 53 }), NEVER), 'mud');
});

test('泥の話は、前に轟と会ったかどうかで、出だしだけが変わる', () => {
  const first = readAll(begin()).map(({ text }) => text);
  const met = readAll(begin({ eventCounts: { ...DONE, tank: 1 } })).map(({ text }) => text);
  assert.match(first[1], /初めまして/);
  assert.match(met[1], /また会ったな/);
  assert.deepEqual(first.slice(4), met.slice(4));
  assert.equal(first[0], met[0]);
});

test('72週に、どこにいても西方への転戦命令が届き、第3戦までの4週間をすごす', () => {
  ['south', 'west', 'north', 'curse'].forEach((front) => {
    const state = begin({ week: 72, front, tourWeeksLeft: 0, eventCounts: seenAll });
    assert.equal(state.event.id, 'ride');
    readAll(state);
    assert.deepEqual([state.screen, state.front, state.tourWeeksLeft, state.stamina], ['base', 'west', 4, 80]);
    assert.ok(state.visitedFronts.includes('west'));
    assert.equal(dueEvent({ ...state, week: 73 }, NEVER), null);
  });
});

test('命令は、同じ週にほかの話があっても届き、遅れたセーブでも76週に試合になる', () => {
  assert.equal(dueEvent(start({ week: 72, eventCounts: seenAll, eventFlags: { lastEventWeek: 72 } }), NEVER), 'ride');
  const late = begin({ week: 75, eventCounts: seenAll });
  readAll(late);
  assert.equal(late.tourWeeksLeft, 1);
  assert.equal(closeMissionResult({ ...late, week: MATCH_WEEK, tourWeeksLeft: 0, eventCounts: { ...late.eventCounts, roast: 1 } }, NEVER).screen, 'match_intro');
  [71, 76].forEach((week) => assert.notEqual(dueEvent(start({ week, eventCounts: seenAll }), NEVER), 'ride'));
});

test('どの回も、戦車を失った直後に轟が「全員いるか」と叫び、飛ばしても同じものをもらう', () => {
  const gains = [[49, DONE], [65, { ...DONE, mud: 1 }], [72, seenAll]].map(([week, eventCounts]) => {
    const state = begin({ week, eventCounts });
    const pages = readAll(state);
    const lost = pages.findIndex(({ tank }) => ['mud', 'wreck'].includes(tank));
    assert.equal(pages[lost + 1].who, 'todoroki');
    assert.match(pages[lost + 1].text, /全員いるか/);
    const skipped = skipTalk(begin({ week, eventCounts }));
    readAll(skipped);
    assert.deepEqual(skipped, state);
    return [state.morale, state.luck, state.stamina];
  });
  assert.deepEqual(gains, [[55, 5, 50], [50, 6, 50], [50, 5, 80]]);
});

test('泥の話は補給基地で見せ、沈んだ戦車の絵を用意する', () => {
  const html = renderEventScreen(begin());
  assert.match(html, /tk-stage stage-depot/);
  assert.match(html, /data-tank="mud"/);
});
