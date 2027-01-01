// 好守備の大写し（fine_view.js・save_view.js）で使う、絵の部品。投げた球の筋・土けむり・傾いて跳ぶ野手
import { drawPerson, GROUND } from './cheer.js';
import { BALL, clamp01, drawBall, gloveSide, mix, newSheet, pasteTurned, SHEET, STAR } from './comic_parts.js';
import { penOf } from './duel_view.js';

const DUST = [226, 204, 164];
const otherSide = (side) => (side === 'left' ? 'right' : 'left');
export const handsOf = (who, glove, bare) => ({ [gloveSide(who.isLeft)]: glove, [otherSide(gloveSide(who.isLeft))]: bare });
const gloveOf = (who) => `near_glove_${who.look ? 'own' : 'rival'}`;
export function drawTrail(pen, from, to, q, size) { // 投げた球と、残る光の筋
  for (let k = 7; k > 0; k--) {
    const [x, y] = mix(from, to, clamp01(q - k * 0.035));
    const wide = Math.max(1, Math.round(size - 1 - k * 0.3));
    pen.ellipse(Math.round(x), Math.round(y), wide, wide, k > 3 ? STAR : BALL);
  }
  drawBall(pen, ...mix(from, to, q), size);
}
export function drawDust(pen, x, y, since, way, count = 8) {
  for (let i = 0; i < count; i++) {
    const age = (since - i * 30) / 620;
    if (age > 0 && age < 1) pen.ellipse(Math.round(x + way * (i * 5 + age * 20)), Math.round(y - age * (9 + (i % 3) * 7)), Math.max(1, Math.round((5 + (i % 3)) * (1 - age))), Math.max(1, Math.round(4 * (1 - age))), DUST);
  }
}
// まっすぐ立って描く
export function drawStanding(pen, blit, who, { ground, ...options }) {
  drawPerson({ ...pen, blit }, { look: who.look ?? 'rival', rivalFace: who.rivalFace, ground, ...options });
  const at = options.hands[gloveSide(who.isLeft)];
  blit(gloveOf(who), options.x + at[0], ground - 29 + (options.bend ?? 0) + at[1]);
}
// 体を傾け、宙にも浮かせて描く。angle は、正なら画面の右へ倒れる。held は、持っている球の場所（首の付け根から）
export function drawLeaning(pen, img, who, { x, ground = GROUND, hop = 0, angle, held = null, ...options }) {
  const sheet = newSheet(img);
  const paper = { ...penOf(sheet), shadow: () => {} };
  const mid = SHEET.w / 2;
  paper.dyed(img.rival, (blit) => drawStanding(paper, blit, who, { ...options, x: mid, ground: SHEET.foot }));
  if (held) drawBall(paper, mid + held[0], SHEET.foot - 29 + (options.bend ?? 0) + held[1], 4);
  const lean = Math.sin((angle * Math.PI) / 180);
  pen.shadow(Math.round(x + 34 * lean), ground - 1, Math.round((hop > 9 ? 20 : 28) + 26 * Math.abs(lean)));
  pasteTurned(img, sheet, [x, ground - hop], angle);
}
