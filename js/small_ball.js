// 足とバントの作戦（送りバント・スクイズ・盗塁・エンドラン・セーフティバント）の、使える場面と結果。
// 塁は [1塁, 2塁, 3塁] の並びで、走者の名前か null が入る。確率はすべて RATES で調整する。

const AVERAGE = 50;
const BASE_LV = 4;

const RATES = {
  bunt: { base: 0.72, meet: 0.004, lv: 0.04, min: 0.35, max: 0.95, leadOut: 0.5 },
  squeeze: { base: 0.55, meet: 0.004, lv: 0.04, min: 0.25, max: 0.85 },
  steal: { base: 0.62, speed: 0.007, lv: 0.04, min: 0.2, max: 0.93 },
  // エンドラン: miss=空振り、doublePlay=併殺、hitBonus=守りの穴でふえる安打
  hitAndRun: { miss: 0.16, meet: 0.003, lv: 0.015, minMiss: 0.05, maxMiss: 0.35, safeOnMiss: 0.5, doublePlay: 0.14, hitBonus: 0.08, double: 0.22 },
  // セーフティバント: read=読まれる割合。同じ試合で使うたびに readStep ずつふえる
  safety: { base: 0.36, speed: 0.006, meet: 0.002, lv: 0.03, min: 0.1, max: 0.65, read: 0.2, readStep: 0.2, maxRead: 0.8, readPenalty: 0.3 },
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function rate({ base, meet = 0, speed = 0, lv = 0, min, max }, stats) {
  return clamp(
    base + (stats.meet - AVERAGE) * meet + (stats.speed - AVERAGE) * speed + (stats.lv - BASE_LV) * lv,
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
function runnerToGo([first, second, third]) {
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

// ころがす先。絵と結果の文章に使い、成功率は変えない
const AIMS = { first: '1塁側へ', third: '3塁側へ', gap: '投手と野手の間へ', push: '内野手の間へ', pitcher: '投手の正面へ', pop: '' };
const GAP_SHARE = 0.5; // 終盤の接戦は相手も前に出てくるので、投手と野手の間をねらう割合
const SAFETY_AIMS = [{ aim: 'third', share: 0.7 }, { aim: 'push', share: 0.15 }, { aim: 'first', share: 0.15 }];

function pickSafetyAim(random) {
  let rest = random();
  return (SAFETY_AIMS.find(({ share }) => (rest -= share) < 0) ?? SAFETY_AIMS[0]).aim;
}

const AIM_OF = {
  // 走者1塁なら1塁側、2塁にもいれば3塁側（塁をあけられない野手のほう）
  bunt({ bases, isClose }, { isLeadOut }, random) {
    if (isLeadOut) return 'pitcher';
    if (isClose && random() < GAP_SHARE) return 'gap';
    return bases[1] ? 'third' : 'first';
  },
  squeeze: (scene, { isGood }, random) => (isGood ? (random() < 0.5 ? 'first' : 'third') : 'pitcher'),
  // 3塁線が基本。読まれずに失敗したときは、投手の正面へ行ってしまった
  safety: (scene, { isGood, isRead }, random) => (isGood || isRead ? pickSafetyAim(random) : 'pitcher'),
};

const PLAYS = {
  bunt({ bases, batterName, stats }, random) {
    if (random() < rate(RATES.bunt, stats)) {
      return { label: '送りバント成功！', isGood: true, outs: 1, ...advance(bases, 1) };
    }
    if (random() < RATES.bunt.leadOut) {
      const lead = bases[1] ? 1 : 0;
      return { label: '走者アウト…', isLeadOut: true, outs: 1, ...advance(without(bases, lead), 1, batterName, 1) };
    }
    return { label: 'バント失敗…', outs: 1, bases, runs: 0, isPop: true };
  },

  squeeze({ bases, batterName, stats }, random) {
    if (random() < rate(RATES.squeeze, stats)) {
      return { label: 'スクイズ成功！', isGood: true, outs: 1, ...advance(bases, 1) };
    }
    const [first, second] = bases;
    return { label: 'スクイズ失敗…', outs: 1, bases: [batterName, first || second, first && second ? second : null], runs: 0 };
  },

  steal({ bases, stats, speedOf }, random) {
    const isSafe = random() < rate(RATES.steal, { ...stats, speed: speedOf(runnerToGo(bases).name) });
    return {
      label: isSafe ? '盗塁成功！' : '盗塁失敗…', isGood: isSafe, keepsBatter: true,
      actor: runnerToGo(bases).name, outs: isSafe ? 0 : 1, bases: run(bases, isSafe), runs: 0,
    };
  },

  hit_and_run({ bases, outs, batterName, stats, speedOf, hitProb, hrProb }, random) {
    const r = RATES.hitAndRun;
    const missProb = clamp(r.miss - (stats.meet - AVERAGE) * r.meet - (stats.lv - BASE_LV) * r.lv, r.minMiss, r.maxMiss);
    const roll = random();
    if (roll < missProb) {
      const { name } = runnerToGo(bases);
      const isSafe = random() < rate(RATES.steal, { ...stats, speed: speedOf(name) }) * r.safeOnMiss;
      return {
        label: isSafe ? '空振り、走者は盗塁成功' : '空振り、走者は盗塁死…', isGood: isSafe, keepsBatter: true,
        actor: batterName, outs: isSafe ? 0 : 1, bases: run(bases, isSafe), runs: 0,
      };
    }
    if (roll < missProb + r.doublePlay) {
      const { from } = runnerToGo(bases);
      return { label: outs < 2 ? 'エンドラン失敗、併殺…' : 'エンドラン失敗…', outs: outs < 2 ? 2 : 1, bases: without(bases, from), runs: 0 };
    }
    if (roll < missProb + r.doublePlay + hitProb + r.hitBonus) {
      if (random() < hrProb) return { kind: 'homerun', label: 'エンドランが本塁打！', isGood: true, outs: 0, ...advance(bases, 4, batterName, 4) };
      const reached = random() < r.double ? 2 : 1;
      return {
        kind: reached === 2 ? 'double' : 'single', label: 'エンドラン成功！', isGood: true, outs: 0,
        ...advance(bases, reached + 1, batterName, reached),
      };
    }
    // 走者がもう走っているので、ゴロの間に進む。3つ目のアウトなら点は入らない
    const moved = advance(bases, 1);
    return outs < 2
      ? { label: 'ゴロの間に進塁', isGood: true, outs: 1, ...moved }
      : { label: '内野ゴロ…', outs: 1, bases, runs: 0 };
  },

  safety({ bases, batterName, stats, safetyCount }, random) {
    const r = RATES.safety;
    const isRead = random() < Math.min(r.maxRead, r.read + safetyCount * r.readStep);
    if (random() < rate(r, stats) * (isRead ? r.readPenalty : 1)) {
      return { kind: 'single', label: 'セーフティ成功！', isGood: true, outs: 0, ...advance(bases, 1, batterName, 1) };
    }
    return { label: isRead ? '読まれていた…' : 'セーフティ失敗…', outs: 1, bases, runs: 0, isRead };
  },
};

// 作戦の結果。使えない場面や、ほかの作戦なら null（ふつうの打席にする）。
// { kind, label, isGood, keepsBatter, actor, outs, bases, runs } を返す。keepsBatter なら同じ打者で続ける。bunt は、バントの絵の選び方
export function playSmallBall(id, scene, random = Math.random) {
  if (!PLAYS[id] || !isTacticUsable(id, scene)) return null;
  const { isPop, isLeadOut, isRead, ...result } = PLAYS[id](scene, random);
  const style = BUNT_STYLES[id];
  const play = { kind: 'out', isGood: false, keepsBatter: false, actor: scene.batterName, aimText: '', ...result };
  if (!style) return play;
  const ball = isPop ? 'pop' : AIM_OF[id](scene, { isGood: play.isGood, isLeadOut, isRead }, random);
  return { ...play, aimText: AIMS[ball], bunt: { style, ball } };
}

// ふつうの打席のあとの走者。走る順番は変わらないので、前の走者から得点の数だけ抜き、残りを塁に当てはめる
export function placeRunners(before, batterName, occupied, runs) {
  const order = [batterName, ...before.filter(Boolean)];
  const left = order.slice(0, order.length - runs);
  const queue = left.slice(left.length - occupied.filter(Boolean).length);
  return occupied.map((isOn) => (isOn ? queue.shift() ?? null : null));
}
