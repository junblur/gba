// 守備シフト。打球の結果と、バントの成功率を変える。
// 攻撃では相手のシフト（m.enemyShift）を見て作戦や転がす方向を選び、守備では自軍のシフト（m.ownShift）を選ぶ。
// hit は安打の確率への足し引き（0.05 なら +5%）。vs は、打球の傾向（TENDENCIES）ごとにさらに足す分。
// double は安打のうち二塁打になる割合。dp・sac・score は、併殺・犠牲フライ・単打で2塁から生還する割合に掛ける倍率。
// aims はバントの方向ごとの足し引き。ないシフトは、通常の守備と同じ。
const BASE = { hit: 0, double: 0.22, dp: 1, sac: 1, score: 1 };

export const SHIFTS = {
  normal: { ...BASE, name: '通常の守備', short: '通常' },
  bunt: { ...BASE, name: '軽打封じの陣', short: '軽打', hit: 0.08, aims: { first: -0.25, third: -0.25, push: 0.1 } },
  third: { ...BASE, name: '三塁手が前', short: '三塁前', hit: 0.04, aims: { first: 0.1, third: -0.25, push: 0 } },
  first: { ...BASE, name: '一塁手が前', short: '一塁前', hit: 0.04, aims: { first: -0.25, third: 0.1, push: 0 } },
  dp: { ...BASE, name: '併殺の陣', short: '併殺', hit: 0.02, dp: 2 },
  pull: { ...BASE, name: '左翼集中の陣', short: '引っ張り', hit: 0.04, vs: { pull: -0.11, slugger: -0.08, opposite: 0.06 } },
  shallow: { ...BASE, name: '浅守の陣', short: '浅め', hit: 0.01, vs: { contact: -0.04, slugger: 0.05, pull: 0.03 }, double: 0.34, score: 0.85 },
  deep: { ...BASE, name: '長打警戒', short: '長打', hit: 0.03, vs: { contact: 0.02 }, double: 0.07, sac: 1.1, score: 1.1 },
  in: { ...BASE, name: '前進守備', short: '前進', hit: 0.06, double: 0.3, dp: 0.7, sac: 0.25, score: 0.4, aims: { first: -0.1, third: -0.1, push: -0.1 } },
  five: { ...BASE, name: '5人内野', short: '5人内野', hit: 0.03, vs: { ground: -0.05, slugger: 0.07, pull: 0.03 }, double: 0.42, dp: 1.4, sac: 0.5, score: 0.7, aims: { first: -0.2, third: -0.2, push: -0.2 } },
};
// 左打ちのときは、引っ張りの布陣を右へ寄せるので、名前も変える
export const shiftName = (shiftId, isLeft) => (shiftId === 'pull' && isLeft ? '右翼集中の陣' : SHIFTS[shiftId].name);
export const SIDES = [{ id: 'third', name: '3塁側' }, { id: 'push', name: '押し出し' }, { id: 'first', name: '1塁側' }];
export const BUNTS = { bunt: '送り軽打', squeeze: '決死軽打', safety: '奇襲軽打' };

// 打球の傾向。dp・sac・double は、その傾向での倍率
const TENDENCIES = {
  normal: { dp: 1, sac: 1, double: 1 },
  pull: { dp: 1.1, sac: 1, double: 1.15 },
  slugger: { dp: 0.8, sac: 1.4, double: 1.4 },
  contact: { dp: 0.9, sac: 0.9, double: 0.8 },
  opposite: { dp: 0.8, sac: 0.9, double: 0.8 },
  ground: { dp: 1.5, sac: 0.4, double: 0.6 },
};
// 弾道（打球の軌道。低い1〜高い4）。hit は安打の確率への足し引き、ground は映像でゴロにする割合への足し引き、ほかは倍率
export const DEFAULT_TRAJECTORY = 2;
const TRAJECTORIES = {
  1: { hit: 0, homer: 0.6, double: 0.85, dp: 1.3, sac: 0.7, ground: 0.2 },
  2: { hit: 0, homer: 1, double: 1, dp: 1, sac: 1, ground: 0 },
  3: { hit: 0, homer: 1.25, double: 1.1, dp: 0.9, sac: 1.15, ground: -0.1 },
  4: { hit: -0.005, homer: 1.9, double: 1.15, dp: 0.75, sac: 1.4, ground: -0.2 },
};
export const trajectoryOf = (level) => TRAJECTORIES[level] ?? TRAJECTORIES[DEFAULT_TRAJECTORY];

// 自軍の打者は、選んだ作戦で傾向が決まる
const TACTIC_TENDENCIES = { pull: 'pull', opposite: 'opposite', center: 'contact', contact: 'contact', grounder: 'ground', swing: 'slugger', slash: 'contact', wait: 'contact' };
export const tendencyOf = (tacticId) => TACTIC_TENDENCIES[tacticId] ?? 'normal';

// 相手の打者の型。だれがどの型かは rivals.js で決める。数字は、チームの戦力への上乗せ（弾道 trajectory だけは、低い1〜高い4の値そのもの）
export const BATTER_TYPES = {
  speed: { name: '俊足', tendency: 'ground', trajectory: 1, meet: 0, power: -14, speed: 15, safety: 3 },
  contact: { name: '巧打', tendency: 'contact', trajectory: 2, meet: 6, power: -10 },
  pull: { name: '引っ張り', tendency: 'pull', trajectory: 3, meet: -1, power: 6 },
  slugger: { name: '強打', tendency: 'slugger', trajectory: 4, meet: -6, power: 14 },
  normal: { name: '標準', tendency: 'normal', trajectory: 2, meet: 0, power: 0 },
};

const DP_CHANCE = 0.18; // 三振以外のアウトのうち、併殺になる割合（1塁に走者・2アウト未満）
const SAC_CHANCE = 0.32; // 同じく、犠牲フライになる割合（3塁に走者・2アウト未満）
const SCORE_CHANCE = 0.5; // 単打で、2塁の走者が生還する割合

// 1打席ぶんの、シフトと打者の傾向・弾道による確率。homer だけは、本塁打の確率に掛ける倍率
export function battedBallOdds(shiftId, tendencyId, level = DEFAULT_TRAJECTORY) {
  const shift = SHIFTS[shiftId] ?? SHIFTS.normal;
  const tendency = TENDENCIES[tendencyId] ?? TENDENCIES.normal;
  const trajectory = trajectoryOf(level);
  return {
    hit: shift.hit + (shift.vs?.[tendencyId] ?? 0) + trajectory.hit,
    homer: trajectory.homer,
    double: shift.double * tendency.double * trajectory.double,
    dp: DP_CHANCE * shift.dp * tendency.dp * trajectory.dp,
    sac: SAC_CHANCE * shift.sac * tendency.sac * trajectory.sac,
    score: SCORE_CHANCE * shift.score,
    broken: BROKEN_CHANCE,
  };
}

export const BROKEN_LABEL = '併殺崩レ'; // 1塁の走者は2塁で封殺、打者は1塁に残る。塁の埋まり方は凡退と同じなので、勝ちやすさは変わらない
const BROKEN_CHANCE = 0.2; // 走者が1塁だけの凡退（2死でない）のうちの割合
export const ADVANCE_LABEL = 'ゴロの間に進塁';

// 三振以外のアウトの結果。odds.advance は、ゴロの間に走者が1つ進む割合。occupied は塁に走者がいるか。{ bases, outs, runs, label } を返す
export function resolveOut(occupied, outs, odds, random = Math.random) {
  const [first, second, third] = occupied;
  if (outs < 2 && first && random() < odds.dp) {
    // 1塁の走者と打者がアウト。ノーアウトなら、その間に3塁の走者が生還する
    const scores = third && outs === 0;
    return { bases: [false, false, second || (third && !scores)], outs: 2, runs: scores ? 1 : 0, label: '併殺打' };
  }
  if (outs < 2 && third && random() < odds.sac) return { bases: [first, second, false], outs: 1, runs: 1, label: '犠牲飛球' };
  if (outs < 2 && occupied.some(Boolean) && random() < (odds.advance ?? 0)) return { bases: [false, first, second], outs: 1, runs: third ? 1 : 0, label: ADVANCE_LABEL };
  if (outs < 2 && first && !second && !third && random() < (odds.broken ?? 0)) return { bases: occupied, outs: 1, runs: 0, label: BROKEN_LABEL };
  return { bases: occupied, outs: 1, runs: 0, label: '' };
}

const GOOD_AIM = 0.05;
const BAD_AIM = -0.15;

// 通常の守備での向き不向き。送りバントは走者1塁なら1塁側、2塁にもいれば3塁側が基本
function normalAims(tacticId, bases) {
  if (tacticId === 'safety') return { third: 0.05, push: -0.05, first: -0.05 };
  if (tacticId === 'squeeze') return { third: 0, push: -0.05, first: 0 };
  const best = bases[1] ? 'third' : 'first';
  return { third: -0.1, push: -0.1, first: -0.1, [best]: 0.05 };
}

export function aimBonus(shiftId, side, tacticId, bases) {
  return (SHIFTS[shiftId]?.aims ?? normalAims(tacticId, bases))[side] ?? 0;
}

export function bestSide(shiftId, tacticId, bases) {
  const score = ({ id }) => aimBonus(shiftId, id, tacticId, bases);
  return SIDES.reduce((best, side) => (score(side) > score(best) ? side : best)).id;
}

// 画面に出す、ねらい目かどうかの目安
export function rateAim(bonus) {
  if (bonus >= GOOD_AIM) return 'good';
  return bonus <= BAD_AIM ? 'bad' : 'even';
}

export const isCovered = (bonus) => bonus <= BAD_AIM;

function pickWeighted(entries, random) {
  let rest = random() * entries.reduce((sum, [, weight]) => sum + weight, 0);
  return (entries.find(([, weight]) => (rest -= weight) < 0) ?? entries[0])[0];
}

const STRONG_POWER = 50;
const WEAK_POWER = 36;

// 相手のシフト。場面と打者の力で選ぶ。セーフティバントを見せるほど、三塁手が警戒する
export function pickEnemyShift({ bases, outs, isClose, safetyCount = 0, power = 45, inningNum = 1 }, random = Math.random) {
  const canAdvance = outs < 2 && bases.some(Boolean);
  const entries = [['normal', 8], ['third', 0.5 + safetyCount * 1.5]];
  if (canAdvance) entries.push(['bunt', isClose ? 3 : 1.6], ['third', 0.6], ['first', 1]);
  if (outs < 2 && bases[0]) entries.push(['dp', 2.5]);
  if (outs < 2 && bases[2] && isClose) entries.push(['in', 4], ['five', inningNum >= 9 ? 2 : 0]);
  if (power >= STRONG_POWER) entries.push(['pull', 2.2], ['deep', isClose ? 2 : 0.6]);
  if (power < WEAK_POWER) entries.push(['shallow', 2]);
  return pickWeighted(entries, random);
}

const PLAN_CHANCES = { bunt: 0.14, buntClose: 0.24, squeeze: 0.14, safety: 0.04 };
const SIGN_CHANCES = { real: 0.8, fake: 0.08 }; // バントの気配を見せる割合。ただの構えにも、たまに出る
const ENEMY_USUAL_SIDE = 0.7;

// 相手の打者が次に何をするか。{ tacticId: バントの作戦か null, side, hasSign: バントの気配 }
export function pickEnemyPlan({ bases, outs, isClose, batter }, random = Math.random) {
  const often = batter?.smallBall ?? 1; // 小技の好きな部隊ほど、バントが増える
  let tacticId = null;
  if (outs < 2 && bases[2]) tacticId = random() < PLAN_CHANCES.squeeze * often ? 'squeeze' : null;
  else if (outs < 2 && bases.some(Boolean)) tacticId = random() < (isClose ? PLAN_CHANCES.buntClose : PLAN_CHANCES.bunt) * often ? 'bunt' : null;
  if (!tacticId && random() < PLAN_CHANCES.safety * often * (batter?.safety ?? 1)) tacticId = 'safety';
  const usual = tacticId ? bestSide('normal', tacticId, bases) : null;
  const side = random() < ENEMY_USUAL_SIDE ? usual : SIDES[Math.floor(random() * SIDES.length)].id;
  return { tacticId, side: tacticId ? side : null, hasSign: random() < (tacticId ? SIGN_CHANCES.real : SIGN_CHANCES.fake) };
}

// 守りの場面に合いそうなシフト。画面で印を付けるだけで、当たるとは限らない
export function suggestShifts({ bases, outs, isClose, inningNum, batter, hasSign }) {
  const list = [];
  if (hasSign) list.push('bunt', bases[1] || !bases[0] ? 'third' : 'first');
  if (outs < 2 && bases[2] && isClose) list.push('in', ...(inningNum >= 9 ? ['five'] : []));
  if (outs < 2 && bases[0] && !hasSign) list.push('dp');
  if (batter.tendency === 'pull') list.push('pull');
  if (batter.tendency === 'slugger') list.push(isClose || bases.some(Boolean) ? 'deep' : 'pull');
  if (batter.tendency === 'contact') list.push('shallow');
  return list.length ? list : ['normal'];
}
