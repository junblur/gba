// 効果音の定義（sound.js）の試験。音の中身が妥当か、名前の対応に抜けがないかを確かめる。
import test from 'node:test';
import assert from 'node:assert/strict';
import { SE, SE_NAMES, WAVES, resultCue, resultJingle, trainingCue } from '../js/sound.js';

const JINGLES = new Set(['win', 'lose', 'draw']);
const total = notes => Math.max(...notes.map(n => n.at + n.dur));

test('効果音: すべての音符が妥当（開始・長さ・波形・周波数・音量）', () => {
  assert.ok(SE_NAMES.length >= 15, '効果音が少なすぎる');
  for (const name of SE_NAMES) {
    const notes = SE[name];
    assert.ok(Array.isArray(notes) && notes.length > 0, `${name}: 音符がない`);
    for (const n of notes) {
      assert.ok(Number.isFinite(n.at) && n.at >= 0, `${name}: at`);
      assert.ok(Number.isFinite(n.dur) && n.dur > 0, `${name}: dur`);
      assert.ok(WAVES.includes(n.wave), `${name}: 知らない波形 ${n.wave}`);
      assert.ok(Number.isFinite(n.f0) && n.f0 > 0 && n.f0 <= 12000, `${name}: f0`);
      if (n.f1 !== undefined) assert.ok(Number.isFinite(n.f1) && n.f1 > 0 && n.f1 <= 12000, `${name}: f1`);
      assert.ok(Number.isFinite(n.vol) && n.vol > 0 && n.vol <= 0.5, `${name}: vol（大きすぎ・0以下）`);
    }
  }
});

test('効果音: 長さの上限（ジングルは2.5秒まで、ほかは1.2秒まで）', () => {
  for (const name of SE_NAMES) {
    const limit = JINGLES.has(name) ? 2.5 : 1.2;
    assert.ok(total(SE[name]) <= limit, `${name}: ${total(SE[name]).toFixed(2)}秒`);
  }
});

test('効果音: 名前は重複せず、表は書き換えできない', () => {
  assert.equal(new Set(SE_NAMES).size, SE_NAMES.length);
  assert.ok(Object.isFrozen(SE));
  assert.ok(Object.isFrozen(SE.tap));
  assert.throws(() => { 'use strict'; SE.tap.push({}); });
});

test('対応表: 打席の結果6種すべてに効果音がある。知らない結果は null', () => {
  for (const r of ['K', 'BB', '1B', '2B', 'HR', 'OUT']) {
    const name = resultCue(r);
    assert.ok(SE_NAMES.includes(name), `${r} → ${name}`);
  }
  assert.equal(new Set(['K', 'BB', '1B', '2B', 'HR', 'OUT'].map(resultCue)).size, 6, '結果ごとに別の音');
  assert.equal(resultCue('???'), null);
  assert.equal(resultCue(undefined), null);
  assert.equal(resultCue('toString'), null);      // 表にない名前（Object の持ち物）を拾わない
});

test('対応表: 試合の結果と練習の結果は、すべて効果音に対応する。知らない値は null', () => {
  assert.deepEqual(['away', 'home', 'draw'].map(resultJingle), ['win', 'lose', 'draw']);
  assert.deepEqual(['great', 'good', 'fail'].map(trainingCue), ['train_great', 'train_ok', 'train_fail']);
  for (const n of [...['away', 'home', 'draw'].map(resultJingle), ...['great', 'good', 'fail'].map(trainingCue)]) {
    assert.ok(SE_NAMES.includes(n), n);
  }
  assert.equal(resultJingle('x'), null);
  assert.equal(trainingCue('constructor'), null);
});

test('効果音: 画面・再生で使う名前がそろっている', () => {
  for (const n of ['tap', 'decide', 'pitch', 'score', 'change']) assert.ok(SE_NAMES.includes(n), n);
});
