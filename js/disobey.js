// 弱点「命令違反」。選んだ作戦の代わりに、手札の別の作戦を勝手に使う
import { abilitiesOf } from './match_abilities.js';
import { hasSuppressRed } from './matchup.js';
import { BUNTS } from './shift.js';
import { isSmallBall } from './small_ball.js';

const DISOBEY_CHANCE = 0.15;
const isPlain = (tacticId) => !isSmallBall(tacticId) && !(tacticId in BUNTS); // 奪塁・走打・軽打は、進み方が違うので外す

// 実際に使う作戦と、知らせる紙（従ったときは null）。打席ごとに決めてある乱数を使うので、選び直しても結果は変わらない
export function obeyOrder(m, batter, tacticId) {
  const obeyed = { tacticId, notice: null };
  const weakness = abilitiesOf(batter).find(({ trigger }) => trigger === 'disobey');
  if (m?.half !== 'top' || !weakness || hasSuppressRed(m) || !isPlain(tacticId)) return obeyed;
  const roll = m.pitchRoll?.[1] ?? 1;
  const others = (m.tactics ?? []).filter(({ id }) => id !== tacticId && isPlain(id));
  if (roll >= DISOBEY_CHANCE || others.length === 0) return obeyed;
  const { id, name } = others[Math.floor((roll / DISOBEY_CHANCE) * others.length)];
  return { tacticId: id, notice: { title: `${weakness.name}！`, detail: `${batter.name}は${name}`, text: `「${weakness.name}」${batter.name}は、勝手に${name}！` } };
}
