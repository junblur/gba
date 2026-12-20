// 能力値（1〜99）を、S〜G の8段階にする（本人の回答 2026-12-20 17:56。未決44の「英字は使わない」を取り消し）。段階の表は js/rank.js の1か所だけ。
import test from 'node:test';
import assert from 'node:assert/strict';
import { RANKS, rankIndex, rankLabel } from '../js/rank.js';
import { STAT_MIN, STAT_MAX } from '../js/config.js';

test('段階は8つで、強い順に S A B C D E F G（1文字の英字）', () => {
  assert.deepEqual(RANKS.map(r => r.label), ['S', 'A', 'B', 'C', 'D', 'E', 'F', 'G']);
  for (const r of RANKS) assert.match(r.label, /^[A-Z]$/);
});

test('段階の下限は 90, 80, 70, 60, 50, 40, 30 と、いちばん下（1）。強い順に小さくなる', () => {
  assert.deepEqual(RANKS.map(r => r.min), [90, 80, 70, 60, 50, 40, 30, STAT_MIN]);
  for (let i = 1; i < RANKS.length; i++) assert.ok(RANKS[i].min < RANKS[i - 1].min);
});

test('境目: 90はS、89はA。50はD、49はE。30はF、29はG', () => {
  assert.equal(rankLabel(90), 'S');
  assert.equal(rankLabel(89), 'A');
  assert.equal(rankLabel(50), 'D');
  assert.equal(rankLabel(49), 'E');
  assert.equal(rankLabel(30), 'F');
  assert.equal(rankLabel(29), 'G');
});

test('能力の範囲の両端: 99はS（0番）、1はG（7番）', () => {
  assert.equal(rankIndex(STAT_MAX), 0);
  assert.equal(rankIndex(STAT_MIN), 7);
});

test('平均の小数は、切り捨ててから段階を決める（49.9はE、89.5はA）', () => {
  assert.equal(rankLabel(49.9), 'E');
  assert.equal(rankLabel(89.5), 'A');
  assert.equal(rankLabel(45.2), 'E');
});

test('初期の部隊（打撃系45、投手の球威45・制球50）は、EとD', () => {
  assert.equal(rankLabel(45), 'E');
  assert.equal(rankLabel(50), 'D');
});

test('数でない値や範囲の外でも、例外にしない（保存データに変な値があっても画面を止めない）', () => {
  assert.equal(rankIndex(NaN), 7);
  assert.equal(rankIndex(undefined), 7);
  assert.equal(rankIndex(-5), 7);
  assert.equal(rankIndex(500), 0);
});

test('1〜99のどの値も、段階が1つだけ決まり、強い値ほど段階の番号は小さいか同じ', () => {
  let prev = 7;
  for (let v = STAT_MIN; v <= STAT_MAX; v++) {
    const i = rankIndex(v);
    assert.ok(Number.isInteger(i) && i >= 0 && i <= 7, String(v));
    assert.ok(i <= prev, `${v}: ${i} > ${prev}`);
    prev = i;
  }
});
