import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../js/rng.js';
import { playGame } from '../js/match.js';
import { buildTimeline } from '../js/timeline.js';
import { REPLAY } from '../js/config.js';
import { makeTeam } from './helpers.js';
import { createInitialState, createOpponentTeam } from '../js/data.js';

const NAMES = { away: '自軍', home: '相手' };
const F = [false, false, false];

// 手で書いた小さな記録: 三振 → 本塁打で1点 → 三振 → 凡退で3アウト → 裏の先頭の単打（記録はここで終わる）
const ev = (o) => ({
  pitcher: '投手', runs: 0, halfEnded: false, basesBefore: F, basesAfter: F,
  score: { away: 0, home: 0 }, ...o,
});
const SMALL = [
  ev({ n: 1, inning: 1, side: 'away', batter: 'A', order: 1, result: 'K', outsBefore: 0, outsAfter: 1 }),
  ev({ n: 2, inning: 1, side: 'away', batter: 'B', order: 2, result: 'HR', outsBefore: 1, outsAfter: 1, runs: 1, score: { away: 1, home: 0 } }),
  ev({ n: 3, inning: 1, side: 'away', batter: 'C', order: 3, result: 'K', outsBefore: 1, outsAfter: 2, score: { away: 1, home: 0 } }),
  ev({ n: 4, inning: 1, side: 'away', batter: 'D', order: 4, result: 'OUT', outsBefore: 2, outsAfter: 3, halfEnded: true, score: { away: 1, home: 0 } }),
  ev({ n: 5, inning: 1, side: 'home', batter: 'X', order: 1, result: '1B', outsBefore: 0, outsAfter: 0, basesAfter: [true, false, false], score: { away: 1, home: 0 } }),
];
// 各区間の開始時刻（秒）: 1打席=ready .15 + pitch .22 + result .23。点が入ると hold .9。半回の終わりは change .5。最後は tail .8
const SMALL_DURATION = 0.6 + 1.5 + 0.6 + 1.1 + 1.4;

test('時間の定数: 1打席は約0.6秒、得点の打席の保持は0.9秒、約12コマ/秒', () => {
  assert.equal(REPLAY.fps, 12);
  assert.ok(Math.abs(REPLAY.ready + REPLAY.pitch + REPLAY.result - 0.6) < 1e-9);
  assert.equal(REPLAY.holdRun, 0.9);
  assert.equal(REPLAY.change, 0.5);
  assert.equal(REPLAY.tail, 0.8);
});

test('手書きの記録: 全体の長さ', () => {
  const tl = buildTimeline(SMALL, NAMES);
  assert.ok(Math.abs(tl.duration - SMALL_DURATION) < 1e-9);
});

test('手書きの記録: 構え（ready）の打席の前の状態と文字', () => {
  const f = buildTimeline(SMALL, NAMES).frameAt(0.05);
  assert.equal(f.idx, 0);
  assert.equal(f.phase, 'ready');
  assert.equal(f.batting, 'away');
  assert.equal(f.batterPose, 'ready');
  assert.equal(f.pitcherPose, 'ready');
  assert.equal(f.ball, null);
  assert.deepEqual(f.hud, { own: 0, opp: 0, outs: 0, bases: [false, false, false] });
  assert.deepEqual(f.caption, { head: '1回表 0アウト ランナーなし', body: '自軍 1番 A' });
});

test('手書きの記録: 投球（pitch）の後半は投手が投げ終わり、ボールが大きい', () => {
  const f = buildTimeline(SMALL, NAMES).frameAt(0.30);
  assert.equal(f.phase, 'pitch');
  assert.equal(f.pitcherPose, 'throw');
  assert.equal(f.batterPose, 'ready');
  assert.ok(f.ball && f.ball.big === true);
  assert.ok(Number.isInteger(f.ball.x) && Number.isInteger(f.ball.y));
  assert.equal(f.hud.outs, 0);            // 結果はまだ出ない
  assert.equal(f.caption.body, '自軍 1番 A');
});

test('手書きの記録: 投球の前半は、ボールが投手の手元に近く、小さい', () => {
  const f = buildTimeline(SMALL, NAMES).frameAt(0.17);
  assert.equal(f.phase, 'pitch');
  assert.equal(f.pitcherPose, 'ready');
  assert.ok(f.ball && f.ball.big === false);
});

test('手書きの記録: 三振の結果（result）: 空振り、アウトが1つ増え、文字に結果が出る', () => {
  const f = buildTimeline(SMALL, NAMES).frameAt(0.50);
  assert.equal(f.phase, 'result');
  assert.equal(f.batterPose, 'swing');
  assert.equal(f.hud.outs, 1);
  assert.deepEqual(f.caption, { head: '1回表 1アウト ランナーなし', body: '自軍 1番 A ― 三振' });
});

test('手書きの記録: 本塁打の結果と、そのあとの保持（hold）で、得点が入り、点の文字が出る', () => {
  const tl = buildTimeline(SMALL, NAMES);
  const r = tl.frameAt(1.10);
  assert.equal(r.phase, 'result');
  assert.equal(r.idx, 1);
  assert.equal(r.hud.own, 1);
  assert.equal(r.caption.body, '自軍 2番 B ― 本塁打 1点！');
  const h = tl.frameAt(1.50);
  assert.equal(h.phase, 'hold');
  assert.equal(h.ball, null);
  assert.equal(h.batterPose, 'swing');
  assert.equal(h.hud.own, 1);
  assert.equal(h.caption.body, '自軍 2番 B ― 本塁打 1点！');
  // 本塁打の前（構え）は、まだ0点
  assert.equal(tl.frameAt(0.70).hud.own, 0);
});

test('手書きの記録: 3アウトのあとの攻守交代（change）は、次の半回の最初の状態で、打つ側が入れ替わる', () => {
  const f = buildTimeline(SMALL, NAMES).frameAt(3.50);
  assert.equal(f.phase, 'change');
  assert.equal(f.idx, 4);
  assert.equal(f.batting, 'home');
  assert.deepEqual(f.hud, { own: 1, opp: 0, outs: 0, bases: [false, false, false] });
  assert.deepEqual(f.caption, { head: '1回裏 0アウト ランナーなし', body: '攻守交代' });
  assert.equal(f.ball, null);
});

test('手書きの記録: 裏の先頭打者（相手の色の側）と、単打の結果の塁の表示', () => {
  const tl = buildTimeline(SMALL, NAMES);
  const r = tl.frameAt(3.85);
  assert.equal(r.phase, 'ready');
  assert.equal(r.batting, 'home');
  assert.equal(r.caption.body, '相手 1番 X');
  const f = tl.frameAt(4.30);
  assert.equal(f.phase, 'result');
  assert.deepEqual(f.hud.bases, [true, false, false]);
  assert.deepEqual(f.caption, { head: '1回裏 0アウト ランナー一塁', body: '相手 1番 X ― 単打' });
});

test('手書きの記録: 最後は「試合終了」で止まり、範囲外の時刻は端に丸められる', () => {
  const tl = buildTimeline(SMALL, NAMES);
  const e = tl.frameAt(5.0);
  assert.equal(e.phase, 'end');
  assert.equal(e.ball, null);
  assert.equal(e.hud.own, 1);
  assert.equal(e.hud.opp, 0);
  assert.equal(e.caption.body, '試合終了');
  assert.deepEqual(tl.frameAt(1e9), tl.frameAt(tl.duration));
  assert.equal(tl.frameAt(1e9).phase, 'end');
  assert.deepEqual(tl.frameAt(-5), tl.frameAt(0));
  assert.deepEqual(tl.frameAt(NaN), tl.frameAt(0));
  assert.equal(tl.frameAt(Infinity).phase, 'end');
});

test('四球は、打者が構えたまま（振らない）。走者の文字が塁に合う', () => {
  const log = [ev({ n: 1, inning: 2, side: 'away', batter: 'A', order: 1, result: 'BB', outsBefore: 1, outsAfter: 1,
    basesBefore: [true, false, true], basesAfter: [true, true, true], score: { away: 0, home: 0 } })];
  const tl = buildTimeline(log, NAMES);
  const ready = tl.frameAt(0.05);
  assert.equal(ready.caption.head, '2回表 1アウト ランナー一、三塁');
  assert.deepEqual(ready.hud.bases, [true, false, true]);
  const r = tl.frameAt(0.15 + 0.22 + 0.12);
  assert.equal(r.phase, 'result');
  assert.equal(r.batterPose, 'ready');
  assert.equal(r.caption.head, '2回表 1アウト ランナー満塁');
  assert.equal(r.caption.body, '自軍 1番 A ― 四球');
});

test('走者の文字: 7通りと、なし', () => {
  const head = bases => {
    const log = [ev({ n: 1, inning: 1, side: 'away', batter: 'A', order: 1, result: 'K', outsBefore: 0, outsAfter: 1, basesBefore: bases, basesAfter: bases })];
    return buildTimeline(log, NAMES).frameAt(0.05).caption.head;
  };
  assert.equal(head([false, false, false]), '1回表 0アウト ランナーなし');
  assert.equal(head([true, false, false]), '1回表 0アウト ランナー一塁');
  assert.equal(head([false, true, false]), '1回表 0アウト ランナー二塁');
  assert.equal(head([false, false, true]), '1回表 0アウト ランナー三塁');
  assert.equal(head([true, true, false]), '1回表 0アウト ランナー一、二塁');
  assert.equal(head([true, false, true]), '1回表 0アウト ランナー一、三塁');
  assert.equal(head([false, true, true]), '1回表 0アウト ランナー二、三塁');
  assert.equal(head([true, true, true]), '1回表 0アウト ランナー満塁');
});

test('結果ごとのボール: 三振は本塁を過ぎて下へ、本塁打は上へ消える、安打は遠くへ行く', () => {
  const one = (result, extra = {}) => buildTimeline([ev({ n: 1, inning: 1, side: 'away', batter: 'A', order: 1, result, outsBefore: 0, outsAfter: 0, ...extra })], NAMES);
  const resStart = REPLAY.ready + REPLAY.pitch;
  const at = (tl, q) => tl.frameAt(resStart + REPLAY.result * q);
  const hr = one('HR', { runs: 1, score: { away: 1, home: 0 } });
  assert.equal(at(hr, 0.97).ball, null);
  assert.ok(at(hr, 0.3).ball && at(hr, 0.3).ball.y < 146);
  const k = one('K', { outsAfter: 1 });
  assert.ok(at(k, 0.5).ball.y >= 146);
  const y = r => at(one(r), 0.9).ball;
  assert.ok(y('OUT'), '凡退の打球');
  assert.ok(y('1B').y < y('OUT').y, '単打は凡退より遠く');
  assert.ok(y('2B').y < y('1B').y, '二塁打は単打より遠く');
});

test('空の記録: 長さ0で、frameAt は end', () => {
  const tl = buildTimeline([], NAMES);
  assert.equal(tl.duration, 0);
  const f = tl.frameAt(0);
  assert.equal(f.phase, 'end');
  assert.equal(f.ball, null);
  assert.deepEqual(f.hud, { own: 0, opp: 0, outs: 0, bases: [false, false, false] });
});

test('記録が配列でないと、エラー', () => {
  assert.throws(() => buildTimeline(null, NAMES), Error);
  assert.throws(() => buildTimeline({}, NAMES), Error);
});

test('チーム名が無くても動く（自軍・相手）', () => {
  const f = buildTimeline(SMALL, {}).frameAt(0.05);
  assert.equal(f.caption.body, '自軍 1番 A');
});

// ---- 実際の試合で ----

const POSES = new Set(['ready', 'swing']);
const PITCH_POSES = new Set(['ready', 'throw']);
const PHASES = new Set(['ready', 'pitch', 'result', 'hold', 'change', 'end']);

function checkTimeline(game, away, home) {
  const tl = buildTimeline(game.log, NAMES);
  assert.ok(Number.isFinite(tl.duration) && tl.duration > 0);
  let lastIdx = 0, lastPhaseStart = -1;
  const step = 1 / REPLAY.fps;
  for (let t = 0; t <= tl.duration + 1; t += step) {
    const f = tl.frameAt(t);
    assert.ok(PHASES.has(f.phase));
    assert.ok(f.idx >= lastIdx, '打席の番号は減らない');
    lastIdx = f.idx;
    assert.ok(POSES.has(f.batterPose) && PITCH_POSES.has(f.pitcherPose));
    assert.ok(f.batting === 'away' || f.batting === 'home');
    assert.ok(f.hud.outs >= 0 && f.hud.outs <= 3);
    assert.equal(f.hud.bases.length, 3);
    assert.ok(f.hud.own >= 0 && f.hud.opp >= 0);
    assert.ok(f.caption.head.length > 0 && f.caption.body.length > 0);
    if (f.ball) {
      assert.ok(Number.isInteger(f.ball.x) && Number.isInteger(f.ball.y));
      assert.ok(f.ball.x >= 0 && f.ball.x < 240 && f.ball.y >= 0 && f.ball.y < 160, '窓の外のボールは出さない');
    }
  }
  const last = tl.frameAt(tl.duration);
  assert.equal(last.phase, 'end');
  assert.equal(last.hud.own, game.score.away);
  assert.equal(last.hud.opp, game.score.home);
  return tl;
}

test('実際の試合（シード1〜20、初期チーム対相手）: 長さは40〜90秒、時間軸が矛盾しない', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const game = playGame(createInitialState(7).team, createOpponentTeam(), createRng(seed));
    const tl = checkTimeline(game);
    assert.ok(tl.duration >= 40 && tl.duration <= 90, `シード${seed}: ${tl.duration.toFixed(1)}秒`);
  }
});

test('実際の試合（能力が離れたチーム）でも、時間軸が矛盾しない', () => {
  for (const [a, b] of [[70, 40], [30, 80], [60, 60]]) for (const seed of [1, 2, 3]) {
    checkTimeline(playGame(makeTeam(a), makeTeam(b), createRng(seed)));
  }
});

test('極端なチーム（全員99対全員1、全員1対全員99）でも、例外が出ず、長さが有限', () => {
  for (const [a, b] of [[99, 1], [1, 99]]) {
    const game = playGame(makeTeam(a), makeTeam(b), createRng(5));
    const tl = checkTimeline(game);
    assert.ok(tl.duration < 600);
  }
});
