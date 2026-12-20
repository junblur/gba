import assert from 'node:assert/strict';
import test from 'node:test';
import { migrateState } from '../js/migrate.js';
import {
  INITIAL_STATE,
  SAVE_VERSION,
  STATE_VERSION,
  STATUS_DEFAULT,
} from '../js/config.js';

test('migrateState: null や不正データでもクラッシュせず null を返す', () => {
  assert.equal(migrateState(null), null);
  assert.equal(migrateState(undefined), null);
  assert.equal(migrateState('invalid'), null);
});

test('migrateState: 古い形式（v1相当）を v3 へ安全に移行する', () => {
  const oldData = {
    wins: 3,
    losses: 2,
    draws: 1,
    screen: 'training',
    focus: { p1: 'power' },
    team: [{ id: 'p1', name: '森下 剛', pos: '投', velocity: 45, control: 50 }],
  };

  const migrated = migrateState(oldData);

  // 週数は 勝+敗+分+1 = 7
  assert.equal(migrated.week, 7);
  // 古い画面状態は base へ戻る
  assert.equal(migrated.screen, 'base');
  // 廃止された focus は削除される
  assert.equal('focus' in migrated, false);
  // 初期値の補完
  assert.equal(migrated.food, INITIAL_STATE.food);
  assert.equal(migrated.stamina, INITIAL_STATE.stamina);
  assert.equal(migrated.luck, INITIAL_STATE.luck);
  // 隊員の status と abilities が補完される
  assert.equal(migrated.team[0].status, STATUS_DEFAULT);
  assert.deepEqual(migrated.team[0].abilities, []);
  // バージョン更新
  assert.equal(migrated.version, STATE_VERSION);
  assert.equal(migrated.saveVersion, SAVE_VERSION);
});