// 隠し球。返球したふりをして、野手が球を隠し持ち、塁を離れた走者に触れる。1試合に1回だけ。走者に、すきがあるときだけ使える。数字はすべてここで調整する
import { basesOf, carryOn, moveRunners, plateOf } from './pickoff.js';
import { notePlay } from './player_record.js';
import { getRunnerList, getRunnerNames } from './runners.js';

export const HIDDEN = {
  out: 0.3, // 刺せる割合
  picked: 0.15, // 牽制で戻ったばかりの走者（返球したと思いこみやすい）
  arrived: 0.08, // 出たばかりの走者（土を払って、気がゆるむ）
  balk: 0.12, // 球を持たない投手が、投手板を踏んでしまう割合（ボーク。走者が全員1つ進む）
  cheer: 6, batters: 3, // 見破られたとき、勢いづく打者の数と、巧打に足す数
};
const COVERS = ['一', '遊', '三'];
const ARRIVED = ['single', 'double', 'triple', 'walk', 'error'];

const hasPicked = (m) => m.pickTries?.key === plateOf(m) && m.pickTries.count > 0; // この打席に牽制した
const hasArrived = (m) => ARRIVED.includes(m.lastKinds?.enemy) && !hasPicked(m); // 前の打者が、出たばかり

// ねらう塁（0〜2）。牽制のあとなら、その塁。出たばかりの走者なら、いちばんうしろの走者
export function hiddenTarget(m) {
  if (hasPicked(m)) return m.pickTries.base ?? null;
  return getRunnerList(m.runners ?? 'なし').findIndex(Boolean);
}
export function canHide(m) {
  if (m.done || m.half !== 'bottom' || m.hasHidden || m.isGuest || !(hasPicked(m) || hasArrived(m))) return false;
  const base = hiddenTarget(m);
  return base !== null && base >= 0 && Boolean(getRunnerList(m.runners)[base]);
}
export const hiddenRate = (m) => HIDDEN.out + (hasPicked(m) ? HIDDEN.picked : HIDDEN.arrived);
export const reasonOf = (m) => (hasPicked(m) ? '牽制のすぐあとで、走者は返球したと思っている' : '塁に出たばかりで、走者の気がゆるんでいる');

// 隠し球をする。結果（'out'・'seen'（見破られた）・'balk'）を返す。hands は { redraw, advance }
export function orderHidden(m, pitcher, hands, random = Math.random) {
  if (!canHide(m)) return null;
  const base = hiddenTarget(m);
  const roll = random();
  const rate = hiddenRate(m);
  const kind = roll < rate ? 'out' : roll < rate + HIDDEN.balk ? 'balk' : 'seen';
  const runner = getRunnerNames(m)[base] ?? '走者';
  m.hasHidden = true;
  m.hidden = { kind, base, runner, pitcher: pitcher?.name, cover: COVERS[base], runs: 0 };
  if (kind === 'seen') {
    m.moves = [...(m.moves ?? []), { id: 'exposed', name: '見破リ', who: '', half: m.half, left: HIDDEN.batters, isShared: true, isMessage: true, inning: m.inningNum, effect: { enemyMeet: HIDDEN.cheer } }];
    m.logs.push(`${m.inning}：隠し球は、${runner}に見破られた！ 敵が勢いづく。（次の${HIDDEN.batters}人の巧打+${HIDDEN.cheer}）`);
    return kind;
  }
  m.hidden.runs = moveRunners(m, base, kind === 'balk' ? 'wild' : 'out');
  notePlay(m, { isOwnBatting: false, keepsBatter: true, outs: Number(kind === 'out'), runs: m.hidden.runs, pitcher: pitcher?.name });
  m.logs.push(kind === 'out' ? `${m.inning}：隠し球！ ${basesOf(base)}の${runner}を刺した！（${m.outs}死）` : `${m.inning}：球を持たない投手が投手板を踏み、反則投球（ボーク）！ 走者が進む！`);
  carryOn(m, hands);
  return kind;
}
