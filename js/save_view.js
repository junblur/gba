// 球場のくせ（quirk_view.js）に負けない好守備の絵。始まりは、安打になる場面とまったく同じ。そこから野手が食らいついて捕る。いつ見せるかは fine.js
import { GROUND } from './cheer.js';
import { BALL, between, clamp01, drawBall, drawFlash, drawNotice, drawSweat, ease, gloveSide, HEAD_TOP, mix, STAR } from './comic_parts.js';
import { paintBarrel } from './deck_view.js';
import { drawDust, drawLeaning, drawTrail, handsOf } from './fine_parts.js';
import { LURCH_MS, QUIRK_SCENES, QUIRK_SOUNDS } from './quirk_view.js';

// grab は捕る時刻、throw は1塁へ投げる時刻
export const SAVE_TIMES = {
  sway: { grab: LURCH_MS + 340, throw: LURCH_MS + 1060, end: LURCH_MS + 1620 },
  hop: { grab: LURCH_MS + 270, throw: LURCH_MS + 900, end: LURCH_MS + 1460 },
  slip: { grab: LURCH_MS + 760, throw: LURCH_MS + 1260, end: LURCH_MS + 1820 },
  lost: { grab: 1560, throw: null, end: 2650 },
  stuck: { grab: LURCH_MS + 740, throw: LURCH_MS + 1160, end: LURCH_MS + 1740 },
};
export function saveCues(kind, isOwnBatting) {
  const { grab, throw: thrown } = SAVE_TIMES[kind];
  return [[QUIRK_SOUNDS[kind], 1, LURCH_MS], ['murmur', 0.7, LURCH_MS + 160], ['dash', 0.7, grab - 200], ['mitt', 1, grab], ['greatcatch', isOwnBatting ? 0.4 : 0.75, grab + 60], ...(thrown ? [['swing', 0.8, thrown]] : []), [isOwnBatting ? 'groan' : 'bigcheer', 0.7, grab + 240]];
}
const W_HALF = 105;
const MUD = [[176, 134, 98], [122, 84, 56], [82, 54, 38]];
const MUD_SPOTS = [[-15, -30, 5], [9, -36, 4], [16, -22, 4], [-6, 5, 4], [8, 9, 3]]; // 泥のつく所（首の付け根から）

// 起き上がって、1塁（画面の右）へ投げる。q は投げ始めからの割合で、0.7 で手から離れる。{ glove, bare, angle }
function throwing(who, from, q) {
  const way = who.isLeft ? 1 : -1;
  const [cock, whip] = [ease(between(q, 0, 0.55)), ease(between(q, 0.55, 0.78))];
  return { glove: mix(from.glove, [-way * 21, 2], cock), bare: mix(mix(from.bare, [way * 30, -12], cock), [26, -2], whip), angle: 9 * whip - 5 * cock * (1 - whip), cock, whip };
}
function drawThrown(pen, img, ms, thrown, from) {
  if (ms >= thrown && ms < thrown + 420) drawTrail(pen, from, [img.w + 30, from[1] - 6], between(ms, thrown, thrown + 400), 4);
}

export const SAVE_SCENES = {
  // 船が傾いて、球が横へ逃げる。横っ跳びで、体をいっぱいに伸ばして捕る
  sway(pen, blit, scene, ms, mid) {
    if (ms < LURCH_MS) return QUIRK_SCENES.sway(pen, blit, scene, ms, mid);
    const { who, side, img } = scene;
    const since = ms - LURCH_MS;
    const { grab, throw: thrown } = SAVE_TIMES.sway;
    const rolled = between(ms, LURCH_MS - 220, LURCH_MS + 1150) ** 1.6;
    paintBarrel(pen, Math.round(mid - side * (W_HALF + 16) + side * (W_HALF * 2 + 40) * rolled), 122, side * rolled * 14);
    const pathAt = (t) => { const gone = between(t, LURCH_MS, LURCH_MS + 620); return [mid + side * (img.w / 2 + 24) * gone ** 1.35, 182 - 7 * gone]; };
    const caught = pathAt(grab);
    const leap = ease(between(ms, LURCH_MS + 60, grab));
    const rise = ease(between(ms, grab + 260, thrown - 260));
    const fly = Math.sin(Math.PI * between(ms, LURCH_MS + 90, grab + 60)) * 9;
    const isNear = gloveSide(who.isLeft) === (side > 0 ? 'right' : 'left'); // グラブの側へ跳ぶか、逆シングルか
    const stretch = { glove: isNear ? [side * 24, -34] : [side * 16, -40], bare: [-side * 20, 8] };
    const pose = throwing(who, { glove: mix(mix([side * 13, 17], stretch.glove, leap), [side * 12, 6], rise), bare: mix(mix([-side * 13, 17], stretch.bare, leap), [-side * 10, 8], rise) }, between(ms, thrown - 300, thrown + 130));
    const x = Math.round(mid + side * (16 * leap + 14 * rise));
    const held = ms < grab || ms >= thrown ? null : pose.cock > 0.4 ? [pose.bare[0], pose.bare[1] - 7] : [pose.glove[0], pose.glove[1] - 4];
    drawDust(pen, x + side * 20, GROUND, ms - grab - 20, -side, 9);
    drawLeaning(pen, img, who, { x, hop: Math.round(fly), angle: side * 74 * leap * (1 - rise) + pose.angle, bend: Math.round(13 * (1 - leap)), face: 'kiai', headY: 0, hands: handsOf(who, pose.glove, pose.bare), held });
    for (let t = 80; t < ms - 40; t += 62) if (since < 700) { // 通った跡。曲がってからは黄色
      const [px, py] = t < LURCH_MS ? [mid, 214 - 32 * (t / LURCH_MS)] : pathAt(t);
      if (t < grab) pen.ellipse(Math.round(px), Math.round(py), 2, 2, t < LURCH_MS ? BALL : STAR);
    }
    drawFlash(pen, mid, 184, since);
    if (ms < grab) drawBall(pen, ...pathAt(ms), 5);
    drawFlash(pen, ...caught.map(Math.round), ms - grab);
    return drawThrown(pen, img, ms, thrown, [x + 27, GROUND - 32]);
  },
  // 穴ではねた球が、頭の上へ。とっさに跳び上がり、グラブの先でつかむ
  hop(pen, blit, scene, ms, mid) {
    const { who, side, img } = scene;
    const since = ms - LURCH_MS;
    if (since < 0) return QUIRK_SCENES.hop(pen, blit, scene, ms, mid);
    const { grab, throw: thrown } = SAVE_TIMES.hop;
    QUIRK_SCENES.hop({ ...pen, shadow: () => {} }, () => {}, { ...scene, isCaught: since >= 270 }, ms, mid); // 穴・飛び散る土・はねる球だけ
    const up = between(since, 30, 620);
    const hop = Math.round(36 * 4 * up * (1 - up) * (up < 1 ? 1 : 0));
    const reach = ease(between(since, 40, 230)) * (1 - ease(between(since, 420, 620)));
    const isNear = gloveSide(who.isLeft) === (side > 0 ? 'right' : 'left');
    const top = [side * (isNear ? 25 : 19), -46];
    const pose = throwing(who, { glove: mix([side * 15, 10], top, reach), bare: mix([-side * 15, 10], [-side * 22, -8], reach) }, between(ms, thrown - 300, thrown + 130));
    const x = Math.round(mid + side * 24 * ease(between(since, 20, 420)));
    const held = ms < grab || ms >= thrown ? null : pose.cock > 0.4 ? [pose.bare[0], pose.bare[1] - 7] : [pose.glove[0], pose.glove[1] - 5];
    drawLeaning(pen, img, who, { x, hop, angle: side * 12 * reach + pose.angle, bend: Math.round(8 * (1 - between(since, 0, 120)) + 6 * Math.sin(Math.PI * between(since, 600, 800))), face: since < 120 ? 'shock' : 'kiai', headY: Math.round(-3 * reach), footX: hop > 4 ? [-10, 10] : [0, 0], hands: handsOf(who, pose.glove, pose.bare), held });
    drawFlash(pen, Math.round(mid + side * 51), 76, ms - grab);
    drawDust(pen, x, GROUND, since - 620, -side, 6);
    return drawThrown(pen, img, ms, thrown, [x + 27, GROUND - 32]);
  },
  // 氷で足がすべって、あお向けに。球は上げた足に当たって浮き、倒れた胸の上で、グラブに落ちてくる
  slip(pen, blit, scene, ms, mid) {
    const { who, side, img } = scene;
    const since = ms - LURCH_MS;
    if (since < -50) return QUIRK_SCENES.slip(pen, blit, scene, ms, mid);
    const { grab, throw: thrown } = SAVE_TIMES.slip;
    QUIRK_SCENES.slip({ ...pen, shadow: () => {} }, () => {}, { ...scene, isCaught: true }, ms, mid); // 氷と、そのかけらだけ
    const fall = ease(between(since, 0, 380));
    const bounce = Math.sin(Math.PI * between(since, 380, 560)) * 8;
    const sit = ease(between(ms, grab + 130, thrown - 180));
    const isNear = gloveSide(who.isLeft) === (side > 0 ? 'right' : 'left');
    const x = Math.round(mid + side * 12 - side * 20 * fall);
    const wish = ease(between(since, 420, 660)) * (1 - sit); // グラブを上へ向けて待つ
    const pose = throwing(who, { glove: mix(mix([-side * 19, 8], isNear ? [-side * 24, -6] : [-side * 26, -4], fall), [-side * 30, -4], wish), bare: mix([side * 19, 8], [side * 24, -8], fall) }, between(ms, thrown - 260, thrown + 130));
    const angle = side * (86 * fall - bounce) * (1 - sit) + pose.angle; // 投げるまでに、起き上がる
    const held = ms < grab || ms >= thrown ? null : pose.cock > 0.4 ? [pose.bare[0], pose.bare[1] - 7] : [pose.glove[0], pose.glove[1]];
    drawLeaning(pen, img, who, { x, hop: Math.round(18 * fall * (1 - sit)), angle, face: since < 560 ? 'shock' : 'kiai', headY: 0, footX: [-5 * fall, 5 * fall], hands: handsOf(who, pose.glove, pose.bare), held });
    const [foot, goal] = [[mid - side * 24, 164], [x + side * 34, 130]];
    if (since < 0) drawBall(pen, ...mix([mid - side * 30, 172], foot, between(since, -50, 0)), 4);
    else if (ms < grab) {
      const at = (q) => { const [px, py] = mix(foot, goal, q); return [px, py - 300 * q * (1 - q)]; };
      const q = between(ms, LURCH_MS, grab);
      for (let k = 5; k > 0; k--) pen.ellipse(...at(clamp01(q - k * 0.05)).map(Math.round), 2, 2, STAR);
      drawBall(pen, ...at(q), 4);
    }
    drawFlash(pen, ...foot, since);
    drawFlash(pen, ...goal, ms - grab);
    return drawThrown(pen, img, ms, thrown, [x + 27, GROUND - 32]);
  },
  // 見失った球が、すぐ横へ落ちてくる。寸前で気づいて、倒れこみながらグラブを出す
  lost(pen, blit, scene, ms, mid) {
    const { who, side, img } = scene;
    const { grab } = SAVE_TIMES.lost;
    if (ms < grab - 260) return QUIRK_SCENES.lost(pen, blit, { ...scene, isFront: true }, ms, mid);
    const since = ms - grab;
    const lunge = ease(between(ms, grab - 210, grab));
    const up = ease(between(since, 420, 760));
    const isNear = gloveSide(who.isLeft) === (side > 0 ? 'right' : 'left');
    const low = [side * (isNear ? 30 : 22), 6];
    const glove = mix(mix([side * 18, 4], low, lunge), isNear ? [side * 23, -38] : [-side * 23, -38], up);
    const bare = mix(mix([-side * 18, 4], [-side * 22, -4], lunge), isNear ? [-side * 18, 12] : [side * 18, 12], up);
    const x = Math.round(mid + side * 14 * lunge);
    drawLeaning(pen, img, who, { x, angle: side * 42 * lunge * (1 - up), bend: Math.round(9 * lunge * (1 - up)), face: since < -120 ? 'shock' : up > 0.5 ? 'smirk' : 'kiai', headY: 0, footX: [-8 * lunge * (1 - up), 8 * lunge * (1 - up)], hands: handsOf(who, glove, bare), held: since >= 0 ? [glove[0], glove[1] - 5] : null });
    drawNotice(pen, mid, HEAD_TOP - 2, since < -20 ? between(ms, grab - 260, grab - 160) : 0);
    const caught = [mid + side * 54, 158];
    if (since < 0) drawBall(pen, caught[0], caught[1] - 150 * (1 - between(since, -260, 0)), 5);
    drawFlash(pen, ...caught, since);
    drawDust(pen, x + side * 20, GROUND, since - 20, side, 6);
    if (since > 200 && since < 900) drawSweat(pen, x, HEAD_TOP + 22, since);
    return QUIRK_SCENES.lost({ ...pen, ellipse: () => {}, shadow: () => {} }, () => {}, { ...scene, isCaught: true }, ms, mid); // 雪と砂だけ
  },
  // 泥にうまった球へ走りこみ、泥ごと素手でつかみ出して投げる
  stuck(pen, blit, scene, ms, mid) {
    const since = ms - LURCH_MS;
    if (since < 600) return QUIRK_SCENES.stuck(pen, blit, scene, ms, mid);
    const { who, img } = scene;
    const { grab, throw: thrown } = SAVE_TIMES.stuck;
    pen.ellipse(mid, 187, 58, 11, MUD[2]);
    pen.ellipse(mid, 186, 55, 9, MUD[1]);
    for (const [dx, y, rx] of [[-26, 183, 12], [16, 189, 15], [34, 184, 8]]) pen.ellipse(mid + dx, y, rx, 2, MUD[0]);
    const way = who.isLeft ? 1 : -1;
    const low = ease(between(ms, grab - 140, grab - 10)) * (1 - ease(between(ms, grab + 90, grab + 260)));
    const pose = throwing(who, { glove: mix([-way * 18, 9], [-way * 25, -4], low), bare: mix([way * 18, 9], [way * 14 + 6, 15], low) }, between(ms, thrown - 290, thrown + 130));
    const bend = Math.round(15 * low);
    const held = ms >= grab && ms < thrown ? [pose.bare[0], pose.bare[1] + (pose.cock > 0.4 ? -7 : 4)] : null;
    drawLeaning(pen, img, who, { x: mid, angle: pose.angle, bend, headY: Math.round(4 * low), face: 'kiai', footX: [-6 * low - 5 * pose.cock, 6 * low + 8 * pose.cock], hands: handsOf(who, pose.glove, pose.bare), held });
    if (ms > grab) for (const [dx, dy, r] of MUD_SPOTS) { pen.ellipse(mid + dx, GROUND - 29 + bend + dy, r, r - 1, MUD[1]); pen.rect(mid + dx - 1, GROUND - 30 + bend + dy, mid + dx, GROUND - 29 + bend + dy, MUD[0]); }
    if (ms < grab) { drawBall(pen, mid + 22, 186, 5); pen.rect(mid + 14, 187, mid + 31, 193, MUD[1]); }
    const splash = ms - grab;
    if (splash > 0 && splash < 620) for (let i = 0; i < 22; i++) {
      const [t, dx] = [splash / 620, (((i * 37) % 19) - 9) * 7];
      const [x, y, r] = [mid + 8 + dx * t * 1.4, 184 - 62 * (0.6 + ((i * 53) % 40) / 100) * 4 * t * (1 - t * 1.05), 1 + (i % 3)];
      if (y < 190) { pen.ellipse(Math.round(x), Math.round(y), r + 1, r + 1, MUD[2]); pen.ellipse(Math.round(x), Math.round(y), r, r, MUD[i % 2]); }
    }
    drawFlash(pen, mid + 18, 180, splash);
    return drawThrown(pen, img, ms, thrown, [mid + 27, GROUND - 32]);
  },
};
