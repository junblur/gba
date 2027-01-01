// 笑いの場面（comic_view.js・quirk_view.js）で使う、絵の部品。球・星・たんこぶ・汗と、野手の動き
import { drawPerson, GROUND, REST } from './cheer.js';
import { batterHead, partName, penOf } from './duel_view.js';

export const [LEATHER, LEATHER_DARK, LEATHER_LIGHT] = [[168, 86, 40], [118, 54, 26], [206, 124, 66]]; // グラブの革
export const INK = [58, 24, 18];
export const [BALL, WOOD, WOOD_LIGHT, SPLIT, STAR, SWEAT, BUMP] = [[255, 255, 250], [222, 170, 96], [244, 206, 140], [250, 232, 190], [255, 220, 70], [120, 200, 240], [246, 160, 140]];
export const clamp01 = (q) => Math.min(1, Math.max(0, q));
export const between = (ms, from, to) => clamp01((ms - from) / (to - from));
export const ease = (q) => q * q * (3 - 2 * q);
export const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);

export function drawBall(pen, x, y, size = 4) {
  pen.ellipse(Math.round(x), Math.round(y), size + 1, size + 1, INK);
  pen.ellipse(Math.round(x), Math.round(y), size, size, BALL);
}

// 五つ角の星を、十字と点で小さく描く
export function drawStar(pen, x, y, size) {
  const [cx, cy] = [Math.round(x), Math.round(y)];
  for (const grow of [1, 0]) {
    const color = grow ? INK : STAR;
    pen.rect(cx - size - grow, cy - 1 - grow, cx + size + 1 + grow, cy + 1 + grow, color);
    pen.rect(cx - 1 - grow, cy - size - grow, cx + 2 + grow, cy + size + 1 + grow, color);
    pen.rect(cx - 2 - grow, cy - 2 - grow, cx + 3 + grow, cy + 3 + grow, color);
  }
}
// 頭のまわりを回る星。奥の半周は、頭より先に描く
export function drawOrbit(pen, x, y, ms, isBack) {
  for (let i = 0; i < 4; i++) {
    const angle = ms / 230 + (i * Math.PI) / 2;
    if ((Math.sin(angle) < 0) === isBack) drawStar(pen, x + Math.cos(angle) * 31, y + Math.sin(angle) * 8, isBack ? 2 : 4);
  }
}
// たんこぶ。むくむくとふくらむ
export function drawBump(pen, x, y, share) {
  const size = Math.round(9 * share);
  if (size < 2) return;
  pen.ellipse(x, y - Math.round(size * 0.7), size + 1, size + 2, INK);
  pen.ellipse(x, y - Math.round(size * 0.7), size, size + 1, BUMP);
  pen.ellipse(x - 3, y - size, Math.max(1, Math.round(size * 0.3)), Math.max(1, Math.round(size * 0.35)), [255, 214, 200]);
}
// 飛びちる汗
export function drawSweat(pen, x, y, ms) {
  for (const [dx, dy, late] of [[-1, 0, 0], [1, 0, 90], [-1, 9, 180], [1, 9, 260]]) {
    const q = ((ms + late * 3) % 620) / 620;
    pen.ellipse(Math.round(x + dx * (30 + 15 * q)), Math.round(y + dy - 9 * Math.sin(q * Math.PI) + 5 * q), 2, 3, SWEAT);
  }
}
export function drawFlash(pen, x, y, ms) {
  if (ms < 0 || ms > 200) return;
  for (let i = 0; i < 10; i++) for (let r = 7 + ms / 22; r < 21 + ms / 12; r += 1.5) pen.rect(x + Math.cos(i * 0.628) * r - 1, y + Math.sin(i * 0.628) * r - 1, x + Math.cos(i * 0.628) * r + 1, y + Math.sin(i * 0.628) * r + 1, STAR);
}

// ---- 失策のズッコケ ----
export const gloveSide = (isLeft) => (isLeft ? 'left' : 'right'); // 右投げは左手（正面から見て、画面の右）にはめる
export function drawFielder(pen, blit, { look, rivalFace, isLeft }, options) {
  const { x, bend = 0, hands = REST, hop = 0 } = options;
  drawPerson({ ...pen, blit }, { look: look ?? 'rival', rivalFace, ...options });
  const at = hands[gloveSide(isLeft)];
  blit(`near_glove_${look ? 'own' : 'rival'}`, x + at[0], GROUND - hop - 29 + bend + at[1]);
}
// 体ごと傾けて描く。いったん別の紙に立ち姿を描き、足元を軸に回す。angle は度で、正なら画面の右へ倒れる
export const SHEET = { w: 130, h: 130, foot: 112 };
export function drawTilted(pen, img, who, x, angle, options) {
  const sheet = newSheet(img);
  const paper = { ...penOf(sheet), shadow: () => {} };
  const mid = SHEET.w / 2;
  paper.dyed(sheet.rival, (blit) => {
    drawPerson({ ...paper, blit }, { look: who.look ?? 'rival', rivalFace: who.rivalFace, x: mid, ground: SHEET.foot, ...options });
    const at = options.hands[gloveSide(who.isLeft)];
    blit(`near_glove_${who.look ? 'own' : 'rival'}`, mid + at[0], SHEET.foot - 29 + at[1]);
    if (options.bump) drawBump(paper, mid + options.bump.x, SHEET.foot - 78 + 4, options.bump.share);
  });
  const sin = Math.sin((angle * Math.PI) / 180);
  pen.shadow(Math.round(x + 40 * sin), GROUND - 1, Math.round(28 + 34 * Math.abs(sin)));
  pasteTurned(img, sheet, [x, GROUND - Math.round(20 * Math.abs(sin))], angle); // 寝ころんだとき、体の幅の分だけ、地面から浮かせる
}
// 紙の絵を、軸（紙の横の真ん中・足元）のまわりに回して写す。isFlipped なら左右を返す
export function pasteTurned(img, sheet, [x, y], angle, isFlipped = false) {
  const turn = (angle * Math.PI) / 180;
  const [cos, sin, mid] = [Math.cos(turn), Math.sin(turn), SHEET.w / 2];
  for (let py = -104; py <= 36; py++) for (let px = -104; px <= 104; px++) {
    const [sx, sy] = [Math.round(px * cos + py * sin) * (isFlipped ? -1 : 1) + mid, Math.round(-px * sin + py * cos) + SHEET.foot];
    if (sx < 0 || sy < 0 || sx >= SHEET.w || sy >= SHEET.h) continue;
    const from = (sy * SHEET.w + sx) * 4;
    const [tx, ty] = [Math.round(x) + px, Math.round(y) + py];
    if (sheet.data[from + 3] && tx >= 0 && ty >= 0 && tx < img.w && ty < img.h) img.data.set(sheet.data.subarray(from, from + 4), (ty * img.w + tx) * 4);
  }
}
export const newSheet = (img) => ({ w: SHEET.w, h: SHEET.h, data: new Uint8ClampedArray(SHEET.w * SHEET.h * 4), rival: img.rival });

// 捕る面をこちらへ向けて、指を上に立てたグラブ。way は、親指のある側（-1 は画面の左）
export function drawOpenGlove(pen, x, y, way) {
  const fingers = [[-7, -9, 6], [-2, -12, 7], [3, -12, 7], [8, -9, 6]].map(([dx, dy, long]) => [x - way * dx, y + dy, 3, long]);
  const parts = [[x, y + 1, 11, 9], [x + way * 12, y - 3, 3, 6], ...fingers];
  for (const [px, py, rx, ry] of parts) pen.ellipse(px, py, rx + 1, ry + 1, INK);
  for (const [px, py, rx, ry] of parts) pen.ellipse(px, py, rx, ry, LEATHER);
  for (const [fx, fy] of fingers) pen.rect(fx - 1, fy - 4, fx, fy + 3, LEATHER_LIGHT); // 指の丸み
  for (const [n, [fx, fy]] of fingers.entries()) if (n) pen.rect(fx + way * 2, fy - 2, fx + way * 2 + 1, fy + 7, INK); // 指のさかい
  pen.ellipse(x, y + 2, 7, 5, LEATHER_DARK); // くぼみ
  for (const k of [-3, 0, 3]) pen.rect(x + way * 8 - 1, y - 7 + k, x + way * 8 + 2, y - 6 + k, LEATHER_LIGHT); // 親指との間の網
}

// 落下点へ入る道のり。構えて打球を見きわめ、1歩目を踏み出し、大またで速く走り、近づくと小またで速度を落とす。
// 頭の上を越される後ろの打球なので、手前の守備位置から、奥の落下点へまっすぐ下がる。from・to は、画面の横の位置
export const GLOVE_OUT = 35; // 捕る形のとき、体の中心からグラブまで
export const FIRST_STEP_MS = 260;
export const RUN_BACK = 38; // 守備位置から落下点までの、奥行き（画面の縦のドット）
export const DEEP = 14; // お見合いの場面を、奥へずらして見せる分
export const speedAt = (q) => 0.12 + 0.88 * ease(clamp01(q / 0.3)) - 0.62 * ease(clamp01((q - 0.62) / 0.38));
export const smallAt = (q) => ease(clamp01((q - 0.58) / 0.27)); // 歩幅が小さくなる割合
export const strideAt = (q) => 14 - 8 * smallAt(q);
export const PLAN = [{ gone: 0, phase: 0 }]; // 走った割合と、足の回り。進んだ距離に合わせて足を回し、すべって見えないようにする
for (let i = 0; i < 100; i++) PLAN.push({ gone: PLAN[i].gone + speedAt(i / 100), phase: PLAN[i].phase + (speedAt(i / 100) * 5.1) / strideAt(i / 100) });
export function approach(ms, endMs, from, to) {
  const q = between(ms, FIRST_STEP_MS, endMs);
  const at = PLAN[Math.round(q * 100)];
  const gone = at.gone / PLAN[100].gone;
  return {
    x: from + (to - from) * gone,
    depth: -Math.round(RUN_BACK * (1 - gone)),
    stride: strideAt(q) * Math.min(1, 0.45 + q * 4),
    phase: at.phase,
    knee: Math.round(q > 0 ? 3 * smallAt(q) : 4), // 構えと落下点の近くでは、ひざをやわらかくする
    reach: ease(clamp01((gone - 0.72) / 0.2)),
    isSet: ms < FIRST_STEP_MS,
  };
}
// グラブに球が入る立ち位置。右投げは左肩の横で捕るので、球より少し画面の左に立つ
export const spotOf = (mid, { isLeft }) => mid + (isLeft ? GLOVE_OUT : -GLOVE_OUT);
// 2人が同じ球を捕りに入って、ぶつかる所。両方の立ち位置の間に寄せる
export const crashSpot = (mid, who, mate) => Math.round(mid + ((spotOf(mid, who) + spotOf(mid, mate)) / 2 - mid) * 0.4);
export const startX = (W, side) => W / 2 + side * (W / 2 - 24); // 守っていた所

// 顔を上へ向ける。頭の形は変えずに、つば・目・口だけを上へずらす。帽子は縮み、あごが広く見える。share は 0〜1
export function raiseFace(sheet, share) {
  const rowOf = (y) => sheet.data.subarray(y * SHEET.w * 4, (y + 1) * SHEET.w * 4);
  const isDrawn = (y) => rowOf(y).some((value, i) => i % 4 === 3 && value > 0);
  let top = 0;
  while (top < SHEET.h - 1 && !isDrawn(top)) top += 1;
  const tall = SHEET.foot - top - 5; // てっぺんから、あごの線の手前まで。線は伸ばさない
  const from = sheet.data.slice();
  for (let y = 0; y < tall; y++) {
    const source = top + Math.round(y + 7 * share * Math.sin(Math.PI * (y / tall) ** 1.4));
    sheet.data.set(from.subarray(source * SHEET.w * 4, (source + 1) * SHEET.w * 4), (top + y) * SHEET.w * 4);
  }
}
// 半身で、球を見上げながら追う。side は、いる側（-1 は画面の左で、右へ走る）。look は顔を上げる度合い（30 で、いちばん上）。step は approach の答え
export function drawChasing(pen, img, who, { x, side, look, run, step, slide = 0 }) {
  const { depth, stride, phase, knee, reach } = step;
  const team = who.look ?? 'rival';
  const [mid, foot, ground] = [SHEET.w / 2, SHEET.foot, GROUND - depth];
  const neck = foot - 29 + knee;
  const lean = run ? -side * 5 : side * 9 * slide; // 走るときは前へ、止まるときは後ろへかたむく
  const swing = run ? Math.sin(phase) : 0.7;
  const lift = (at) => (run ? Math.max(0, Math.cos(phase + at)) * (3 + stride * 0.35) : 0);
  const sheet = newSheet(img);
  penOf(sheet).dyed(img.rival, (blit) => { // 絵は、画面の左を向いた半身。左の人の分は、あとで左右を返す
    blit(partName('foot_left', team), mid + 3 + swing * stride, foot - 3 - lift(Math.PI)); // 奥の足
    blit(partName('foot_left', team), mid + 3 - swing * stride, foot - 1 - lift(0));
    blit(partName('core_side', team), mid, neck);
  });
  const face = newSheet(img);
  penOf(face).dyed(img.rival, (blit) => blit(batterHead(team, 'base', true, who.rivalFace), mid, foot));
  raiseFace(face, look / 30);
  const top = Math.sin((lean * Math.PI) / 180);
  const [chestX, chestY] = [x + Math.round((29 - knee) * top), ground - 29 + knee];
  // 腕は画面の左右で考える。グラブは、球の来る側の肩のあたりへ開いて立て、顔の前には出さない
  const way = who.isLeft ? -1 : 1;
  const armSwing = run ? Math.sin(phase) * (7 + stride * 0.3) * (1 - reach) : 0;
  const glove = mix([way * 18 + armSwing, 11 - Math.abs(armSwing) * 0.3], [way * GLOVE_OUT, -14], reach).map(Math.round);
  const bare = mix([-way * 18 + armSwing, 11 - Math.abs(armSwing) * 0.3], [-way * 20, 4], reach).map(Math.round);
  pen.shadow(x, ground - 1, 28);
  pasteTurned(img, sheet, [x, ground], lean, side < 0);
  pasteTurned(img, face, [chestX, chestY + 1], (side < 0 ? -look : look) * 0.15, side < 0); // 首は、ほんの少しだけ後ろへ。横顔の絵も、画面の左を向いている
  pen.blit(`${who.isLeft ? 'hand_right' : 'hand_left'}_${team}`, chestX + bare[0], chestY + bare[1]);
  if (reach > 0.35) drawOpenGlove(pen, chestX + glove[0], chestY + glove[1], -way);
  else pen.blit(`near_glove_${who.look ? 'own' : 'rival'}`, chestX + glove[0], chestY + glove[1]);
}
// 顔を上げる度合い（30 で、いちばん上）。頭から球への向きに合わせ、目を離さない
export const lookUp = (ms, away, ballY) => ease(between(ms, 120, 420)) * Math.max(22, Math.min(30, (Math.atan2(GROUND - 58 - ballY, Math.max(30, Math.abs(away))) * 180) / Math.PI));
// 打席のほう（画面の手前）から山なりに飛んでくる球。遠くなるほど小さくなり、影は芝の上を落下点へ進む
export function flightOf(mid, ms, landMs) {
  const q = between(ms, 0, landMs);
  const ground = 246 + (GROUND - 246) * q ** 0.6;
  return { x: mid - 54 * (1 - q), ground, y: Math.max(DEEP + 8, ground - 700 * q * (1 - q)), size: 6 - 2.8 * q ** 0.5 };
}
export const flyY = (ms, landMs) => flightOf(0, ms, landMs).y;
export function drawFlyShadow(pen, mid, ms, landMs) {
  const { x, ground, size } = flightOf(mid, ms, landMs);
  pen.shadow(Math.round(x), Math.round(ground) + 1, Math.round(size + 2));
}
export function drawFlyBall(pen, mid, ms, landMs) {
  const { x, y, size } = flightOf(mid, ms, landMs);
  drawBall(pen, x, y, size);
}
export function drawNotice(pen, x, y, share) { // 「！」
  if (share <= 0) return;
  const top = Math.round(y - 24 * Math.min(1, share * 2));
  pen.rect(x - 4, top - 1, x + 5, top + 13, INK);
  pen.rect(x - 3, top, x + 4, top + 12, STAR);
  pen.rect(x - 4, top + 14, x + 5, top + 21, INK);
  pen.rect(x - 3, top + 15, x + 4, top + 20, STAR);
}
export const UP = { left: [-20, -20], right: [20, -20] };
export const DOWN = { left: [-13, 17], right: [13, 17] };
export const HEAD_TOP = GROUND - 29 - 49;
export const handsTo = (a, b, q) => ({ left: mix(a.left, b.left, q), right: mix(a.right, b.right, q) });
