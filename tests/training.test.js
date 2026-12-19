import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../js/rng.js';
import { createInitialState } from '../js/data.js';
import { TRAINING_TABLE } from '../js/config.js';
import { rollTraining, applyTraining } from '../js/training.js';

test('練習結果の重みは15・60・25で、合計100', () => {
  assert.deepEqual(TRAINING_TABLE.map(r => r.weight), [15, 60, 25]);
  assert.deepEqual(TRAINING_TABLE.map(r => r.gain), [3, 1, 0]);
});
test('同じシードなら同じ結果', () => {
  assert.deepEqual(rollTraining(createRng(9), 'batting'), rollTraining(createRng(9), 'batting'));
});
test('10000回で、割合は表のとおり（±3ポイント）', () => {
  const r = createRng(2024), n = { great: 0, good: 0, fail: 0 };
  for (let i = 0; i < 10000; i++) n[rollTraining(r, 'batting').resultId]++;
  assert.ok(Math.abs(n.great / 10000 - 0.15) < 0.03);
  assert.ok(Math.abs(n.good / 10000 - 0.60) < 0.03);
  assert.ok(Math.abs(n.fail / 10000 - 0.25) < 0.03);
});
test('不正なメニューは例外', () => {
  assert.throws(() => rollTraining(createRng(1), 'nothing'));
});
test('打撃練習: 全員のミートとパワーが増え、走力と守備は変わらない', () => {
  const t = createInitialState(1).team, after = applyTraining(t, 'batting', 3);
  for (const p of after.players) {
    assert.equal(p.stats.contact, 48); assert.equal(p.stats.power, 48);
    assert.equal(p.stats.speed, 45); assert.equal(p.stats.fielding, 45);
  }
});
test('投球練習: 投手の球威と制球だけが増える', () => {
  const t = createInitialState(1).team, after = applyTraining(t, 'pitching', 1);
  assert.equal(after.players[0].stats.stuff, 46);
  assert.equal(after.players[0].stats.control, 51);
  assert.equal(after.players[1].stats.stuff, 20);
});
test('元のチームを書き換えない', () => {
  const t = createInitialState(1).team, before = JSON.stringify(t);
  applyTraining(t, 'batting', 3);
  assert.equal(JSON.stringify(t), before);
});
test('上限99で止まり、gain 0 は変化なし', () => {
  const t = createInitialState(1).team;
  t.players[0].stats.contact = 99;
  assert.equal(applyTraining(t, 'batting', 3).players[0].stats.contact, 99);
  assert.deepEqual(applyTraining(t, 'batting', 0), t);
});
test('負のgainでも1を下回らない', () => {
  const t = createInitialState(1).team;
  t.players[0].stats.contact = 1;
  assert.equal(applyTraining(t, 'batting', -3).players[0].stats.contact, 1);
});
