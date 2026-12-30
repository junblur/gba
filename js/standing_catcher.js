// 敬遠（pass_play.js）のとき、立って外で受ける捕手。右投げなので、ミットは左手（正面から見ると右）にはめ、右手は空ける。parts は、体・頭・手の部品の名前
import { drawCatcherGear, drawCatcherMask } from './plate_gear.js';

const HEIGHT = 29; // 足元から首の付け根まで
export function drawStandingCatcher(pen, look, foot, x, mitt, { core, head, hand, isStepping = false }) {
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
