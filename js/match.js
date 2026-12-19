// 試合の進行。打席の確率、走者の進み方、9回の試合。
import { INNINGS } from './config.js';

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// 1打席の、三振(K)・四球(BB)・安打(H)の確率。残りが凡退。
// defenseFielding は、守備側9人の守備の平均。
export function outcomeProbabilities(batter, pitcher, defenseFielding) {
  const K = clamp(0.18 + (pitcher.stats.stuff - batter.stats.contact) / 500, 0.04, 0.45);
  const BB = clamp(0.08 + (50 - pitcher.stats.control) / 400, 0.02, 0.18);
  const H = clamp(
    0.24 + (batter.stats.contact - pitcher.stats.stuff) / 400 - (defenseFielding - 50) / 1000,
    0.08, 0.45);
  return { K, BB, H };
}

// 1打席の結果を決める。乱数は1つ引き、安打のときだけ種類を決めるためにもう1つ引く。
export function plateAppearance(batter, pitcher, defenseFielding, rng) {
  const { K, BB, H } = outcomeProbabilities(batter, pitcher, defenseFielding);
  const u = rng.next();
  if (u < K) return 'K';
  if (u < K + BB) return 'BB';
  if (u < K + BB + H) {
    // 安打のうち、本塁打・二塁打・単打の割合
    const hrShare = clamp(0.10 + batter.stats.power / 500, 0.03, 0.40);
    const doubleShare = 0.20;
    const v = rng.next();
    if (v < hrShare) return 'HR';
    if (v < hrShare + doubleShare) return '2B';
    return '1B';
  }
  return 'OUT';
}

// 走者の進み方。bases[0]が一塁、[1]が二塁、[2]が三塁。打者の分も含めて得点を数える。
// 安打は打った塁の数だけ全員が進む（簡略化）。四球は押し出される走者だけが進む。
export function advanceRunners(bases, outcome) {
  if (outcome === 'BB') {
    const b = [...bases];
    let runs = 0;
    if (b[0]) {
      if (b[1]) {
        if (b[2]) runs = 1;
        b[2] = true;
      }
      b[1] = true;
    }
    b[0] = true;
    return { bases: b, runs };
  }
  const n = { '1B': 1, '2B': 2, 'HR': 4 }[outcome];
  const next = [false, false, false];
  let runs = 0;
  for (let i = 2; i >= 0; i--) {
    if (!bases[i]) continue;
    const target = i + 1 + n; // 進んだ先の塁の番号（4以上は本塁）
    if (target >= 4) runs++; else next[target - 1] = true;
  }
  if (n === 4) runs++; else next[n - 1] = true; // 打者
  return { bases: next, runs };
}

// 守備側9人の守備の平均
function fieldingAverage(team) {
  return team.players.reduce((sum, p) => sum + p.stats.fielding, 0) / team.players.length;
}

// 試合を9回まで行う。away（自チーム）が表、home（相手）が裏。
// 打順は回をまたいで続く。同点は引き分け。
export function playGame(away, home, rng) {
  const teams = { away, home };
  const innings = { away: [], home: [] };
  const order = { away: 0, home: 0 };
  const highlights = [];

  for (let inning = 1; inning <= INNINGS; inning++) {
    for (const side of ['away', 'home']) {
      const offense = teams[side];
      const defense = side === 'away' ? home : away;
      const pitcher = defense.players.find(p => p.pos === '投');
      const fielding = fieldingAverage(defense);

      let outs = 0;
      let bases = [false, false, false];
      let runs = 0;
      // 3アウトになるまで、打席を繰り返す
      while (outs < 3) {
        const batter = offense.players[order[side] % offense.players.length];
        order[side]++;
        const result = plateAppearance(batter, pitcher, fielding, rng);
        if (result === 'K' || result === 'OUT') {
          outs++;
        } else {
          const moved = advanceRunners(bases, result);
          bases = moved.bases;
          runs += moved.runs;
        }
      }
      innings[side].push(runs);
      if (runs > 0) highlights.push(`${inning}回${side === 'away' ? '表' : '裏'} ${runs}点`);
    }
  }

  const sum = a => a.reduce((x, y) => x + y, 0);
  const score = { away: sum(innings.away), home: sum(innings.home) };
  const winner = score.away > score.home ? 'away' : score.away < score.home ? 'home' : 'draw';
  return { score, innings, winner, highlights };
}
