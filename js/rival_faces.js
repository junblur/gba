// 対戦相手の顔。試合の初めに、9人へ2種類をランダムに振り分ける。その試合のあいだは変えない（絵は rival_art.js）。
// 専用の絵がある宿敵（rivals.js の look）は、いつもその顔にする。
import { enemyBatterOf, rivalTeam } from './rivals.js';

export const RIVAL_FACES = ['sleepy', 'round']; // 眠そうな目と、丸い目
const TEAM_SIZE = 9;

// 片方に偏らないよう、2種類を交互に並べた9人分を混ぜる
export function rollRivalFaces(random = Math.random) {
  const first = random() < 0.5 ? 0 : 1;
  return Array.from({ length: TEAM_SIZE }, (_, i) => ({ face: RIVAL_FACES[(i + first) % RIVAL_FACES.length], order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ face }) => face);
}

// 画面で顔が見える相手。自軍の攻撃中は捕手、守備中は打者。記録がない途中のセーブでは、打順で交互にする
export function rivalFaceOnField(m) {
  return rivalFaceOf(m, m.half === 'top' ? rivalTeam(m.enemyTeam).players.find(({ pos }) => pos === '捕') : enemyBatterOf(m));
}
// 相手の1人の顔
export function rivalFaceOf(m, player) {
  const index = player.spot - 1;
  return player.look ?? m.enemyFaces?.[index] ?? RIVAL_FACES[index % RIVAL_FACES.length];
}
