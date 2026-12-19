import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../js/rng.js';
import { outcomeProbabilities, plateAppearance, advanceRunners, playGame } from '../js/match.js';
import { makeTeam } from './helpers.js';

// aの勝率（引き分けを除く）と、aの平均得点を求める
const rate = (a, b, n) => {
  let w = 0, l = 0, runs = 0;
  for (let s = 1; s <= n; s++) {
    const g = playGame(makeTeam(a), makeTeam(b), createRng(s * 7919));
    runs += g.score.away;
    if (g.winner === 'away') w++; else if (g.winner === 'home') l++;
  }
  return { winRate: w / (w + l), avgRuns: runs / n };
};

test('走者の進み方', () => {
  assert.deepEqual(advanceRunners([true, true, true], 'HR'), { bases: [false, false, false], runs: 4 });
  assert.deepEqual(advanceRunners([true, true, true], 'BB'), { bases: [true, true, true], runs: 1 });
  assert.deepEqual(advanceRunners([true, false, false], 'BB'), { bases: [true, true, false], runs: 0 });
  assert.deepEqual(advanceRunners([false, true, false], 'BB'), { bases: [true, true, false], runs: 0 });
  assert.deepEqual(advanceRunners([true, false, false], '2B'), { bases: [false, true, true], runs: 0 });
  assert.deepEqual(advanceRunners([false, false, true], '1B'), { bases: [true, false, false], runs: 1 });
  assert.deepEqual(advanceRunners([false, true, false], '1B'), { bases: [true, false, true], runs: 0 });
  assert.deepEqual(advanceRunners([false, true, false], '2B'), { bases: [false, true, false], runs: 1 });
});
test('確率: 能力が1・50・99のどの組み合わせでも、各確率は0以上で、K+BB+Hは0.9以下', () => {
  const vals = [1, 50, 99];
  for (const c of vals) for (const s of vals) for (const ctl of vals) for (const f of vals) {
    const p = outcomeProbabilities(
      { stats: { contact: c, power: c } }, { stats: { stuff: s, control: ctl } }, f);
    assert.ok(p.K >= 0 && p.BB >= 0 && p.H >= 0 && p.K + p.BB + p.H <= 0.9);
  }
});
test('打席の結果は6種類のどれか', () => {
  const t = makeTeam(50), r = createRng(3), ok = new Set(['K', 'BB', '1B', '2B', 'HR', 'OUT']);
  for (let i = 0; i < 500; i++) assert.ok(ok.has(plateAppearance(t.players[1], t.players[0], 50, r)));
});
test('同じシードなら同じ試合', () => {
  assert.deepEqual(playGame(makeTeam(50), makeTeam(50), createRng(11)),
                   playGame(makeTeam(50), makeTeam(50), createRng(11)));
});
test('9回まで行い、得点は合計と一致し、勝敗は点数と一致する', () => {
  for (let s = 1; s <= 200; s++) {
    const g = playGame(makeTeam(50), makeTeam(50), createRng(s));
    assert.equal(g.innings.away.length, 9); assert.equal(g.innings.home.length, 9);
    assert.equal(g.score.away, g.innings.away.reduce((a, b) => a + b, 0));
    assert.equal(g.score.home, g.innings.home.reduce((a, b) => a + b, 0));
    const w = g.score.away > g.score.home ? 'away' : g.score.away < g.score.home ? 'home' : 'draw';
    assert.equal(g.winner, w);
    const scoring = [...g.innings.away, ...g.innings.home].filter(x => x > 0).length;
    assert.equal(g.highlights.length, scoring);
  }
});
test('9回で同点なら引き分け（全員99の試合で確かめる）', () => {
  let ties = 0;
  for (let s = 1; s <= 500; s++) {
    const g = playGame(makeTeam(99), makeTeam(99), createRng(s));
    if (g.score.away === g.score.home) { ties++; assert.equal(g.winner, 'draw'); }
  }
  assert.ok(ties > 0);
});
test('極端な能力（全員1、全員99）でも必ず終わり、得点は0以上の整数', () => {
  for (const [a, b] of [[1, 1], [99, 99], [1, 99], [99, 1]]) {
    const g = playGame(makeTeam(a), makeTeam(b), createRng(5));
    assert.ok(Number.isInteger(g.score.away) && g.score.away >= 0);
    assert.ok(Number.isInteger(g.score.home) && g.score.home >= 0);
  }
});
test('同じ力（50対50）: 勝率は0.45〜0.55、平均得点は3.5〜5.5', () => {
  const r = rate(50, 50, 2000);
  assert.ok(r.winRate > 0.45 && r.winRate < 0.55);
  assert.ok(r.avgRuns > 3.5 && r.avgRuns < 5.5);
});
test('強いチーム（65対50）の勝率は0.70より上', () => {
  assert.ok(rate(65, 50, 2000).winRate > 0.70);
});
test('弱いチーム（35対50）の勝率は0.20未満', () => {
  assert.ok(rate(35, 50, 2000).winRate < 0.20);
});
