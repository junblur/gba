// 足とバントの作戦（送りバント・スクイズ・盗塁・エンドラン・セーフティバント）の、使える場面と結果。
// 塁は [1塁, 2塁, 3塁] の並びで、走者の名前か null が入る。確率はすべて RATES で調整する。

import { aimBonus, bestSide, isCovered } from './shift.js';

const AVERAGE = 50;
const BASE_LV = 4;

const RATES = {
  bunt: { base: 0.8, meet: 0.004, lv: 0.04, min: 0.35, max: 0.95, leadOut: 0.5 },
  squeeze: { base: 0.55, meet: 0.004, lv: 0.04, min: 0.25, max: 0.85 },
  steal: { base: 0.62, speed: 0.007, lv: 0.04, min: 0.2, max: 0.93 },
  // エンドラン: miss=空振り、doublePlay=併殺、hitBonus=守りの穴でふえる安打
  hitAndRun: { miss: 0.16, meet: 0.003, lv: 0.015, minMiss: 0.05, maxMiss: 0.35, safeOnMiss: 0.5, doublePlay: 0.14, hitBonus: 0.08, double: 0.22 },
  safety: { base: 0.3, speed: 0.006, meet: 0.002, lv: 0.03, min: 0.08, max: 0.65 },
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function rate({ base, meet = 0, speed = 0, lv = 0, min, max }, stats, bonus = 0) {
  return clamp(
    base + bonus + (stats.meet - AVERAGE) * meet + (stats.speed - AVERAGE) * speed + (stats.lv - BASE_LV) * lv,
    min,
    max,
  );
}

const canRun = ([first, second, third]) => Boolean((first && !second) || (second && !third));

const USABLE = {
  bunt: ({ bases: [first, second, third], outs }) => outs < 2 && !third && Boolean(first || second),
  squeeze: ({ bases, outs }) => outs < 2 && Boolean(bases[2]),
  steal: ({ bases }) => canRun(bases),
  hit_and_run: ({ bases }) => canRun(bases),
  safety: () => true,
  slash: ({ bases: [first, second], outs }) => outs < 2 && Boolean(first || second), // バントのありそうな場面だけ
};

// ほかの作戦は、いつでも使える
export function isTacticUsable(id, scene) {
  return USABLE[id]?.(scene) ?? true;
}

// 走者全員を step だけ進める。batterBase は打者が着く塁（0 はアウト）
function advance(bases, step, batterName = null, batterBase = 0) {
  const next = [null, null, null];
  let runs = 0;
  bases.forEach((runner, i) => {
    if (!runner) return;
    if (i + step >= 3) runs += 1;
    else next[i + step] = runner;
  });
  if (batterBase > 3) runs += 1;
  else if (batterBase > 0) next[batterBase - 1] = batterName;
  return { bases: next, runs };
}

// 次の塁が空いている、いちばん前の走者
export function runnerToGo([first, second, third]) {
  return second && !third ? { name: second, from: 1 } : { name: first, from: 0 };
}

const without = (bases, index) => bases.map((runner, i) => (i === index ? null : runner));

// 走者が走る。成功なら1つ進み、失敗ならアウト。3塁の走者は動かない
function run(bases, isSafe) {
  const { from } = runnerToGo(bases);
  const next = [null, null, bases[2]];
  if (isSafe) next[from + 1] = bases[from];
  // 1・2塁のときは、1塁の走者も一緒に2塁へ進む
  if (from === 1 && bases[0]) next[1] = bases[0];
  return next;
}

// バントの作戦の構え方（batting_form.js の BUNT_TURN）
const BUNT_STYLES = { bunt: 'bunt', squeeze: 'bunt', safety: 'safety' };

// ころがった先。絵（duel_motion.js の BUNT_PATHS）と結果の文章に使う
const AIMS = { first: '1塁側へ', third: '3塁側へ', gap: '投手と野手の間へ', push: '内野手の間へ', pitcher: '投手の正面へ', pop: '' };
const SAFETY_AIM_SHARE = 0.6; // セーフティはもとの成功率が低いので、方向の効き目も小さくする

// ねらった方向と、シフトによる成功率の足し引き。方向を選んでいなければ、いちばん良い方向にする
function readAim(id, { bases, shift = 'normal', side }) {
  const aim = side ?? bestSide(shift, id, bases);
  return { aim, bonus: aimBonus(shift, aim, id, bases) };
}

function ballFor(id, { aim, bonus }, { isGood, isPop }) {
  if (isPop) return 'pop';
  if (!isGood && !isCovered(bonus)) return 'pitcher'; // 守りが薄い所をねらったのに、投手の正面へ行ってしまった
  if (aim !== 'push') return aim;
  return id === 'safety' ? 'push' : 'gap';
}

const PLAYS = {
  bunt({ bases, batterName, stats }, random, bonus) {
    if (random() < rate(RATES.bunt, stats, bonus)) {
      return { label: '送り軽打成功！', isGood: true, outs: 1, ...advance(bases, 1) };
    }
    if (random() < RATES.bunt.leadOut) {
      const lead = bases[1] ? 1 : 0;
      return { label: '走者ひけ…', outs: 1, outAt: lead, ...advance(without(bases, lead), 1, batterName, 1) };
    }
    return { label: '軽打失敗…', outs: 1, bases, runs: 0, isPop: true };
  },

  squeeze({ bases, batterName, stats }, random, bonus) {
    if (random() < rate(RATES.squeeze, stats, bonus)) {
      return { label: '決死軽打成功！', isGood: true, outs: 1, ...advance(bases, 1) };
    }
    const [first, second] = bases;
    return { label: '決死軽打失敗…', outs: 1, outAt: 2, bases: [batterName, first || second, first && second ? second : null], runs: 0 };
  },

  steal({ bases, stats, speedOf, guard = 0 }, random) {
    const isSafe = random() < rate(RATES.steal, { ...stats, speed: speedOf(runnerToGo(bases).name) }, -guard);
    const word = bases[0] && bases[1] ? '重盗' : '奪塁'; // 一・二塁なら、2人が同時に走る
    return {
      label: `${word}${isSafe ? '成功！' : '失敗…'}`, isGood: isSafe, keepsBatter: true,
      actor: runnerToGo(bases).name, outs: isSafe ? 0 : 1, bases: run(bases, isSafe), runs: 0,
    };
  },

  hit_and_run({ bases, outs, batterName, stats, speedOf, guard = 0, hitProb, hrProb }, random) {
    const r = RATES.hitAndRun;
    const missProb = clamp(r.miss - (stats.meet - AVERAGE) * r.meet - (stats.lv - BASE_LV) * r.lv, r.minMiss, r.maxMiss);
    const roll = random();
    if (roll < missProb) {
      const { name } = runnerToGo(bases);
      const isSafe = random() < rate(RATES.steal, { ...stats, speed: speedOf(name) }, -guard) * r.safeOnMiss;
      return {
        label: isSafe ? '空振り、走者は奪塁成功' : '空振り、走者は奪塁失敗…', isGood: isSafe, keepsBatter: true,
        actor: batterName, outs: isSafe ? 0 : 1, bases: run(bases, isSafe), runs: 0,
      };
    }
    if (roll < missProb + r.doublePlay) {
      const { from } = runnerToGo(bases);
      return { label: outs < 2 ? '走打失敗、併殺…' : '走打失敗…', outs: outs < 2 ? 2 : 1, outAt: outs < 2 ? from : null, bases: without(bases, from), runs: 0 };
    }
    if (roll < missProb + r.doublePlay + hitProb + r.hitBonus) {
      if (random() < hrProb) return { kind: 'homerun', label: '走打が本塁打！', isGood: true, outs: 0, ...advance(bases, 4, batterName, 4) };
      const reached = random() < r.double ? 2 : 1;
      return {
        kind: reached === 2 ? 'double' : 'single', label: '走打成功！', isGood: true, outs: 0,
        ...advance(bases, reached + 1, batterName, reached),
      };
    }
    // 走者がもう走っているので、ゴロの間に進む。3つ目のアウトなら点は入らない
    const moved = advance(bases, 1);
    return outs < 2
      ? { label: 'ゴロの間に進塁', isGood: true, outs: 1, ...moved }
      : { label: '内野ゴロ…', outs: 1, bases, runs: 0 };
  },

  safety({ bases, batterName, stats }, random, bonus) {
    if (random() < rate(RATES.safety, stats, bonus * SAFETY_AIM_SHARE)) {
      return { kind: 'single', label: '奇襲軽打成功！', isGood: true, outs: 0, ...advance(bases, 1, batterName, 1) };
    }
    return { label: isCovered(bonus) ? '読まれていた…' : '奇襲軽打失敗…', outs: 1, bases, runs: 0 };
  },
};

// scene.guard は捕手が走者を刺す力、scene.shift は相手の守備シフト、scene.side はバントを転がす方向（どちらも shift.js）。
// 作戦の結果。使えない場面や、ほかの作戦なら null（ふつうの打席にする）。
// { kind, label, isGood, keepsBatter, actor, outs, outAt, bases, runs } を返す。outAt は、打者のほかにアウトになった走者のいた塁（0〜2）。keepsBatter なら同じ打者で続ける。bunt は、バントの絵の選び方
// 走者を動かす作戦か（バント・盗塁など）。自操作式でも、今までどおりに進める
export const isSmallBall = (id) => Object.hasOwn(PLAYS, id);

export function playSmallBall(id, scene, random = Math.random) {
  if (!PLAYS[id] || !isTacticUsable(id, scene)) return null;
  const style = BUNT_STYLES[id];
  const target = style ? readAim(id, scene) : null;
  const { isPop, ...result } = PLAYS[id](scene, random, target?.bonus);
  const play = { kind: 'out', isGood: false, keepsBatter: false, actor: scene.batterName, aimText: '', ...result };
  if (!style) return play;
  const ball = ballFor(id, target, { isGood: play.isGood, isPop });
  return { ...play, aimText: AIMS[ball], bunt: { style, ball } };
}

// ふつうの打席のあとの走者。走る順番は変わらないので、前の走者から得点の数だけ抜き、残りを塁に当てはめる
export function placeRunners(before, batterName, occupied, runs) {
  const order = [batterName, ...before.filter(Boolean)];
  const left = order.slice(0, order.length - runs);
  const queue = left.slice(left.length - occupied.filter(Boolean).length);
  return occupied.map((isOn) => (isOn ? queue.shift() ?? null : null));
}
