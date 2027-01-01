// 粘る作戦「消耗戦」（待球）と、バントの構えから打つ作戦「偽装軽打」（バスター）。味方は作戦の札で、敵はねらい（m.enemyPlan）で使う。
// どちらも、ふつうの打席の確率を変えるだけで、走者は動かさない。数字はすべてここで調整する
import { tire } from './pitcher_stamina.js';

export const WAIT = 'wait';
export const SLASH = 'slash';

const WAITING = { walk: 1.7, walkAdd: 0.03, hit: 0.86, homer: 0.35, strikeout: 0.03, hunted: 0.05 }; // hunted は、守る側が「三振を狙え」を選んでいたとき
// 偽装軽打。drawn は、前に出ている守りごとの、安打の確率への足し分（守りの形そのものの分は shift.js）
const SLASHING = { hit: 0.94, homer: 0.2, strikeout: 0.01, drawn: { bunt: 0.22, in: 0.18, third: 0.14, first: 0.14, shallow: 0.03 } };
const FOE = {
  slash: 0.3, // 敵がバントをするつもりのとき、偽装軽打に変える割合
  wait: 0.07, minStamina: 35, until: 7, // 敵が粘る割合。こちらの投手に元気がある、早い回だけ
};

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// いまの打席で、打つ側が使っている作戦。どちらでもなければ null
export function feintOf(m, tactic) {
  const id = m.half === 'top' ? tactic?.id : tactic && m.enemyPlan?.tacticId;
  return id === WAIT || id === SLASH ? id : null;
}

// 確率を変える。shift は守りの形、defense は守る側の作戦（敵が打つときだけ）
export function bendFeint(feint, rates, shift, defense = null) {
  if (feint === WAIT) return {
    strikeout: clamp(rates.strikeout + WAITING.strikeout + (defense === 'strikeout' ? WAITING.hunted : 0), 0, 0.55), hit: rates.hit * WAITING.hit, homer: rates.homer * WAITING.homer, walk: rates.walk * WAITING.walk + WAITING.walkAdd,
  };
  if (feint === SLASH) return { strikeout: rates.strikeout + SLASHING.strikeout, hit: clamp(rates.hit * SLASHING.hit + (SLASHING.drawn[shift] ?? 0), 0, 0.68), homer: rates.homer * SLASHING.homer, walk: rates.walk };
  return rates;
}

// 敵のねらいを決めたあとに、偽装軽打か消耗戦へ変える。バントの気配（hasSign）は、そのまま見せる
export function twistPlan(m, plan, random = Math.random) {
  if (m.half !== 'bottom' || !plan) return plan;
  if (plan.tacticId === 'bunt' && random() < FOE.slash) return { ...plan, tacticId: SLASH, side: null };
  if (!plan.tacticId && !plan.hasSign && !plan.hasRunSign && m.inningNum <= FOE.until && m.stamina.team >= FOE.minStamina && random() < FOE.wait) return { ...plan, tacticId: WAIT, side: null, hasWaitSign: true };
  return plan;
}

const NAMES = { [WAIT]: '消耗戦', [SLASH]: '偽装軽打' };
// 打席に効かせる。粘られた投手は、打者2人分疲れる。forms には、軽打の構えから打つ目印を付ける。labels は、結果の文章に添える言葉。変えた確率を返す
export function useFeint(m, feint, rates, { tactic, forms, labels, stat }) {
  const isOwn = m.half === 'top';
  const side = isOwn ? 'enemy' : 'team';
  if (feint === WAIT) m.stamina[side] = tire(m.stamina[side], stat);
  if (feint === SLASH) forms.batter.isSlash = true;
  labels.push(NAMES[feint]);
  return bendFeint(feint, rates, isOwn ? m.enemyShift : m.ownShift, isOwn ? null : tactic.id);
}
