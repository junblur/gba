// しゃがんでいないときの捕手。敬遠（pass_play.js）で立って受ける、低い球を体で止める、それた球を追う。
// 右投げなので、ミットは左手（正面から見ると画面の右、うしろ姿では左）にはめる。parts は、体・頭・手の部品の名前
import { drawCatcherGear, drawCatcherMask } from './plate_gear.js';

const HEIGHT = 29; // 足元から首の付け根まで
export const NEAR = 1 / 1.3; // うしろ姿は、手前に立つ投手の部品（1.3倍）を縮めて使う
const FAR_SHRINK = 0.14; // 奥へ走った分だけ、さらに小さくする
const STRAP = [70, 50, 34];

// 部品を size 倍に縮めて描く
export function shrunk(pen, name, x, y, size) {
  const { w, h, ox, oy, data } = pen.sprite(name);
  for (let j = 0; j < h * size; j++) {
    for (let i = 0; i < w * size; i++) {
      const at = (Math.floor(j / size) * w + Math.floor(i / size)) * 4;
      if (data[at + 3]) pen.dot(Math.round(x + ox * size) + i, Math.round(y + oy * size) + j, data.subarray(at, at + 3));
    }
  }
}

function drawUpright(pen, look, foot, x, mitt, { core, head, hand }, { isStepping }) {
  const neck = foot - HEIGHT;
  const isRival = look === 'rival';
  pen.shadow(x, foot - 1, 28);
  pen.blit(`foot_left_${look}`, x - 9, foot - 1);
  pen.blit(`foot_right_${look}`, x + 9, foot - 1 - (isStepping ? 3 : 0));
  pen.blit(core, x, neck);
  drawCatcherGear(pen, x, neck, foot, { spread: 11, isRival });
  pen.blit(head, x, neck);
  drawCatcherMask(pen, x, neck, isRival);
  pen.blit(hand('left'), x - 17, neck + 14); // 絵の名前の left は、画面の左
  pen.blit('mitt', mitt.x, mitt.y);
}

// ワンバウンドを体で止める形。手と上半身が先に前へ落ち、膝はあとから付く。胸をかぶせ、ミットと右手で股をふさぐ。drop は 0〜1
function drawBlock(pen, look, foot, x, mitt, { core, head, hand }, { drop }) {
  const isRival = look === 'rival';
  const neck = foot - 21 + Math.round(9 * drop);
  const knee = Math.max(0, drop * 2 - 1); // 上半身より遅れて落ちる
  pen.shadow(x, foot - 1, 34);
  if (knee < 0.5) {
    pen.blit(`foot_left_${look}`, x - 17, foot - 1);
    pen.blit(`foot_right_${look}`, x + 17, foot - 1);
  }
  pen.blit(core, x, neck);
  drawCatcherGear(pen, x, neck, foot + Math.round(5 * knee), { spread: 15 + Math.round(4 * knee), isRival });
  pen.blit(head, x, neck + Math.round(4 * drop));
  drawCatcherMask(pen, x, neck + Math.round(4 * drop), isRival);
  pen.blit('mitt', mitt.x, mitt.y);
  pen.blit(hand('left'), x - 17 + Math.round(9 * drop), foot - 11 + Math.round(8 * drop)); // 右手は、ミットのうしろにそえる
}

// 外した面が、わきへ飛んで地面に落ちる。q は 0〜1
function drawTossedMask(pen, look, { x, y, side, q }) {
  const lift = 22 * 4 * q * (1 - q);
  drawCatcherMask(pen, x + side * 26 * q, y + 28 * q - lift, look === 'rival');
}

// うしろを向いて球を追い、追いついたら、体の正面で両手で拾う。run は走った割合、stoop はかがむ割合
function drawChaser(pen, look, foot, x, { backCore, backHead, hand, foot: footName, glove }, { stepMs, far, stoop }) {
  const size = NEAR * (1 - FAR_SHRINK * far);
  const isRunning = stepMs !== null;
  const swing = isRunning ? Math.sin(stepMs / 62) : 0;
  const neck = foot - Math.round(HEIGHT * (1 - FAR_SHRINK * far)) + Math.round(9 * stoop) - (isRunning ? Math.round(Math.abs(swing) * 2) : 0);
  const lift = (side) => Math.round(Math.max(0, swing * side) * 7);
  pen.shadow(x, foot - 1, 24);
  for (const side of [-1, 1]) shrunk(pen, footName, x + side * 8, foot - 1 - lift(side), size);
  // 走る腕。拾うときは、両手とも体の前に入って見えない
  if (stoop < 0.6) {
    shrunk(pen, glove, x - 17, neck + 13 - Math.round(swing * 6), size);
    pen.blit(hand('right'), x + 17, neck + 13 + Math.round(swing * 6));
  }
  shrunk(pen, backCore, x, neck, size);
  for (let i = 0; i < 12; i++) { // 胸当てをとめる、背中のひも
    pen.rect(x - 7 + i * 1.2, neck + 3 + i, x - 5 + i * 1.2, neck + 4 + i, STRAP);
    pen.rect(x + 5 - i * 1.2, neck + 3 + i, x + 7 - i * 1.2, neck + 4 + i, STRAP);
  }
  shrunk(pen, backHead, x, neck + Math.round(3 * stoop), size);
}

// pose は、loose_motion.js・duel_motion.js の catcher
export function drawMovingCatcher(pen, look, foot, x, mitt, parts, pose) {
  if (pose.mask) drawTossedMask(pen, look, pose.mask);
  if (pose.isBack) drawChaser(pen, look, foot, x, parts, pose);
  else if (pose.drop !== undefined) drawBlock(pen, look, foot, x, mitt, parts, pose);
  else drawUpright(pen, look, foot, x, mitt, parts, pose);
}
