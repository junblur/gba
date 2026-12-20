import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../js/rng.js';
import { outcomeProbabilities, plateAppearance, advanceRunners, playGame, createGame, stepPlateAppearance } from '../js/match.js';
import { makeTeam, deepFreeze } from './helpers.js';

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


// ---- 段階3b: 1打席ずつ進める部品と、打席の記録（log） ----

// 最後まで1打席ずつ進める
function stepAll(away, home, rng) {
  const game = createGame(away, home);
  while (!game.done) stepPlateAppearance(game, rng);
  return game;
}
const sumOf = a => a.reduce((x, y) => x + y, 0);

// 打席の記録が、試合の結果と矛盾しないことを調べる
function checkLog(g, teams) {
  const log = g.log;
  assert.ok(log.length >= 54, '9回×2×3アウトなので、最低でも54打席');
  log.forEach((e, i) => assert.equal(e.n, i + 1));
  const halfRuns = { away: [], home: [] };
  let acc = 0, halves = 0;
  const orderNext = { away: 0, home: 0 };
  log.forEach((e, i) => {
    const first = i === 0 || log[i - 1].halfEnded;
    if (first) {
      assert.equal(e.outsBefore, 0);
      assert.deepEqual(e.basesBefore, [false, false, false]);
      acc = 0;
    } else {
      const p = log[i - 1];
      assert.equal(e.outsBefore, p.outsAfter);
      assert.deepEqual(e.basesBefore, p.basesAfter);
      assert.equal(e.inning, p.inning);
      assert.equal(e.side, p.side);
    }
    acc += e.runs;
    const roster = teams[e.side].players;
    assert.equal(e.batter, roster[orderNext[e.side] % roster.length].name);
    assert.equal(e.order, (orderNext[e.side] % roster.length) + 1);
    orderNext[e.side]++;
    assert.ok(['K', 'BB', '1B', '2B', 'HR', 'OUT'].includes(e.result));
    assert.equal(e.pitcher, teams[e.side === 'away' ? 'home' : 'away'].players.find(x => x.pos === '投').name);
    if (e.halfEnded) {
      assert.equal(e.outsAfter, 3);
      assert.deepEqual(e.basesAfter, [false, false, false]);
      halfRuns[e.side].push(acc);
      halves++;
    } else {
      assert.ok(e.outsAfter < 3);
    }
  });
  assert.equal(halves, 18);
  assert.equal(log[log.length - 1].halfEnded, true);
  assert.deepEqual(halfRuns, g.innings);
  assert.deepEqual(log[log.length - 1].score, g.score);
  // 途中の得点は減らない
  for (let i = 1; i < log.length; i++) {
    assert.ok(log[i].score.away >= log[i - 1].score.away && log[i].score.home >= log[i - 1].score.home);
  }
}

test('1打席ずつ進めた結果が、playGame と同じ（点数・回ごとの得点・勝敗・見どころ・乱数の状態）', () => {
  for (const [a, b] of [[50, 50], [70, 40], [30, 80]]) for (const seed of [1, 2, 3]) {
    const r1 = createRng(seed), r2 = createRng(seed);
    const g1 = playGame(makeTeam(a), makeTeam(b), r1);
    const g2 = stepAll(makeTeam(a), makeTeam(b), r2);
    assert.deepEqual(g2.score, g1.score);
    assert.deepEqual(g2.innings, g1.innings);
    assert.deepEqual(g2.highlights, g1.highlights);
    assert.equal(r2.getState(), r1.getState());
    assert.deepEqual(g2.log, g1.log);
  }
});
test('createGame: 最初は1回表、アウトなし、走者なし、記録なしで、終わっていない', () => {
  const g = createGame(makeTeam(50), makeTeam(50));
  assert.equal(g.done, false);
  assert.equal(g.inning, 1);
  assert.equal(g.side, 'away');
  assert.equal(g.outs, 0);
  assert.deepEqual(g.bases, [false, false, false]);
  assert.deepEqual(g.log, []);
});
test('stepPlateAppearance: 1回の呼び出しで打席が1つ進み、記録が1つ増え、その記録を返す', () => {
  const g = createGame(makeTeam(50), makeTeam(50));
  const rng = createRng(1);
  const e = stepPlateAppearance(g, rng);
  assert.equal(g.log.length, 1);
  assert.equal(g.log[0], e);
  assert.equal(e.n, 1);
  assert.equal(e.inning, 1);
  assert.equal(e.side, 'away');
  assert.equal(e.order, 1);
});
test('打席の記録: 番号・状態のつながり・打順・半回の終わり・回ごとの得点・最終の得点が、試合の結果と合う', () => {
  for (const [a, b] of [[50, 50], [70, 40], [30, 80]]) for (const seed of [1, 2, 3]) {
    const teams = { away: makeTeam(a), home: makeTeam(b) };
    const g = playGame(teams.away, teams.home, createRng(seed));
    checkLog(g, teams);
  }
});
test('打席の記録: 極端なチーム（全員99対全員1、全員1対全員99）でも、終わって、結果と合う', () => {
  for (const [a, b] of [[99, 1], [1, 99]]) {
    const teams = { away: makeTeam(a), home: makeTeam(b) };
    const g = playGame(teams.away, teams.home, createRng(5));
    checkLog(g, teams);
    assert.ok(g.log.length < 600, '記録が際限なく増えない');
  }
});
test('終わった試合に stepPlateAppearance を呼ぶと、エラーになり、状態は変わらない', () => {
  const g = stepAll(makeTeam(50), makeTeam(50), createRng(1));
  const n = g.log.length;
  const rng = createRng(1);
  const before = rng.getState();
  assert.throws(() => stepPlateAppearance(g, rng), Error);
  assert.equal(g.log.length, n);
  assert.equal(rng.getState(), before);
});
test('入力のチームを書き換えない（書き換え不可にしても動く）', () => {
  const a = deepFreeze(makeTeam(60)), b = deepFreeze(makeTeam(45));
  assert.doesNotThrow(() => playGame(a, b, createRng(3)));
});
test('同じシードなら、記録も同じ。違うシードなら変わる', () => {
  const run = seed => playGame(makeTeam(60), makeTeam(45), createRng(seed)).log;
  assert.deepEqual(run(11), run(11));
  assert.notDeepEqual(run(11), run(12));
});
test('1打席の処理は1か所: 打席の確率・結果の決め方は変わらない（K・BB・本塁打・二塁打・単打・凡退が、記録に出る）', () => {
  const seen = new Set();
  for (let s = 1; s <= 30; s++) for (const e of playGame(makeTeam(60), makeTeam(45), createRng(s)).log) seen.add(e.result);
  assert.deepEqual([...seen].sort(), ['1B', '2B', 'BB', 'HR', 'K', 'OUT']);
});
