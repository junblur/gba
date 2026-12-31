import assert from 'node:assert/strict';
import test from 'node:test';
import { dueEvent, eventPage, TANK_WEEKS } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { TANK_SCENES } from '../js/tank_scenes.js';
import { renderEventScreen } from '../js/ui.js';

const NEVER = () => 0.99;
const DONE = { cargo: 1, island: 3, well: 1, shelf: 1, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3 };
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: 7, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [], eventFlags: {},
  front: 'west', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const open = (step) => start({ screen: 'event', event: { id: 'tank', step, page: 0 } });
const pagesOf = (step) => {
  const state = open(step);
  const pages = [];
  while (state.screen === 'event') {
    pages.push(eventPage(state));
    nextEventPage(state, NEVER);
  }
  return { pages, state };
};

test('戦車隊は、7〜35週に西方にいるときだけ、必ず来る', () => {
  assert.deepEqual([6, 7, 35, 36].map((week) => dueEvent(start({ week, eventCounts: { ...DONE, march: 1 } }), NEVER)), [null, 'tank', 'tank', null]);
  assert.deepEqual(['north', 'south', 'curse'].map((front) => dueEvent(start({ front }), NEVER)), [null, null, null]);
  assert.equal(TANK_WEEKS.to, 35);
});

test('4週以上あけて1台ずつ失い、3台で終わる', () => {
  let state = start();
  [7, 11, 15].forEach((week, step) => {
    state = closeMissionResult({ ...state, week, screen: 'mission_result' }, NEVER);
    assert.deepEqual([state.event.id, state.event.step], ['tank', step]);
    finish(state);
    assert.equal(dueEvent({ ...state, week: week + 3 }, NEVER), null);
  });
  assert.equal(state.eventCounts.tank, 3);
  assert.equal(dueEvent({ ...state, week: 30 }, NEVER), null);
});

test('決まった週の話と重なったら、次の週へずれる', () => {
  const state = start({ week: 8, eventCounts: { ...DONE, washio: 1 } });
  assert.equal(dueEvent(state, NEVER), 'washio');
  assert.equal(dueEvent({ ...state, eventCounts: DONE, eventFlags: { lastEventWeek: 8 } }, NEVER), null);
  assert.equal(dueEvent({ ...state, week: 9, eventCounts: DONE, eventFlags: { lastEventWeek: 8 } }, NEVER), 'tank');
});

test('どの回も、戦車が壊れたあとに轟が「全員いるか」と叫び、士気・体力・ツキが増える', () => {
  const gains = TANK_SCENES.map((_, step) => {
    const { pages, state } = pagesOf(step);
    pages.forEach(({ who, text, put }) => assert.ok(text && (!who || (put[who] && put[who] !== 'off'))));
    const crash = pages.findIndex(({ tank }) => tank === 'wreck');
    assert.ok(pages.slice(0, crash).some(({ tank }) => tank === 'whole'));
    assert.ok(pages.slice(crash).every(({ tank }) => tank === 'wreck'));
    assert.match(pages[crash + 1].text, /全員いるか/);
    assert.equal(pages[crash + 1].who, 'todoroki');
    assert.deepEqual(finish(skipTalk(open(step))), state);
    return [state.morale, state.stamina, state.luck];
  });
  assert.deepEqual(gains, [[55, 50, 5], [50, 60, 5], [50, 50, 6]]);
});

test('画面には轟と、2種類の戦車が用意され、鷲尾の飛行機は出ない', () => {
  const html = renderEventScreen(open(0));
  assert.match(html, /img\/talk\/todoroki\.png/);
  assert.match(html, /data-tank="whole"[^>]*hidden/);
  assert.match(html, /data-tank="wreck"[^>]*hidden/);
  assert.doesNotMatch(html, /tk-wreck/);
  assert.doesNotMatch(renderEventScreen(start({ event: { id: 'leech', step: 0, page: 0, outcome: 'hit' } })), /tk-tank/);
});
