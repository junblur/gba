// 笑いの場面の絵。折れて飛ぶバット、失策のズッコケ、死球のあやまりと、にらみ合い。いつ出すかは comic.js が決める
import { addCheers, drawPerson, GROUND, REST } from './cheer.js';
import { drawPlace } from './cheer_ground.js';
import { BLUNDER_WORDS } from './comic.js';
import { INK, BALL, WOOD, WOOD_LIGHT, SPLIT, STAR, between, ease, mix, drawBall, drawOrbit, drawBump, drawSweat, drawFlash, drawFielder, drawTilted, DEEP, approach, crashSpot, startX, drawChasing, lookUp, flyY, drawFlyShadow, drawFlyBall, drawNotice, UP, DOWN, HEAD_TOP, handsTo } from './comic_parts.js';
import { idlePose } from './duel_motion.js';
import { leanShip, paintDeck } from './deck_view.js';
import { batterHead, composeDuel, composePark, drawBat, drawPitcher, drawSide, layoutFor, partName, penOf } from './duel_view.js';
import { parkOf } from './ballparks.js';
import { readyForm } from './pitching_form.js';
import { leanAt, QUIRK_HIT, QUIRK_MS, QUIRK_SCENES, QUIRK_SOUNDS } from './quirk_view.js';
import { drawUmpire } from './plate_gear.js';
import { teamStyle } from './team_colors.js';

export const BREAK_MS = 1150; // 折れたバットを見せるあいだ
const BLUNDER_LENGTH = { bump: 3700, gap: 4280, ...QUIRK_MS };
export const blunderMs = (kind) => BLUNDER_LENGTH[kind] ?? 2500;
export const BREAK_SLOW = 0.3; // そのあいだの、打者の動きの速さ
export const STUB = 17; // 手もとに残るバットの長さ
const HIT_MS = 760; // 頭に当たる・ぶつかる・股を抜ける・頭の上を越える時刻
const CRASH_MS = 1900; // 球を追ってきた2人が、ぶつかる時刻
const NOTICE_MS = 1560; // ゆずり合いで、相手に気づいて足を止める時刻
const LAND_MS = 2660; // その間に、球が落ちる時刻
const hitMsOf = (kind) => ({ bump: CRASH_MS, gap: LAND_MS, ...QUIRK_HIT })[kind] ?? HIT_MS;

export const BREAK_CUES = [['bunt', 1, 0], ['swing', 0.8, 60], ['murmur', 0.6, 420]]; // 打った瞬間からの時刻
export const blunderCues = (kind, isGood) => [
  ...(['bump', 'gap'].includes(kind) ? [['dash', 0.7, 0], ['dash', 0.7, 420], ['dash', 0.7, 840]] : []), [{ drop: 'bunt', bump: 'don', gap: 'bunt', tunnel: 'swing', wild: 'swing', ...QUIRK_SOUNDS }[kind], kind === 'gap' ? 0.5 : 1, hitMsOf(kind)],
  ...(kind === 'bump' ? [['donlow', 0.7, CRASH_MS + 400]] : []), ['murmur', 0.7, hitMsOf(kind) + 160], [isGood ? 'cheer' : 'groan', 0.8, hitMsOf(kind) + 520],
];
export const SORRY_CUES = { sorry: [['murmur', 0.5, 0], ['cheer', 0.4, 1000]], agony: [['donlow', 0.7, 480], ['groan', 0.8, 640], ['murmur', 0.7, 1500]], glare: [['murmur', 0.6, 0], ['donlow', 0.8, 560], ['heart', 0.9, 1100]], stare: [['heart', 1, 200], ['heart', 1, 720], ['heart', 1, 1240], ['murmur', 0.9, 600], ['dash', 1, 1420], ['mitt', 0.6, 1800]] };

// ---- 折れたバット。打席の絵の上に、くるくる飛ぶ先の部分と木くずを描く ----
export function paintBreak(img, { ms, isLeft }) {
  const pen = penOf(img);
  const { batter, plate } = layoutFor(img.w);
  const from = [(isLeft ? 2 * plate - batter : batter) + (isLeft ? 26 : -26), 118];
  const way = isLeft ? 1 : -1;
  for (let i = 0; i < 9; i++) { // 木くず
    const q = ms / 520;
    if (q < 1) pen.rect(from[0] + way * (i * 9 - 24) * q, from[1] - (28 + (i % 4) * 9) * q + 64 * q * q, from[0] + way * (i * 9 - 24) * q + 3, from[1] - (28 + (i % 4) * 9) * q + 64 * q * q + 2, i % 2 ? WOOD_LIGHT : WOOD);
  }
  const q = ms / BREAK_MS;
  const [x, y] = [from[0] + way * 108 * q, from[1] - 205 * q + 232 * q * q];
  const angle = way * ms / 78;
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
  for (const isEdge of [true, false]) for (let along = -17; along <= 17; along += 0.8) {
    const wide = 2.2 + (along + 17) * 0.09 + (isEdge ? 1.2 : 0);
    const color = isEdge ? INK : along < -13 ? SPLIT : WOOD;
    pen.ellipse(Math.round(x + ux * along), Math.round(y + uy * along), wide, wide, color);
    if (!isEdge && along > -12) pen.rect(x + ux * along - uy * 1.2 - 0.6, y + uy * along + ux * 1.2 - 0.6, x + ux * along - uy * 1.2 + 0.6, y + uy * along + ux * 1.2 + 0.6, WOOD_LIGHT);
  }
}


const SCENES = {
  ...QUIRK_SCENES,
  // 上を見て待つが、球は頭に当たって跳ねる
  drop(pen, blit, { who }, ms, mid) {
    const since = ms - HIT_MS;
    const isHit = since >= 0;
    const wobble = isHit ? Math.round(Math.sin(since / 90) * 3 * (1 - between(since, 900, 1700))) : Math.round(Math.sin(ms / 110) * 5 * (1 - between(ms, 300, HIT_MS)));
    const x = mid + wobble;
    const squash = isHit ? Math.round(9 * (1 - between(since, 60, 320))) : 0;
    if (isHit) drawOrbit(pen, x, HEAD_TOP - 4, since, true);
    drawFielder(pen, blit, who, { x, face: isHit ? 'shock' : 'base', headY: squash, bend: squash ? 4 : 0, hands: isHit ? handsTo(UP, REST, between(since, 60, 260)) : UP });
    if (isHit) drawBump(pen, x + 4, HEAD_TOP + squash + 3, ease(between(since, 260, 620)));
    if (isHit) drawOrbit(pen, x, HEAD_TOP - 4, since, false);
    drawFlash(pen, x, HEAD_TOP, since);
    if (!isHit) drawBall(pen, mid, mix([-30], [HEAD_TOP - 3], between(ms, 260, HIT_MS) ** 2)[0]);
    else {
      const q = since / 620;
      drawBall(pen, mid + 82 * q, Math.min(GROUND - 3, HEAD_TOP - 3 - 74 * q + 150 * q * q));
    }
  },
  // 2人とも、球だけを見上げて走ってくる。相手に気づかないまま激突し、1人は、その勢いであお向けに倒れる
  bump(pen, blit, { who, mate, img }, ms, mid) {
    const since = ms - CRASH_MS;
    const spot = crashSpot(mid, who, mate);
    if (since < 0) {
      drawFlyShadow(pen, mid, ms, CRASH_MS + 420);
      for (const [one, side] of [[who, -1], [mate, 1]]) {
        const step = approach(ms, CRASH_MS, startX(img.w, side), spot + side * 26);
        drawChasing({ ...pen, blit }, img, one, { x: Math.round(step.x), side, look: lookUp(ms, mid - step.x, flyY(ms, CRASH_MS + 420)), run: !step.isSet, step });
      }
      drawFlyBall(pen, mid, ms, CRASH_MS + 420);
      return;
    }
    const back = ease(between(since, 0, 260));
    const lean = Math.round(6 * (1 - between(since, 60, 300)));
    const [leftX, rightX] = [Math.round(spot - 26 - 5 * back), Math.round(spot + 26 + 17 * back)];
    const swell = ease(between(since, 260, 620));
    const fall = ease(between(since, 40, 420)); // 倒れる人。地面で1度はずむ
    const bounce = Math.sin(Math.PI * between(since, 420, 600)) * 9;
    const lyingX = Math.round(leftX + 28 * fall); // 足が前へすべる。頭が画面の外に出ない
    drawOrbit(pen, rightX, HEAD_TOP - 4, since + 500, true);
    drawTilted(pen, img, who, lyingX, -(88 * fall - bounce), { face: since > 1000 ? 'cry' : 'shock', hands: handsTo(UP, { left: [-25, -9], right: [25, -9] }, fall), bump: { x: 10, share: swell } });
    drawFielder(pen, blit, mate, { x: rightX, face: 'shock', headY: lean, bend: lean, hands: handsTo(UP, { left: [-12, -30], right: [20, 12] }, between(since, 240, 480)) });
    drawBump(pen, rightX - 9, HEAD_TOP + lean + 4, swell);
    drawOrbit(pen, rightX, HEAD_TOP - 4, since + 500, false);
    if (fall >= 1) for (const isBack of [true, false]) drawOrbit(pen, lyingX - 58, GROUND - 52, since, isBack); // 倒れた人の頭の上
    drawFlash(pen, spot, GROUND - 56, since);
    if (since < 420) drawFlyBall(pen, mid, ms, CRASH_MS + 420);
    else drawBall(pen, mid, GROUND - 5 - Math.abs(Math.sin((since - 420) / 150)) * 15 * (1 - between(since, 420, 1180)));
  },
  // 2人とも、球を見上げて追う。ふと相手が目に入って足を止め、「どうぞ」とゆずり合う。その間に、球がぽとりと落ちる
  gap(pen, blit, { who, mate, img }, ms, mid) {
    const since = ms - LAND_MS;
    const isLanded = since >= 0;
    const noticed = ms - NOTICE_MS;
    const stepOf = (side) => approach(Math.min(ms, NOTICE_MS + 120), NOTICE_MS + 200, startX(img.w, side), mid + side * 40); // 捕る形に入りかけた所で、相手に気づく
    if (!isLanded) drawFlyShadow(pen, mid, ms, LAND_MS);
    for (const [one, side] of [[who, -1], [mate, 1]]) {
      const step = stepOf(side);
      const x = Math.round(step.x);
      const isOffering = noticed > 420;
      if (!isLanded && !isOffering) { // 球を見ていた顔が、相手のほうへ向く
        const turned = ease(between(noticed, 0, 160));
        drawChasing({ ...pen, blit }, img, one, { x, side, look: lookUp(ms, mid - step.x, flyY(ms, LAND_MS)) * (1 - turned), run: noticed < 0 && !step.isSet, step: { ...step, reach: step.reach * (1 - turned) }, slide: noticed < 0 ? 0 : Math.sin(Math.PI * between(noticed, 0, 300)) });
        if (noticed > 40) drawNotice(pen, x, HEAD_TOP - 6, between(noticed, 40, 200));
        if (noticed > 0 && noticed < 300) for (const k of [0, 1, 2]) pen.ellipse(Math.round(x - side * (6 + k * 6 + noticed / 40)), GROUND - 2 - Math.round((noticed / 60) * (k % 2)), 4 - k, 2, [226, 214, 176]); // 急に止まった土けむり
        continue;
      }
      const offer = ease(between(noticed, 420 + (side > 0 ? 200 : 0), 640 + (side > 0 ? 200 : 0)));
      const nod = isLanded ? 0 : Math.round(3 * Math.abs(Math.sin((ms - side * 90) / 150)));
      const please = side < 0 ? { left: [-18, 13], right: [27, 1] } : { left: [-27, 1], right: [18, 13] }; // 相手のほうへ、手を差しだす
      const grab = { left: [-20, -30], right: [20, -30] }; // 頭をかかえる
      drawFielder(pen, blit, one, {
        x, face: isLanded ? (since > 500 ? 'cry' : 'shock') : 'smirk', headY: nod + (isLanded && since < 450 ? 4 : 0),
        hands: isLanded ? handsTo(please, grab, ease(between(since, 420, 640))) : handsTo(REST, please, offer),
      });
      if (isLanded && since > 420) drawSweat(pen, x, HEAD_TOP + 16, since + side * 120);
    }
    if (!isLanded) drawFlyBall(pen, mid, ms, LAND_MS);
    if (isLanded) drawBall(pen, mid, GROUND - 4 - Math.abs(Math.sin(since / 120)) * 9 * (1 - between(since, 0, 480)));
    if (isLanded && since < 260) for (const dx of [-9, 0, 9]) pen.ellipse(mid + dx + Math.round((dx * since) / 200), GROUND - 3 - Math.round(since / 50), 3, 2, [226, 214, 176]);
  },
  // しゃがんで待つが、球は股の間を抜ける。きょろきょろ探す
  tunnel(pen, blit, { who }, ms, mid) {
    const since = ms - HIT_MS;
    const q = between(ms, 120, HIT_MS + 300);
    const y = 206 - 62 * q;
    const roll = () => { drawBall(pen, mid + Math.round(Math.sin(q * 9) * 2), y - Math.abs(Math.sin(q * 11)) * 4 * (1 - q), Math.round(6 - 3 * q)); };
    const isPast = y < GROUND - 6;
    if (isPast && q < 1) roll();
    const isPuzzled = since > 380;
    const isAware = since > 1080;
    const look = isPuzzled && !isAware ? Math.round(Math.sin((since - 380) / 110) * 5) : 0;
    const low = isPuzzled ? 1 - ease(between(since, 380, 560)) : ease(between(ms, 200, 480));
    drawFielder(pen, blit, who, { x: mid + look, face: isAware ? 'shock' : 'base', bend: Math.round(13 * low), headY: Math.round(3 * low), hop: isAware ? Math.round(Math.abs(Math.sin((since - 1080) / 95)) * 11 * (1 - between(since, 1080, 1500))) : 0, footX: [-9 * low, 9 * low], hands: isAware ? { left: [-24, -26], right: [24, -26] } : handsTo(REST, DOWN, low) });
    if (!isPast) roll();
    if (isAware) drawSweat(pen, mid, HEAD_TOP + 16, since);
  },
  // 塁の上で跳びあがるが、送球は、はるか上を越える
  wild(pen, blit, { who }, ms, mid) {
    const since = ms - HIT_MS;
    const jump = Math.sin(Math.PI * between(ms, HIT_MS - 260, HIT_MS + 260));
    const isPast = since > 280;
    const crane = isPast ? 0 : -3 * jump;
    drawFielder(pen, blit, who, { x: mid, face: isPast ? 'shock' : ms > HIT_MS - 260 ? 'kiai' : 'base', hop: Math.round(24 * jump), headY: Math.round(crane), hands: isPast ? handsTo(UP, { left: [-22, 6], right: [22, 6] }, between(since, 280, 520)) : { left: [-14, -28], right: [18, -47] } });
    if (isPast) drawSweat(pen, mid, HEAD_TOP + 16, since);
    const q = between(ms, 180, HIT_MS + 420);
    drawBall(pen, -10 + (mid * 2 + 30) * q, 44 - 26 * Math.sin(q * Math.PI) - 8 * q, 4);
  },
};

// 内野の地面。本塁のほうから見た景色で、守る場所ごとに、塁と白線の見え方がちがう
// 走路の土は、外野の芝と内野の芝にはさまれた帯。塁は [横の割合, 縦, 大きさ]、line は白線の [上の横, 下の横]
const INFIELD = {
  一: { base: [0.78, 156, 1.1], line: [0.95, 0.78], tilt: 9 }, // 塁は、白線の内側（二塁の側）に置く
  三: { base: [0.22, 156, 1.1], line: [0.05, 0.22], tilt: -9 },
  二: { base: [0.13, 143, 0.75], tilt: 4 },
  遊: { base: [0.87, 143, 0.75], tilt: -4 },
};
export function drawInfield(pen, at, { grass, dirt, dirtEdge, dirtMark, mound }, W, H, hasBase = true) {
  const mid = W / 2;
  if (at === '投' || !INFIELD[at]) {
    pen.ellipse(mid, 180, 112, 30, dirtEdge);
    pen.ellipse(mid, 180, 108, 27, dirt);
    pen.ellipse(mid, 175, 80, 17, mound);
    pen.rect(mid - 20, 160, mid + 20, 165, INK);
    pen.rect(mid - 19, 161, mid + 19, 164, BALL);
    return;
  }
  const { base: [bx, by, size], line, tilt } = INFIELD[at];
  const slope = (x) => (tilt * (x - mid)) / mid; // 塁のほうへ、帯がかたむく
  for (let x = 0; x < W; x++) {
    const [top, bottom] = [134 + slope(x) * 0.4 + ((x - mid) / mid) ** 2 * 3, 188 + slope(x) + ((x - mid) / mid) ** 2 * -5];
    pen.rect(x, top - 2, x + 1, top, dirtEdge);
    pen.rect(x, top, x + 1, bottom, dirt);
    pen.rect(x, bottom, x + 1, bottom + 2, dirtEdge);
    for (let y = bottom + 2; y < H; y++) pen.rect(x, y, x + 1, y + 1, grass[Math.floor((y - 90) / 9) % 2]);
  }
  for (let i = 0; i < 30; i++) pen.rect((i * 67) % W, 140 + ((i * 37) % 40), ((i * 67) % W) + 2 + (i % 2), 141 + ((i * 37) % 40), dirtMark ?? dirtEdge);
  if (line) for (let y = 91; y < H; y++) { // 柵ぎわから、本塁のほうへ
    const x = W * (line[0] + (line[1] - line[0]) * ((y - 91) / (H - 91)));
    pen.rect(x, y, x + 2 + (y > 165), y + 1, BALL);
  }
  if (!hasBase) return; // 塁は、場面のほうで描く
  const x = W * bx;
  pen.rect(x - 15 * size, by - 5 * size, x + 15 * size, by + 6 * size, INK);
  pen.rect(x - 14 * size, by - 4 * size, x + 14 * size, by + 1 * size, BALL);
  pen.rect(x - 14 * size, by + 1 * size, x + 14 * size, by + 5 * size, [206, 204, 192]);
}

// scene は { kind, at（守る場所）, who, mate: { look（敵なら null）, rivalFace, isLeft }, enemyTeam }
export function composeBlunder({ kind, at, who, mate, side, isFront, isDusty, enemyTeam }, ms, W = 210) {
  const img = { ...composePark(W, enemyTeam), rival: teamStyle(enemyTeam) };
  const pen = { ...penOf(img) };
  const mid = Math.round(W / 2);
  if (kind === 'wild') drawPlace(pen, 'first', enemyTeam, { width: W, height: img.h, ground: GROUND, bagX: mid });
  else {
    const { duel, isDeck } = parkOf(enemyTeam);
    if (isDeck) paintDeck((x, y, color) => pen.rect(x, y, x + 1, y + 1, color), { w: W, h: img.h, plate: mid, top: 84 }, duel);
    else for (let y = 90; y < img.h; y++) pen.rect(0, y, W, y + 1, duel.grass[Math.floor((y - 90) / 9) % 2]);
    if (['tunnel', 'sway', 'hop', 'slip', 'stuck'].includes(kind)) drawInfield(pen, at, duel, W, img.h);
  }
  if (kind !== 'bump' && kind !== 'gap') {
    pen.dyed(img.rival, (blit) => SCENES[kind](pen, blit, { who, mate, img, side, isFront, isDusty }, ms, mid));
    if (kind === 'sway') leanShip(img, side * 15 * leanAt(ms));
    return img;
  }
  // 後ろの打球なので、人と球を縦に長い別の紙へ描いてから、奥へずらして重ねる
  const layer = { w: W, h: img.h + 50, data: new Uint8ClampedArray(W * (img.h + 50) * 4), rival: img.rival };
  const layerPen = { ...penOf(layer), shadow: (x, y, rx) => pen.shadow(x, y - DEEP, rx) }; // 足元の影は、芝のほうへ落とす
  layerPen.dyed(img.rival, (blit) => SCENES[kind](layerPen, blit, { who, mate, img: layer }, ms, mid));
  for (let i = 0, from = DEEP * W * 4; i < img.data.length; i += 4) if (layer.data[from + i + 3]) img.data.set(layer.data.subarray(from + i, from + i + 4), i);
  return img;
}

// ---- 死球のあと。投球のときと同じ画角のまま見せる。喜ぶ場面（cheer.js）と同じ枠に出す ----
const DUEL_W = 262; // 枠の高さに合わせた、横のドット数
const BAT_DOWN = { turn: 60, lift: -40, handX: -20, handY: -16, handZ: 1, headX: 0, isFacing: true }; // バットを下ろして、投手を見る
const BRIM = { throwX: 29, throwY: -46, throwZ: 1, wrist: -58 }; // 投げる手を、帽子のつばへ
const PITCHER_STAND = { ...readyForm(0), hasBall: false, wrist: 172, throwX: 20, throwY: -13, throwZ: -1, gloveX: -20, gloveY: -13, back: 'square', frontX: 10, frontY: -1, pivotX: -10, headX: 0 };
const lifted = (form, dy) => Object.fromEntries(Object.entries(form).map(([key, value]) => [key, /Y$/.test(key) ? value + dy : value]));

// 帽子のつばに手をやって、頭を下げる投手の形。times は、下げ始める時刻の並び
function bowForm(ms, times) {
  const bow = Math.max(0, ...times.map((from) => Math.sin(Math.PI * between(ms, from, from + 560))));
  const reach = ease(between(ms, 120, 400));
  const form = { ...PITCHER_STAND };
  for (const key of ['throwX', 'throwY', 'wrist']) form[key] = mix([PITCHER_STAND[key]], [BRIM[key]], reach)[0];
  return { ...form, throwZ: reach > 0.5 ? 1 : -1, headY: Math.round(15 * bow), hipY: Math.round(4 * bow), throwY: form.throwY + 15 * bow };
}
const homeOf = ({ isLeft }, { plate, batter }) => (isLeft ? 2 * plate - batter : batter);

// 打者は「気にするな」と、軽く片手を上げ、当たった所をさすりながら、一塁（画面の左）へ歩いていく
const WALK_MS = { right: [900, 3300], left: [1500, 3500] }; // 左打者は投手のかげになりやすいので、その場で手を上げてから歩く
export function composeSorry({ main, foe, catcher, enemyTeam }, ms) {
  const img = { ...composePark(DUEL_W, enemyTeam), rival: teamStyle(enemyTeam) };
  const pen = { ...penOf(img) };
  const spots = layoutFor(DUEL_W);
  const home = homeOf(foe, spots);
  const share = between(ms, ...WALK_MS[foe.isLeft ? 'left' : 'right']);
  const isWalking = share > 0;
  const side = foe.isLeft ? -1 : 1; // 当たるのは、投手に向いている側（右打者なら左半身から背中）。正面から見ると、右打者は画面の右
  const rub = Math.round(Math.sin(ms / 85) * 3);
  const lift = ease(between(ms, 600, 840)) * (1 - ease(between(ms, 2300, 2600)));
  const sore = [side * 14, 12 + rub]; // 腰のうしろ寄り
  const free = mix([-side * 17, 15], [-side * 25, -3], lift); // 肩の高さまで
  drawUmpire(pen, spots.catcher, foe.isLeft ? 1 : -1, null);
  drawBat(img, { x: home + side * 4, y: 155 }, { turn: 78, lift: 0, length: 44 }); // 打席に置いてきたバット
  pen.dyed(teamStyle(enemyTeam), (blit) => {
    pen.blit = blit;
    drawPerson(pen, { look: catcher?.look ?? 'rival', rivalFace: catcher?.rivalFace, x: spots.catcher, ground: 146, gear: true });
    drawPerson(pen, {
      look: foe.look ?? 'rival', rivalFace: foe.rivalFace, x: Math.round(home + ((foe.isLeft ? -10 : 22) - home) * share), ground: Math.round(152 + 20 * share),
      face: ms < 520 ? 'cry' : lift > 0.4 ? 'smirk' : 'base', stepMs: isWalking ? ms * 0.62 : null, hands: side < 0 ? { left: sore, right: free } : { left: free, right: sore },
    });
  });
  drawSide(img, spots.pitcher - (foe.isLeft ? 22 : 0), main.isLeft, (x) => drawPitcher(img, main.look ?? 'rival', x, { form: bowForm(ms, [460, 1120]) }, null, main.art));
  return img;
}

// 打者がバットを下げたまま、投手をにらみつける。投手はあわてて、何度も頭を下げる
export function composeGlare({ main, foe, catcher, enemyTeam, isOwnBatting }, ms) {
  const { batter, pitcher } = idlePose(isOwnBatting, 99999);
  const turn = ease(between(ms, 380, 620)); // 痛がってから、ゆっくり顔を上げる
  const img = composeDuel({
    isOwnBatting, ball: null, ownLook: isOwnBatting ? foe.look : main.look, catcherLook: catcher?.look ?? undefined, rivalFace: isOwnBatting ? catcher?.rivalFace : foe.rivalFace,
    batter: { ...batter, isLeft: foe.isLeft, face: turn > 0.4 ? 'kiai' : 'cry', hop: 0, walk: null, form: { ...batter.form, ...BAT_DOWN, headY: Math.round(7 * (1 - turn)), trail: [] } },
    pitcher: { ...pitcher, isLeft: main.isLeft, form: bowForm(ms, [620, 1180, 1740]) },
  }, DUEL_W, enemyTeam, ms);
  const pen = penOf(img);
  const spots = layoutFor(DUEL_W);
  if (turn >= 1) drawAnger(pen, homeOf(foe, spots) + (foe.isLeft ? -19 : 19), 78, ms);
  if (ms > 560) drawSweat(pen, spots.pitcher, 104, ms);
  return img;
}
// 痛すぎて、ひざをつき、頭をたれて悶絶する。捕手がのぞきこみ、投手は跳びあがってから、あやまる
export function composeAgony({ main, foe, catcher, enemyTeam }, ms) {
  const img = { ...composePark(DUEL_W, enemyTeam), rival: teamStyle(enemyTeam) };
  const pen = { ...penOf(img) };
  const spots = layoutFor(DUEL_W);
  const home = homeOf(foe, spots);
  const side = foe.isLeft ? -1 : 1; // 当たったのは、投手に向いている側
  const drop = ease(between(ms, 260, 620)); // ひざをつく
  const sink = ease(between(ms, 950, 1500)); // 頭をたれる
  const pant = drop >= 1 ? Math.round(Math.sin(ms / 150)) : 0; // 荒い息
  const x = home + (ms > 180 && ms < 2300 ? Math.round(Math.sin(ms / 34) * 1.4) : 0);
  const jump = Math.round(8 * Math.sin(Math.PI * between(ms, 180, 420)));
  const come = ease(between(ms, 700, 1150)); // 捕手が、1歩よる
  drawUmpire(pen, spots.catcher, foe.isLeft ? 1 : -1, null);
  drawBat(img, { x: home + side * 4, y: 158 }, { turn: 78, lift: 0, length: 44 });
  pen.dyed(teamStyle(enemyTeam), (blit) => {
    pen.blit = blit;
    drawPerson(pen, { look: catcher?.look ?? 'rival', rivalFace: catcher?.rivalFace, x: Math.round(spots.catcher + side * 7 * come), ground: 146, gear: true, face: ms > 420 ? 'shock' : 'base', headY: Math.round(3 * come) });
    drawPerson(pen, {
      look: foe.look ?? 'rival', rivalFace: foe.rivalFace, x, ground: 154, face: ms < 260 ? 'shock' : 'cry', bend: Math.round(15 * drop), headY: Math.round(3 * drop + 6 * sink) + pant, footX: [-8 * drop, 8 * drop],
      hands: { [side < 0 ? 'left' : 'right']: mix([side * 17, 15], [side * 15, 6], drop), [side < 0 ? 'right' : 'left']: mix([-side * 17, 15], [side * 6, 10], drop) }, // 両手で、痛む所をおさえる
    });
  });
  if (drop >= 1) drawSweat(pen, x, 106 + Math.round(6 * sink), ms);
  drawSide(img, spots.pitcher - (foe.isLeft ? 22 : 0), main.isLeft, (at) => drawPitcher(img, main.look ?? 'rival', at, { form: lifted(ms < 700 ? PITCHER_STAND : bowForm(ms - 700, [500, 1180]), -jump) }, null, main.art));
  return img;
}
// 怒りの印。どくどくと、大きくなったり小さくなったりする
function drawAnger(pen, x, y, ms) {
  const size = Math.sin(ms / 95) > 0 ? 4 : 3;
  for (const color of [INK, [226, 48, 36]]) for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const wide = color === INK ? 1 : 0;
    pen.rect(x + dx * 2 - (dx < 0 ? size : 0) - wide, y + dy * 2 - (dy < 0 ? 2 : 0) - wide, x + dx * 2 + (dx > 0 ? size : 0) + wide, y + dy * 2 + (dy > 0 ? 2 : 0) + wide, color);
    pen.rect(x + dx * 2 - (dx < 0 ? 2 : 0) - wide, y + dy * 2 - (dy < 0 ? size : 0) - wide, x + dx * 2 + (dx > 0 ? 2 : 0) + wide, y + dy * 2 + (dy > 0 ? size : 0) + wide, color);
  }
}

// 2度目。投手と打者が、にらみながら少しずつ近づく。捕手があわてて走ってきて、間に入る
const NEAR_MS = [200, 1500];
const RUSH_MS = [1420, 1800];
export function composeStare({ main, foe, catcher, enemyTeam }, ms) {
  const img = { ...composePark(DUEL_W, enemyTeam), rival: teamStyle(enemyTeam) };
  const pen = { ...penOf(img) };
  const spots = layoutFor(DUEL_W);
  const [home, mound] = [homeOf(foe, spots), spots.pitcher];
  const steps = 5; // 1歩ずつ、間をおいて近づく
  const walked = between(ms, ...NEAR_MS) * steps;
  const near = (Math.floor(walked) + ease(Math.min(1, (walked % 1) * 2))) / steps;
  const stepping = ms > NEAR_MS[0] && ms < NEAR_MS[1] && (walked % 1) < 0.5 ? (walked % 1) * 2 * Math.PI : 0;
  const rush = ease(between(ms, ...RUSH_MS));
  const apart = ease(between(ms, RUSH_MS[1] - 60, RUSH_MS[1] + 180));
  const glare = ms > NEAR_MS[1] - 250 && ms < RUSH_MS[1] - 60;
  const shake = glare ? Math.round(Math.sin(ms / 26) * 1.5) : 0;
  const foeX = Math.round(home + (166 - home) * near + 17 * apart - shake);
  const foeFoot = Math.round(152 + 20 * near - 3 * apart);
  const mainX = Math.round(mound + (84 - mound) * near - 13 * apart + shake);
  drawUmpire(pen, spots.catcher, foe.isLeft ? 1 : -1, ms > RUSH_MS[0] ? { call: 'safe', sinceMs: Math.min(400, ms - RUSH_MS[0]) } : null);
  drawBat(img, { x: home - 16, y: 154 }, { turn: 78, lift: 0, length: 44 }); // 打席に置いてきたバット
  const drawCatcher = (x, foot) => drawPerson(pen, {
    look: catcher?.look ?? 'rival', rivalFace: catcher?.rivalFace, x, ground: foot, gear: true, face: 'shock', stepMs: rush > 0 && rush < 1 ? ms : null,
    hands: rush < 1 ? REST : { left: [-29, -4 + Math.round(Math.sin(ms / 60) * 2)], right: [29, -4 - Math.round(Math.sin(ms / 60) * 2)] },
  });
  pen.dyed(teamStyle(enemyTeam), (blit) => {
    pen.blit = blit;
    if (rush < 0.3) drawCatcher(Math.round(spots.catcher + (124 - spots.catcher) * rush), Math.round(144 + 36 * rush));
    drawPerson(pen, { look: foe.look ?? 'rival', rivalFace: foe.rivalFace, x: foeX, ground: foeFoot, face: 'kiai', stepMs: stepping ? ms : null, hands: { left: [-19, 8], right: [19, 8] } });
    if (rush >= 0.3) drawCatcher(Math.round(spots.catcher + (124 - spots.catcher) * rush), Math.round(144 + 36 * rush));
  });
  drawSide(img, mainX, main.isLeft, (x) => drawPitcher(img, main.look ?? 'rival', x, { form: lifted({ ...PITCHER_STAND, throwX: 21, throwY: -15, frontY: -1 - Math.round(Math.max(0, Math.sin(stepping)) * 4), hipY: 1 - Math.round(Math.sin(stepping / 2) * 2) }, -7 * near) }, null, main.art));
  if (glare) for (let i = 0; i < 7; i++) { // ぶつかる視線の火花
    const y = 118 + Math.round(Math.sin(i * 2.1 + ms / 60) * 6);
    pen.rect(112 + i * 5, y, 116 + i * 5, y + 3, i % 2 ? STAR : BALL);
  }
  if (rush >= 1) drawSweat(pen, 124, 180 - 29 - 54, ms);
  return img;
}
addCheers({ sorry: { compose: composeSorry, ms: 3000 }, glare: { compose: composeGlare, ms: 2500 }, agony: { compose: composeAgony, ms: 3000 }, stare: { compose: composeStare, ms: 3200 } });
export const SORRY_TITLES = { sorry: '気にするな、と一塁へ', glare: 'ギロリ……！', agony: '痛すぎて、悶絶……！', stare: '両軍、にらみ合い！' };

// 場面のあいだ、擬音と説明を重ねる
export function showComicWord(root, [word, text], delayMs = 0, untilMs = null, top = null) { // untilMs は、次の文字にゆずって消える時刻。top は、回と点の札をよけて下げるときの位置
  const scene = root.querySelector('.rm-scene');
  if (!scene) return;
  const layer = scene.ownerDocument.createElement('p');
  layer.className = 'cm-word';
  layer.style.setProperty('--cm-delay', `${delayMs}ms`);
  layer.innerHTML = '<b></b><span></span>';
  layer.querySelector('b').textContent = word;
  layer.querySelector('span').textContent = text; // 名前は、選手が自由に付けられる
  if (top !== null) layer.style.top = `${top}px`;
  scene.append(layer);
  if (untilMs !== null) layer.animate?.([{ visibility: 'hidden' }, { visibility: 'hidden' }], { delay: untilMs, duration: 1, fill: 'forwards' });
}
export const closeComicWord = (root) => root.querySelectorAll('.cm-word').forEach((one) => one.remove());
export const showBlunderWord = (root, { kind, names }) => showComicWord(root, [BLUNDER_WORDS[kind][0], `${names.join('と')}${BLUNDER_WORDS[kind][1]}`], hitMsOf(kind));
