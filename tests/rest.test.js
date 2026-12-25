import assert from 'node:assert/strict';
import test from 'node:test';
import { ACTIONS, STATUS_DEFAULT, STATUS_INJURED, STATUS_SICK } from '../js/config.js';
import { createHeroAndTeam, closeMissionResult, doMission, doRest, nextEventPage, resolveBomb, selectFront } from '../js/flow.js';
import { renderBaseScreen } from '../js/ui.js';

const start = (scene = {}) => ({
  week: 1, food: 60, stamina: 100, luck: 2, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4,
  front: 'north', screen: 'base', visitedFronts: [], team: createHeroAndTeam('前田', '遊'), ...scene,
});
const NO_BOMB = () => 0.99;

test('休養: 体力が戻り、1週進む。体力は100まで', () => {
  const state = doRest(start({ stamina: 30, week: 5, tourWeeksLeft: 3 }), NO_BOMB);
  assert.deepEqual([state.stamina, state.week, state.tourWeeksLeft, state.screen], [30 + ACTIONS.rest.stamina, 6, 2, 'mission_result']);
  const full = doRest(start({ stamina: 90 }), NO_BOMB);
  assert.equal(full.stamina, 100);
  assert.ok(full.lastMission.logs.some((line) => line.includes('体力 +10')));
});

test('休養では、ケガも経験点もない。爆撃は来ることがある', () => {
  const state = start({ stamina: 50, points: 7 });
  const team = structuredClone(state.team);
  doRest(state, NO_BOMB);
  assert.deepEqual([state.points, state.team], [7, team]);
  assert.equal(doRest(start({ stamina: 50 }), () => 0).screen, 'bomb');
  assert.equal(doRest(start({ stamina: 50, front: 'curse' }), () => 0).screen, 'mission_result');
});

test('休養で、ケガと病気が治る', () => {
  const state = start({ stamina: 50 });
  state.team[0].status = STATUS_INJURED;
  state.team[1].status = STATUS_SICK;
  doRest(state, NO_BOMB);
  assert.ok(state.team.every(({ status }) => status === STATUS_DEFAULT));
  assert.equal(state.lastMission.logs.filter((line) => line.includes('元気になった')).length, 2);
});

test('休んだ週の次が試合なら、試合前の画面になる', () => {
  const state = doRest(start({ week: 15, stamina: 40, eventCounts: { washio: 3, hayase: 1 } }), NO_BOMB);
  assert.equal(closeMissionResult(state, NO_BOMB).screen, 'match_intro');
});

test('拠点に休養のボタンが出る。体力が満タンなら押せず、少なければ知らせる', () => {
  assert.match(renderBaseScreen(start()), /data-action="do-rest"\s+disabled/);
  const tired = renderBaseScreen(start({ stamina: 30, message: '次の任務を選べ。' }));
  assert.doesNotMatch(tired, /data-action="do-rest"\s+disabled/);
  assert.match(tired, /休」を押して休め/);
});

test('休みながら進めば、たいてい1試合目まで着ける', () => {
  let reached = 0;
  for (let i = 0; i < 400; i += 1) {
    const state = selectFront(start(), 'north');
    while (!['match_intro', 'gameover'].includes(state.screen)) {
      if (state.stamina <= 34) doRest(state);
      else doMission(state, i % 2 === state.week % 2 ? 'normal' : 'safe');
      if (state.screen === 'bomb') resolveBomb(state, 0);
      if (state.screen === 'gameover') break;
      closeMissionResult(state);
      while (state.screen === 'event') nextEventPage(state);
      if (state.screen === 'command') selectFront(state, 'west');
    }
    reached += state.screen === 'match_intro';
  }
  assert.ok(reached / 400 > 0.8, `${reached}`);
});
