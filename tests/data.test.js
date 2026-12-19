import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState, createOpponentTeam, teamAverages, clampStat } from '../js/data.js';
import { STAT_KEYS } from '../js/config.js';

test('初期状態の形', () => {
  const s = createInitialState(1);
  assert.equal(s.version, 1);
  assert.equal(s.team.players.length, 9);
  assert.deepEqual(s.record, { win: 0, lose: 0, draw: 0 });
  assert.ok(Number.isInteger(s.rngState));
});
test('選手のidは重複せず、能力は1〜99の整数', () => {
  for (const team of [createInitialState(1).team, createOpponentTeam()]) {
    assert.equal(new Set(team.players.map(p => p.id)).size, 9);
    for (const p of team.players) for (const k of STAT_KEYS) {
      assert.ok(Number.isInteger(p.stats[k]) && p.stats[k] >= 1 && p.stats[k] <= 99);
    }
  }
});
test('守備位置は9つで重複なし、打順の先頭は投手', () => {
  const pos = createInitialState(1).team.players.map(p => p.pos);
  assert.deepEqual(pos, ['投', '捕', '一', '二', '三', '遊', '左', '中', '右']);
});
test('初期能力（自チーム）', () => {
  const [pit, ...rest] = createInitialState(1).team.players;
  assert.deepEqual(pit.stats, { contact: 45, power: 45, speed: 45, fielding: 45, stuff: 45, control: 50 });
  assert.deepEqual(rest[0].stats, { contact: 45, power: 45, speed: 45, fielding: 45, stuff: 20, control: 20 });
});
test('初期能力（相手）', () => {
  const [pit, ...rest] = createOpponentTeam().players;
  assert.deepEqual(pit.stats, { contact: 50, power: 50, speed: 50, fielding: 50, stuff: 50, control: 50 });
  assert.deepEqual(rest[0].stats, { contact: 50, power: 50, speed: 50, fielding: 50, stuff: 20, control: 20 });
});
test('同じシードなら同じ初期状態、違うシードなら乱数の状態が違う', () => {
  assert.deepEqual(createInitialState(5), createInitialState(5));
  assert.notEqual(createInitialState(5).rngState, createInitialState(6).rngState);
});
test('teamAverages: 打撃系は9人の平均、球威と制球は投手の値', () => {
  const t = createInitialState(1).team;
  t.players[1].stats.contact = 55; // 45が8人、55が1人 → 平均は46.11…
  const a = teamAverages(t);
  assert.ok(Math.abs(a.contact - (45 * 8 + 55) / 9) < 1e-9);
  assert.equal(a.stuff, 45);
  assert.equal(a.control, 50);
});
test('clampStat: 範囲外を収め、小数は四捨五入する', () => {
  assert.equal(clampStat(100), 99);
  assert.equal(clampStat(0), 1);
  assert.equal(clampStat(-5), 1);
  assert.equal(clampStat(45.6), 46);
});
