import assert from 'node:assert/strict';
import test from 'node:test';
import { ACTIONS, GLOOM, HUNGER, MISSIONS, RETURN_HOME, WEEKLY_MORALE } from '../js/config.js';
import { closeMissionResult, createHeroAndTeam, doMission, doRest, selectFront } from '../js/flow.js';
import { canRest, changeLine, successRate } from '../js/hardship.js';
import { renderBaseScreen } from '../js/ui.js';
import { resultFace } from '../js/ui_result.js';

const start = (scene = {}) => ({
  week: 17, food: 60, stamina: 80, luck: 4, morale: 50, rating: 0, points: 0, tourWeeksLeft: 3, eventCounts: { island: 3, pyo_guide: 1 }, eventFlags: {},
  front: 'curse', screen: 'base', visitedFronts: [], team: createHeroAndTeam('前田', '遊'), ...scene,
});
const FAIL = () => 0.99;
const inOrder = (first) => { const queue = [first]; return () => queue.shift() ?? 0.99; };

test('任務の成功率は、危険なほど低く、ツキの星で変わる', () => {
  const rates = (luck) => Object.keys(MISSIONS).map((id) => Math.round(successRate({ luck }, id) * 100));
  assert.deepEqual(rates(4), [85, 75, 60]);
  assert.deepEqual(rates(0), [77, 67, 52]);
  assert.deepEqual(rates(10), [95, 87, 72]);
});

test('失敗すると、体力を多く失い、食糧が入らず、士気が下がる', () => {
  Object.entries(MISSIONS).forEach(([id, { failStamina, failMorale, food, stamina }]) => {
    const failed = doMission(start(), id, FAIL);
    assert.equal(failed.stamina, 80 + failStamina);
    assert.equal(failed.food, 60 + food);
    assert.equal(failed.morale, 50 + failMorale + WEEKLY_MORALE);
    assert.match(failed.lastMission.logs[0], /失敗/);
    assert.equal(resultFace(failed.lastMission), 'base');
    const won = doMission(start(), id, inOrder(0));
    assert.equal(won.stamina, 80 + stamina);
    assert.match(won.lastMission.logs[0], /成功/);
    assert.ok(won.points > failed.points && won.food > failed.food && won.morale > failed.morale);
  });
});

test('失敗するとツキが減ることがあり、0より下がらない', () => {
  const unlucky = (luck) => { const queue = [0.99, 0]; return doMission(start({ luck }), 'normal', () => queue.shift() ?? 0.99).luck; };
  assert.deepEqual([unlucky(4), unlucky(0)], [3, 0]);
});

test('食糧が0の週は飢えて、体力と士気が下がる', () => {
  const state = doRest(start({ food: 0, stamina: 50 }), FAIL);
  assert.equal(state.stamina, 50 + ACTIONS.rest.hungryStamina + HUNGER.stamina);
  assert.equal(state.morale, 50 + ACTIONS.rest.morale + WEEKLY_MORALE + HUNGER.morale);
  assert.ok(state.lastMission.logs.some((line) => line.includes('飢えて')));
});

test('士気が低い週は、体力が余分に減る', () => {
  const tollAt = (morale) => 80 - doMission(start({ morale }), 'safe', inOrder(0)).stamina;
  assert.equal(tollAt(10) - tollAt(50), -GLOOM.stamina);
});

test('休養は1回の派遣で1度だけ。次の派遣でまた休める', () => {
  const state = start({ stamina: 40 });
  assert.equal(canRest(state), true);
  doRest(state, FAIL);
  assert.equal(canRest(state), false);
  assert.match(renderBaseScreen({ ...state, screen: 'base' }), /data-action="do-rest"\s+disabled[\s\S]*休養済み/);
  assert.equal(canRest(selectFront(state, 'north')), true);
});

test('派遣から戻ると、体力と食糧が戻り、ツキの星が1つ減る', () => {
  const state = closeMissionResult(start({ stamina: 40, tourWeeksLeft: 0, eventFlags: { lastEventWeek: 17, washioNextWeek: 99 } }), FAIL);
  assert.equal(state.screen, 'command');
  assert.deepEqual([state.stamina, state.luck, state.food], [40 + RETURN_HOME.stamina, 4 + RETURN_HOME.luck, 60 + RETURN_HOME.food]);
});

test('任務を選ぶ画面に、成功率と減る体力が出る', () => {
  const html = renderBaseScreen(start({ screen: 'mission_select' }));
  assert.match(html, /成功75%<br>体力-12〜20/);
});

test('結果には、変わった数字だけを並べる', () => {
  assert.equal(changeLine({ stamina: 50, food: 10, morale: 5, luck: 1 }, { stamina: 43, food: 10, morale: 8, luck: 0 }), '体力 -7／士気 +3／ツキ -1');
});
