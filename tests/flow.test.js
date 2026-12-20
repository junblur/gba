import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INITIAL_STATE,
  MATCH_INTERVAL,
  STATUS_DEFAULT,
  STATUS_INJURED,
} from '../js/config.js';
import {
  closeMissionResult,
  doMaintain,
  doMission,
  doRest,
  weeksUntilMatch,
} from '../js/flow.js';

function createBaseState(overrides = {}) {
  return {
    ...INITIAL_STATE,
    screen: 'base',
    message: '',
    team: [
      { id: 'p1', name: '森下 剛', pos: '投', velocity: 45, control: 50, status: STATUS_DEFAULT, abilities: [] },
      { id: 'p2', name: '高峰 勇', pos: '捕', meet: 45, power: 45, speed: 45, defense: 45, status: STATUS_DEFAULT, abilities: [] },
    ],
    ...overrides,
  };
}

test('weeksUntilMatch: 次の10週目定期試合までの残り週数を返す', () => {
  assert.equal(weeksUntilMatch(1), 9);
  assert.equal(weeksUntilMatch(9), 1);
  assert.equal(weeksUntilMatch(10), 0);
  assert.equal(weeksUntilMatch(11), 9);
});

test('doMission: 出撃しても試合にはならず mission_result へ遷移し、1週進む', () => {
  const state = createBaseState({ week: 1 });
  // 固定乱数（常に0.5を返す）
  const next = doMission(state, 'normal', () => 0.5);

  assert.equal(next.week, 2);
  assert.equal(next.screen, 'mission_result');
  assert.ok(next.lastMission);
  assert.equal(next.lastMission.riskId, 'normal');

  // 「拠点へ戻る」で base に戻る
  closeMissionResult(next);
  assert.equal(next.screen, 'base');
});

test('doMission: 第10週（MATCH_INTERVALの倍数）に到達したら match_intro へ遷移する', () => {
  const state = createBaseState({ week: MATCH_INTERVAL - 1 }); // 第9週
  doMission(state, 'safe', () => 0.5);

  assert.equal(state.week, MATCH_INTERVAL);
  assert.equal(state.screen, 'mission_result');

  // 任務結果を確認したあと、10週目なので強制的に試合イベントへ
  closeMissionResult(state);
  assert.equal(state.screen, 'match_intro');
});

test('doRest: 休養で体力が回復し、負傷が治って1週進む', () => {
  const state = createBaseState({ week: 2, stamina: 40 });
  state.team[0].status = STATUS_INJURED;

  doRest(state);

  assert.equal(state.week, 3);
  assert.equal(state.stamina, 80);
  assert.equal(state.team[0].status, STATUS_DEFAULT);
  assert.equal(state.screen, 'base');
});

test('doMaintain: 陣地整備で士気と将軍評価が上がり、1週進む', () => {
  const state = createBaseState({ week: 3, morale: 50, rating: 50 });

  doMaintain(state);

  assert.equal(state.week, 4);
  assert.equal(state.morale, 70);
  assert.equal(state.rating, 52);
  assert.equal(state.screen, 'base');
});

test('doMission: 特殊能力が付与されるケース（乱数が低いとき）', () => {
  const state = createBaseState({ week: 1 });
  // 0.05 なら abilityChance や statGainChance をすべて通過する
  doMission(state, 'danger', () => 0.05);

  assert.ok(state.lastMission.gainedAbility);
  const gained = state.team[0].abilities;
  assert.ok(gained.length >= 1);
});