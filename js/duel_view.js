// 投手の後ろから打者を見る画面を、1枚の画像（RGBA）に組み立てる。
// 人物は自作キャラの部品（soldier_art.js、専用の絵がある人は gaspar_art.js・unique_shortstop_art.js・unique_pitcher_art.js・hirata_art.js・kuroda_art.js・saeki_art.js・washio_art.js・teim_art.js・touji_art.js・akai_art.js、補充兵は recruit_art.js、対戦相手は rival_art.js、早瀬は相手でも自軍でも hayase_art.js、相手の雪村は yukimura_art.js、相手の轟と鬼頭は tanker_art.js、相手の御影は mikage_art.js、相手の氷室は himuro_art.js、相手の獅子堂は shishidou_art.js、相手の天城は amagi_art.js）、木は art.js の球場を使い、ほかは下の関数で描く。
import { CIRCLE_SHIFT } from './clutch_routines.js';
import { drawBehind, drawProfile, drawTwisted, isTwisted, twistedView } from './twist_view.js';
import { drawMovingCatcher } from './standing_catcher.js';
import { drawCatcherGear, drawCatcherMask, drawUmpire, UMPIRE_FOOT, umpireSide } from './plate_gear.js';
import { ART } from './art.js';
import { filledHole, parkOf, puddle, sunSpot } from './ballparks.js';
import { batLine } from './batting_form.js';
import { drawDust } from './dust.js';
import { drawDuelFires } from './night_light.js';
import { CELL, courseOffset } from './course.js';
import { bendAt } from './pitch_types.js';
import { ballOnFingers, releasePoint } from './pitching_form.js';
import { decodeAsset } from './pixels.js';
import { GASPAR_ART } from './gaspar_art.js';
import { HAYASE_ART, HAYASE_OWN_ART } from './hayase_art.js';
import { HIMURO_ART } from './himuro_art.js';
import { MOERUO_ART } from './moeruo_art.js';
import { RAU_ART } from './rau_art.js';
import { AKAI_ART } from './akai_art.js';
import { AMAGI_ART } from './amagi_art.js';
import { SHISHIDOU_ART } from './shishidou_art.js';
import { SCORPION_ART } from './scorpion_art.js';
import { SHARK_ART } from './shark_art.js';
import { HIRATA_ART } from './hirata_art.js';
import { KURODA_ART } from './kuroda_art.js';
import { RECRUIT_ART } from './recruit_art.js';
import { RIVAL_ART } from './rival_art.js';
import { SAEKI_ART } from './saeki_art.js';
import { MIKAGE_ART } from './mikage_art.js';
import { KITOU_ART, TODOROKI_ART } from './tanker_art.js';
import { TEIM_ART } from './teim_art.js';
import { TOUJI_ART } from './touji_art.js';
import { UNIQUE_PITCHER_ART } from './unique_pitcher_art.js';
import { mixedParts } from './mixed_looks.js';
import { OWN_LOOK } from './player_looks.js';
import { UNIQUE_SHORTSTOP_ART } from './unique_shortstop_art.js';
import { WASHIO_ART } from './washio_art.js';
import { AIRFIELD_PARK_ART } from './airfield_park_art.js'; import { paintMeadow } from './airfield_view.js'; import { BRIDGE_PARK_ART } from './bridge_park_art.js';
import { DECK_PARK_ART } from './deck_park_art.js';
import { bobSea, paintDeck, paintRail } from './deck_view.js';
import { drawFencePatches, drawMownGrass, drawRakeMarks } from './park_ground.js';
import { HQ_PARK_ART } from './hq_park_art.js';
import { JUNGLE_PARK_ART } from './jungle_park_art.js';
import { WEST_PARK_ART } from './west_park_art.js';
import { YUKIMURA_ART } from './yukimura_art.js';
import { enemyPitcherOf } from './rivals.js';
import { paintFlame, paintSweat } from './heat_view.js';
import { hazeColor, swayTrees } from './scene_air.js';
import { drawDirtSnow, drawFieldSnow, drawNearIce } from './snow_ground.js';
import { SNOW_PARK_ART } from './snow_park_art.js';
import { NEAR_SCALE, SOLDIER_ART } from './soldier_art.js';
import { dyeAsset, teamStyle } from './team_colors.js';

export const VIEW_H = 200;
const WAIST = 29; // 足元から、頭と胴の境目までの高さ
const BATTER_FOOT = 152;
const CATCHER_FOOT = 144;
const PITCHER_FOOT = 198;
const BALL_HEIGHT = 20;
const MITT = { x: 6, y: -10 };
const TRAIL_STEPS = 16;
const TREES = { left: 26, right: 214, top: 18, bottom: 87 }; // 球場の絵から使う範囲。ヤシの葉先まで入れる
const FENCE_Y = 67;
const GRASS_Y = 84;
const POST_TOP = FENCE_Y - 4;
// 遠景の絵がある球場。sway は木の揺れる幅で、針葉樹や密林はヤシより小さい。lift は、柵の上に積もった雪の分
const PARK_ART = {
  snow: { art: SNOW_PARK_ART, sway: 1.5, lift: 2 },
  west: { art: WEST_PARK_ART, sway: 1.8, lift: 0 },
  jungle: { art: JUNGLE_PARK_ART, sway: 1.4, lift: 0 },
  hq: { art: HQ_PARK_ART, sway: 1.8, lift: 0 },
  bridge: { art: BRIDGE_PARK_ART, sway: 1.8, lift: 0 },
  deck: { art: DECK_PARK_ART, sway: 1.2, lift: 0 }, airfield: { art: AIRFIELD_PARK_ART, sway: 1, lift: 0 },
};
// 影は外から順に重ね、足が触れる中心ほど濃くする。光は左上なので、右へ少しずらす
const SHADOW_RINGS = [{ size: 1, ry: 4 }, { size: 0.8, ry: 3 }, { size: 0.55, ry: 2 }];
const SHADOW_KEEP = [0.78, 0.8, 0.88]; // 1枚重ねるごとに残る赤・緑・青。青を多く残し、色をにごらせない
const SHADOW_SHIFT = 3;

const INK = [58, 24, 18];
const COLORS = {
  chalk: [250, 248, 236], ball: [255, 255, 250],
  wood: [222, 170, 96], woodLight: [244, 206, 140],
};

// 帽子のマークの中心（首の付け根から見た位置）
const CAP_MARK = { x: 0, y: -40 };
const SIDE_CAP_MARK = { x: -5, y: -40 };
const UNCAPPED_ART = { ...HAYASE_ART, ...YUKIMURA_ART, ...TODOROKI_ART, ...KITOU_ART, ...MIKAGE_ART, ...HIMURO_ART, ...SHISHIDOU_ART, ...AMAGI_ART, ...SCORPION_ART, ...SHARK_ART, ...MOERUO_ART, ...RAU_ART }; // 野球帽をかぶらない相手（早瀬・雪村・轟・鬼頭・御影・氷室・獅子堂・天城・黒サソリ・シャーク・燃エル男・ラウ）。チームのマークを入れない
const hasNoMark = (name) => Object.hasOwn(UNCAPPED_ART, name);
const capMarkOf = (name) => (hasNoMark(name) ? null : name.startsWith('head_side_') ? SIDE_CAP_MARK : name.startsWith('head_') ? CAP_MARK : null);

const PARTS = { ...SOLDIER_ART, ...GASPAR_ART, ...UNIQUE_SHORTSTOP_ART, ...UNIQUE_PITCHER_ART, ...HIRATA_ART, ...KURODA_ART, ...SAEKI_ART, ...WASHIO_ART, ...TEIM_ART, ...TOUJI_ART, ...AKAI_ART, ...RECRUIT_ART, ...RIVAL_ART, ...HAYASE_OWN_ART, ...UNCAPPED_ART };
Object.assign(PARTS, mixedParts(PARTS, hasNoMark));

const RIVAL_LOOK = 'rival';

const partCache = new Map();
function part(name, rival) {
  const isRival = name.endsWith('_rival');
  const key = isRival ? `${rival.name}/${name}` : name;
  if (!partCache.has(key)) {
    if (!PARTS[name]) throw new Error(`人物の部品がありません: ${name}`);
    const sprite = decodeAsset(isRival ? dyeAsset(PARTS[name], rival) : PARTS[name]);
    const style = isRival ? rival : PARTS[name].mark;
    const center = style && capMarkOf(name);
    partCache.set(key, center ? withMark(sprite, style, center) : sprite);
  }
  return partCache.get(key);
}

// 帽子の正面に、チームのマークを入れた絵を返す
function withMark(sprite, { mark, markColor }, center) {
  const data = sprite.data.slice();
  const color = [1, 3, 5].map((i) => parseInt(markColor.slice(i, i + 2), 16));
  const left = center.x - sprite.ox - Math.floor(mark[0].length / 2);
  const top = center.y - sprite.oy - Math.floor(mark.length / 2);
  mark.forEach((row, j) => [...row].forEach((dot, i) => {
    if (dot === '#') data.set(color, ((top + j) * sprite.w + left + i) * 4);
  }));
  return { ...sprite, data };
}

export function layoutFor(width) {
  const batter = Math.round(width * 0.74);
  const plate = batter - 46;
  return { batter, plate, catcher: plate - 14, pitcher: Math.round(width * 0.23) };
}

function put(img, x, y, color) {
  if (x < 0 || y < 0 || x >= img.w || y >= img.h) return;
  const at = (y * img.w + x) * 4;
  [img.data[at], img.data[at + 1], img.data[at + 2]] = color;
  img.data[at + 3] = 255;
}

function rect(img, x0, y0, x1, y1, color) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) put(img, x, y, color);
}

function ellipse(img, cx, cy, rx, ry, color) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
    const half = rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2));
    for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) put(img, x, y, color);
  }
}

function shadow(img, footX, cy, rx) {
  const cx = footX + SHADOW_SHIFT;
  for (const ring of SHADOW_RINGS) darkenEllipse(img, cx, cy, rx * ring.size, ring.ry);
}

function darkenEllipse(img, cx, cy, rx, ry) {
  for (let y = cy - ry; y <= cy + ry; y++) {
    if (y < 0 || y >= img.h) continue;
    const half = Math.round(rx * Math.sqrt(1 - ((y - cy) / (ry + 0.5)) ** 2)); // +0.5 は、端が1ドットだけ尖るのを防ぐ
    for (let x = Math.max(0, cx - half); x <= Math.min(img.w - 1, cx + half); x++) {
      const at = (y * img.w + x) * 4;
      for (let i = 0; i < 3; i++) img.data[at + i] *= SHADOW_KEEP[i];
    }
  }
}

// lean は体の傾き。pivotY（腰の高さ）から上へ離れた行ほど、横へずらす
function blit(img, name, x, y, lean = 0, pivotY = 0) {
  const sprite = part(name, img.rival);
  const left = Math.round(x) + sprite.ox;
  const top = Math.round(y) + sprite.oy;
  for (let j = 0; j < sprite.h; j++) {
    const slide = lean ? Math.round((pivotY - top - j) * lean) : 0;
    for (let i = 0; i < sprite.w; i++) {
      const at = (j * sprite.w + i) * 4;
      if (sprite.data[at + 3]) put(img, left + slide + i, top + j, sprite.data.subarray(at, at + 3));
    }
  }
}

// 傾けた足。tilt が正ならつま先（左）を軸にかかとを上げ、負ならかかとを軸につま先を上げる
function blitFoot(img, name, x, y, tilt = 0) {
  const sprite = part(name, img.rival);
  const left = Math.round(x) + sprite.ox;
  const top = Math.round(y) + sprite.oy;
  const lift = (i) => Math.round(Math.max(0, tilt > 0 ? (i - 4) * tilt : (i - (sprite.w - 5)) * tilt));
  for (let i = 0; i < sprite.w; i++) {
    for (let j = 0; j < sprite.h; j++) {
      const at = (j * sprite.w + i) * 4;
      if (sprite.data[at + 3]) put(img, left + i, top + j - lift(i), sprite.data.subarray(at, at + 3));
    }
  }
}

function line(img, x0, y0, x1, y1, color) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) {
    put(img, Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), color);
  }
}

// ---- 背景（画面の幅ごとに1回だけ描く） ----
function drawPalms(img) {
  const field = decodeAsset(ART.scenes.field);
  const span = TREES.right - TREES.left;
  for (let y = 0; y < TREES.bottom - TREES.top; y++) {
    const from = TREES.top + y;
    for (let x = 0; x < img.w; x++) {
      const step = x % (span * 2);
      const at = (from * field.w + TREES.left + (step < span ? step : span * 2 - 1 - step)) * 4;
      put(img, x, y, hazeColor(field.data.subarray(at, at + 3)));
    }
  }
}

// 横に長い絵を、左から並べて写す。透ける所は飛ばす
function drawStrip(img, asset, top = 0) {
  const strip = decodeAsset(asset);
  for (let y = 0; y < strip.h; y++) for (let x = 0; x < img.w; x++) {
    const at = (y * strip.w + (x % strip.w)) * 4;
    if (strip.data[at + 3]) put(img, x, top + y, strip.data.subarray(at, at + 3));
  }
}

// 木から木へ滑空する、ヒヨケザル。ときどき、奥を横切る
const GLIDE = { everyMs: 9000, ms: 3200 };
function drawGlider(img, ms) {
  const share = (ms % GLIDE.everyMs) / GLIDE.ms;
  if (share >= 1) return;
  const body = decodeAsset(JUNGLE_PARK_ART.glider);
  const [left, top] = [Math.round(share * (img.w + 44) - 22), Math.round(35 + 20 * share ** 1.6 + Math.sin(share * 14))];
  for (let y = 0; y < body.h; y++) for (let x = 0; x < body.w; x++) {
    const at = (y * body.w + x) * 4;
    if (body.data[at + 3]) put(img, left + x, top + y, body.data.subarray(at, at + 3));
  }
}

function drawFence(img, { duel: colors, snow, isDeck, isOpen }) {
  if (isOpen) return paintMeadow((x, y, color) => put(img, x, y, color), { w: img.w, top: FENCE_Y, bottom: GRASS_Y }, colors);
  if (isDeck) return paintRail((x, y, color) => put(img, x, y, color), { w: img.w, top: FENCE_Y, bottom: GRASS_Y }, colors);
  rect(img, 0, FENCE_Y, img.w, GRASS_Y, colors.fence);
  for (const y of [FENCE_Y, FENCE_Y + 8, GRASS_Y - 1]) rect(img, 0, y, img.w, y + 1, INK);
  for (let x = 6; x < img.w; x += 26) {
    rect(img, x, FENCE_Y - 3, x + 4, GRASS_Y, colors.fenceDark);
    rect(img, x, POST_TOP, x + 4, FENCE_Y - 3, INK);
  }
  if (colors.fencePatch) drawFencePatches(rect, img, { top: FENCE_Y, bottom: GRASS_Y }, colors.fencePatch);
  if (snow) drawFenceSnow(img, snow);
}

// 柵の上と柱に積もった雪と、柵の足元に寄せた雪
function drawFenceSnow(img, { light, base, shade }) {
  for (let x = 0; x < img.w; x++) {
    const depth = 3 + Math.round(Math.sin(x / 5) + Math.sin(x / 13));
    rect(img, x, FENCE_Y - 1, x + 1, FENCE_Y + 1 + Math.max(0, depth - 1), light);
    const bank = 8 + Math.round(2 * Math.sin(x / 17) + 1.5 * Math.sin(x / 7 + 1));
    rect(img, x, GRASS_Y - bank, x + 1, GRASS_Y + 3, base);
    rect(img, x, GRASS_Y - bank, x + 1, GRASS_Y - bank + 2, light);
    rect(img, x, GRASS_Y + 2, x + 1, GRASS_Y + 4 + (Math.sin(x / 6) > 0 ? 1 : 0), shade);
  }
  for (let x = 6; x < img.w; x += 26) rect(img, x - 1, POST_TOP - 2, x + 5, POST_TOP + 1, light);
}

// 埋めた爆弾の穴（横の割合・縦・大きさ）
const FILLED = [[0.07, 103, 17, 3], [0.36, 94, 11, 2], [0.93, 101, 16, 3]];

// 草の上に残った水たまり（横の割合・縦・大きさ）
const PUDDLES = [[0.04, 101, 13, 2], [0.31, 93, 12, 2], [0.95, 112, 13, 2]];

// 木漏れ日（横の割合・縦・大きさ）
const DAPPLES = [[0.05, 96, 15, 3], [0.2, 108, 12, 3], [0.34, 91, 13, 2], [0.52, 99, 16, 3], [0.7, 92, 12, 2], [0.84, 104, 15, 3], [0.97, 94, 12, 2]];

function drawGround(img, at, { duel: colors, snow, puddle: water, filled, dapple, isMown, isRaked, isDeck }) {
  for (let y = GRASS_Y; y < img.h; y++) rect(img, 0, y, img.w, y + 1, colors.grass[Math.floor((y - GRASS_Y) / 9) % 2]);
  if (isMown) drawMownGrass(put, img, { plate: at.plate, top: GRASS_Y }, colors.grass);
  if (isDeck) paintDeck((x, y, color) => put(img, x, y, color), { w: img.w, h: img.h, plate: at.plate, top: GRASS_Y }, colors);
  // 本塁のまわりから手前の投手まで続く土
  const dirtY = 214;
  if (snow) drawFieldSnow({ put: (x, y, color) => put(img, x, y, color), oval: (...shape) => ellipse(img, ...shape) }, img.w, at, dirtY, colors.bare, snow);
  if (water) for (const [x, y, rx, ry] of PUDDLES) puddle((px, py, color) => put(img, px, py, color), Math.round(img.w * x), y, rx, ry, water);
  if (filled) for (const [x, y, rx, ry] of FILLED) filledHole((px, py, color) => put(img, px, py, color), Math.round(img.w * x), y, rx, ry, filled);
  if (dapple) for (const [x, y, rx, ry] of DAPPLES) sunSpot((px, py, color) => put(img, px, py, color), Math.round(img.w * x), y, rx, ry, dapple);
  if (dapple) drawStrip(img, JUNGLE_PARK_ART.ivy, FENCE_Y - 9); // 柵をおおうツタ
  ellipse(img, at.plate, dirtY, 262, 97, colors.dirtEdge);
  ellipse(img, at.plate, dirtY, 258, 94, colors.dirt);
  if (isRaked) drawRakeMarks(put, img, at.plate, dirtY, colors.dirtMark);
  else for (let i = 0; i < 70; i++) {
    const x = (i * 67) % img.w;
    const y = 126 + ((i * 37) % 70);
    if (((x - at.plate) / 240) ** 2 + ((y - dirtY) / 86) ** 2 < 1) rect(img, x, y, x + 2 + (y > 160), y + 1, colors.dirtMark);
  }
  if (snow) drawDirtSnow((x, y, color) => put(img, x, y, color), img, at, { grassY: GRASS_Y, dirtY }, colors.grass);
  if (snow) drawNearIce((x, y, color) => put(img, x, y, color), img.viewW ?? img.w);
  drawBatterBoxes(img, at.plate);
  line(img, at.plate - 16, 160, -40, 199, COLORS.chalk);
  const slope = 24 / ((img.viewW ?? img.w) + 40 - at.plate - 16); // 横に広げた背景でも、同じ傾きの線にする
  line(img, at.plate + 16, 160, img.w + 40, Math.round(160 + slope * (img.w + 40 - at.plate - 16)), COLORS.chalk);
  ellipse(img, at.pitcher + 4, 201, 74, 17, colors.dirtEdge);
  ellipse(img, at.pitcher + 4, 203, 71, 17, colors.mound);
}

// 本塁と、奥がすぼまる打席の線
function drawBatterBoxes(img, plate) {
  const [far, near] = [142, 161];
  for (const side of [-1, 1]) {
    const inner = [plate + side * 15, plate + side * 17];
    const outer = [plate + side * 62, plate + side * 70];
    line(img, inner[0], far, outer[0], far, COLORS.chalk);
    line(img, inner[1], near, outer[1], near, COLORS.chalk);
    line(img, inner[0], far, inner[1], near, COLORS.chalk);
    line(img, outer[0], far, outer[1], near, COLORS.chalk);
  }
  ellipse(img, plate, 153, 10, 4, INK);
  ellipse(img, plate, 153, 9, 3, COLORS.chalk);
}

// 次の打者の円。白い線の中は土。打者が歩いてくる間だけ描く
function drawCircle(img, cx, dirt) {
  const [rx, ry, cy] = [27, 8, BATTER_FOOT - 1];
  ellipse(img, cx, cy, rx, ry, dirt);
  for (let step = 0; step < 360; step++) {
    const around = (step * Math.PI) / 180;
    const [x, y] = [Math.round(cx + Math.cos(around) * rx), Math.round(cy + Math.sin(around) * ry)];
    put(img, x, y, COLORS.chalk);
    put(img, x + 1, y, COLORS.chalk);
  }
}

// trees は風で揺れる木。遠景の絵がある球場では、空と山を動かさないよう分けておく
const backgrounds = new Map();
function background(width, park, extra = 0) {
  const key = `${park.name}/${width}/${extra}`;
  if (!backgrounds.has(key)) {
    const newLayer = () => ({ w: width + extra, h: VIEW_H, viewW: width, data: new Uint8ClampedArray((width + extra) * VIEW_H * 4) });
    const img = newLayer();
    const scenery = PARK_ART[park.name]?.art;
    const trees = scenery ? newLayer() : img;
    if (scenery) {
      drawStrip(img, scenery.sky);
      drawStrip(trees, scenery.trees);
    } else {
      drawPalms(img);
    }
    drawFence(img, park);
    drawGround(img, layoutFor(width), park);
    backgrounds.set(key, { ...img, trees });
  }
  return backgrounds.get(key);
}

// 右へ広げた背景。初めの画面の分は、いつもの背景をそのまま使う（画面が戻ったときに、つながるように）
const CAMERA_AT = 0.5; // 円にいる打者を映す、画面の横の位置
const wides = new Map();
function wideBackground(width, park) {
  const key = `${park.name}/${width}`;
  if (!wides.has(key)) {
    const wide = background(width, park, CIRCLE_SHIFT + Math.round(width * 0.3));
    const usual = background(width, park);
    const joined = { ...wide, data: wide.data.slice() };
    for (let y = 0; y < VIEW_H; y++) joined.data.set(usual.data.subarray(y * width * 4, (y + 1) * width * 4), y * wide.w * 4);
    wides.set(key, joined);
  }
  return wides.get(key);
}
function cropImage(img, wantedLeft, width) {
  const left = Math.min(img.w - width, Math.max(0, wantedLeft));
  const data = new Uint8ClampedArray(width * img.h * 4);
  for (let y = 0; y < img.h; y++) data.set(img.data.subarray((y * img.w + left) * 4, (y * img.w + left + width) * 4), y * width * 4);
  return { w: width, h: img.h, data };
}

// ---- 人物と道具 ----
// from から to までの棒。太さは根元と先で変えられる
function drawRod(img, from, to, { startRadius, endRadius, shade }) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const squared = dx * dx + dy * dy || 1;
  const pad = Math.ceil(Math.max(startRadius, endRadius)) + 2;
  for (let y = Math.floor(Math.min(from.y, to.y)) - pad; y <= Math.max(from.y, to.y) + pad; y++) {
    for (let x = Math.floor(Math.min(from.x, to.x)) - pad; x <= Math.max(from.x, to.x) + pad; x++) {
      const q = Math.min(1, Math.max(0, ((x - from.x) * dx + (y - from.y) * dy) / squared));
      const gapX = x - from.x - dx * q;
      const gapY = y - from.y - dy * q;
      const gap = Math.hypot(gapX, gapY);
      const radius = startRadius + (endRadius - startRadius) * q;
      if (gap <= radius) put(img, x, y, shade(gapX + gapY, radius));
      else if (gap <= radius + 1.1) put(img, x, y, INK);
    }
  }
}

export function drawBat(img, grip, form) {
  const line = batLine(form);
  const at = (q) => ({ x: grip.x + line.x * q, y: grip.y + line.y * q });
  const shade = (side, radius) => (side < -radius * 0.4 ? COLORS.woodLight : COLORS.wood);
  const tip = 3.1 + line.depth * 0.9; // 手前へ向けた先は太く見える
  drawRod(img, at(-0.17), at(0.42), { startRadius: 1.4, endRadius: 1.6, shade });
  drawRod(img, at(0.42), at(1), { startRadius: 1.6, endRadius: tip, shade });
}

// バットが通った場所を、薄い白でつなぐ
function drawTrail(img, x, foot, trail) {
  const touched = new Set();
  for (let i = 1; i < trail.length; i++) {
    for (let step = 0; step < TRAIL_STEPS; step++) {
      const mid = blendForm(trail[i - 1], trail[i], step / TRAIL_STEPS);
      const line = batLine(mid);
      for (let q = 0.5; q <= 1; q += 0.012) {
        const px = Math.round(x + mid.handX + line.x * q);
        const py = Math.round(foot + mid.handY + line.y * q);
        if (px >= 0 && py >= 0 && px < img.w && py < img.h) touched.add((py * img.w + px) * 4);
      }
    }
  }
  lighten(img, touched, 0.5);
}

function blendForm(a, b, q) {
  const mix = (name) => a[name] + (b[name] - a[name]) * q;
  return { handX: mix('handX'), handY: mix('handY'), turn: mix('turn'), lift: mix('lift'), length: a.length };
}

// rivalFace は相手の顔の種類（rival_faces.js）。その顔の絵がない表情は、共通の絵を使う
export function batterHead(team, face, isHeadSide, rivalFace) {
  const side = isHeadSide && (face === 'base' || face === 'kiai') ? 'side_' : '';
  const ownHead = `head_${side}${rivalFace}_${face}_${team}`;
  if (team === RIVAL_LOOK && hasPart(ownHead)) return ownHead;
  return `head_${side}${face}${team === OWN_LOOK ? '' : `_${team}`}`;
}

// 手の部品。肌の色が違う相手は、その人の手を使う
export function handName(side, team, rivalFace) {
  const ownHand = `hand_${side}_${rivalFace}_${team}`;
  return team === RIVAL_LOOK && hasPart(ownHand) ? ownHand : `hand_${side}_${team}`;
}

const LEFT_PITCHER_SHIFT = 14;
const HAND_GAP = { lower: 3, upper: 6, least: 0.6 };

function drawBatter(img, team, x, { face, hop, form, walk }, rivalFace) {
  const ground = BATTER_FOOT - (walk?.up ?? 0); // 捕手のうしろを回るときは、奥に立つ
  const foot = ground - hop;
  const chest = { x: x + form.hipX, y: foot - WAIST + form.hipY };
  const waistY = chest.y + 15;
  const grip = { x: x + form.handX, y: foot + form.handY };
  const { tossed } = form; // 放り投げたバット（after_swing.js）
  const areHandsBehind = form.handZ < 0; // 引いた手は捕手側にあるので、頭のうしろに隠れる
  const isBatBehind = areHandsBehind || batLine(form).depth < -0.15;

  // 両手は、バットの向きに沿って上下に並べる。バットが奥や手前を向いても、重なりきらない間を空ける。
  // バントでは、片方の手をバットの先のほうへずらす
  const drawHands = () => {
    const top = batLine(form);
    const slide = form.slide ?? 0;
    const seen = Math.hypot(top.x, top.y);
    const reach = Math.max(HAND_GAP.least, seen / form.length) / seen;
    blit(img, handName('left', team, rivalFace), grip.x - top.x * reach * HAND_GAP.lower, grip.y - top.y * reach * HAND_GAP.lower);
    if (form.isOff) blit(img, handName('right', team, rivalFace), x + form.offX, foot + form.offY); // 所作で、バットから離した手
    else blit(img, handName('right', team, rivalFace), grip.x + top.x * (reach * HAND_GAP.upper + slide), grip.y + top.y * (reach * HAND_GAP.upper + slide));
  };

  const drawFrontFoot = () => blitFoot(img, `foot_${form.isFacing ? 'right' : 'left'}_${team}`, x + form.frontX, foot + form.frontY - 1, form.frontTilt);
  const isFrontBehind = form.frontZ < 0; // 捕手のほうへ引いた足は、うしろの足と体の奥になる

  shadow(img, x, ground - 1, 28);
  if (isFrontBehind) drawFrontFoot();
  blit(img, `foot_left_${team}`, x + form.backX, foot + form.backY - 1);
  if (isBatBehind && !tossed) drawBat(img, grip, form);
  if (areHandsBehind) drawHands();
  const isBack = form.chest.startsWith('back'); // うしろ姿（一回転や、伝説ノ型）
  if (isBack) drawBehind(movingPen(img), partName(`near_core_${form.chest}`, team), chest.x, chest.y, form.lean, waistY);
  else blit(img, partName(`core_${form.chest}`, team), chest.x, chest.y, form.lean, waistY);
  // 投手へ正対したときは、左足のつま先が外（右）を向く
  if (!isFrontBehind) drawFrontFoot();
  if (form.isHeadBack) drawBehind(movingPen(img), partName('near_head_back', team), x + form.headX, foot - WAIST + form.headY, form.lean, waistY);
  else blit(img, batterHead(team, face, form.isHeadSide, rivalFace), x + form.headX, foot - WAIST + form.headY, form.lean, waistY);
  if (form.dustMs >= 0) drawDust(img, 'mitt', x + form.frontX, foot + form.frontY, form.dustMs);
  drawTrail(img, x, foot, form.trail);
  if (!isBatBehind && !tossed) drawBat(img, grip, form);
  if (tossed) drawBat(img, { x: x + tossed.x, y: ground + tossed.y }, tossed);
  if (!areHandsBehind) drawHands();
}

// 防具と球審（plate_gear.js）に渡す、塗る道具
export const penOf = (img) => ({
  rect: (...args) => rect(img, ...args.map((one) => (Array.isArray(one) ? one : Math.round(one)))),
  ellipse: (...args) => ellipse(img, ...args),
  shadow: (...args) => shadow(img, ...args),
  dyed: (style, draw) => draw((name, ...at) => blit({ ...img, rival: style }, name, ...at)),
});

const BARE_HAND = { x: -17, y: -11 }; // ミットと逆の手。胴の横に浮かせる（足元の中心から）
const OWN_CATCHER_WAIST = 22; // 自軍の捕手の、足元から首の付け根までの高さ

function drawCatcher(img, team, x, mitt, rivalFace) {
  const isRival = team === RIVAL_LOOK;
  const waist = CATCHER_FOOT - (isRival ? 17 : OWN_CATCHER_WAIST); // しゃがんでいるので、頭を低くする
  shadow(img, x, CATCHER_FOOT - 1, 30);
  blit(img, partName(isRival ? 'core_front' : 'core_catch', team), x, waist);
  blit(img, `foot_left_${team}`, x - 17, CATCHER_FOOT - 1);
  blit(img, `foot_right_${team}`, x + 17, CATCHER_FOOT - 1);
  drawCatcherGear(penOf(img), x, waist, CATCHER_FOOT, { isRival });
  blit(img, handName('left', team, rivalFace), x + BARE_HAND.x, CATCHER_FOOT + BARE_HAND.y);
  blit(img, batterHead(team, 'base', false, rivalFace), x, waist);
  drawCatcherMask(penOf(img), x, waist, isRival);
  blit(img, 'mitt', mitt.x, mitt.y);
}

// 動く捕手（standing_catcher.js）に渡す、絵筆と部品の名前。sprite は部品の絵、dot は1ドットだけ塗る
export const movingPen = (img) => ({ ...penOf(img), blit: (name, x, y) => blit(img, name, x, y), sprite: (name) => part(name, img.rival), dot: (x, y, color) => put(img, x, y, color) });
const catcherParts = (team, face = 'base', rivalFace) => ({
  core: partName('core_front', team), head: batterHead(team, face, false, rivalFace), hand: (side) => handName(side, team, rivalFace),
  backCore: partName('near_core_back_square', team), backHead: partName('near_head_back', team), foot: partName('near_foot_right', team), glove: partName('near_glove', team),
});

// 投手は手前にいるので、位置も部品も大きくする
function nearPoint(x, dx, dy) {
  return { x: x + dx * NEAR_SCALE, y: PITCHER_FOOT + dy * NEAR_SCALE };
}

// 投げる手が通った場所を、薄い白で残す
function drawHandTrail(img, x, trail) {
  const touched = new Set();
  for (let i = 1; i < trail.length; i++) {
    const from = nearPoint(x, trail[i - 1].throwX, trail[i - 1].throwY);
    const to = nearPoint(x, trail[i].throwX, trail[i].throwY);
    const radius = 1.5 + i * 0.9;
    for (let q = 0; q < 1; q += 0.08) {
      const cx = from.x + (to.x - from.x) * q;
      const cy = from.y + (to.y - from.y) * q;
      for (let py = Math.ceil(cy - radius); py <= cy + radius; py++) {
        for (let px = Math.ceil(cx - radius); px <= cx + radius; px++) {
          if (px >= 0 && py >= 0 && px < img.w && py < img.h && Math.hypot(px - cx, py - cy) <= radius) touched.add((py * img.w + px) * 4);
        }
      }
    }
  }
  lighten(img, touched, 0.45);
}

function lighten(img, touched, amount) {
  for (const at of touched) {
    for (let i = 0; i < 3; i++) img.data[at + i] += (255 - img.data[at + i]) * amount;
  }
}

const hasPart = (name) => Object.hasOwn(PARTS, name);

// 部品の名前。専用の絵にない部品（投手のグラブと靴の裏、夏帽の人の胴など）は、自軍の共通の絵を使う。相手には使わない
export function partName(name, team) {
  const isShared = team !== RIVAL_LOOK && !hasPart(`${name}_${team}`);
  return `${name}_${isShared ? OWN_LOOK : team}`;
}

// 手の絵から、肌の明るい色と影の色を取る
const skinCache = new Map();
function skinOf(img, name) {
  const key = `${img.rival?.name}/${name}`;
  if (!skinCache.has(key)) {
    const { data } = part(name, img.rival);
    const counts = new Map();
    for (let i = 0; i < data.length; i += 4) if (data[i + 3]) { const color = [data[i], data[i + 1], data[i + 2]].join(); counts.set(color, (counts.get(color) ?? 0) + 1); }
    const colors = [...counts].sort((a, b) => b[1] - a[1]).map(([color]) => color.split(',').map(Number)).filter((color) => color.reduce((sum, v) => sum + v, 0) > 180);
    skinCache.set(key, { light: colors[0], dark: colors[1] ?? colors[0] });
  }
  return skinCache.get(key);
}

// 人差し指と中指。球を持つときは球のうしろに掛け、放したあとは伸ばす
const FINGER = { spread: 3.1, radius: 2, held: 11, open: 14 };
function drawFingers(img, palm, wrist, skin, hasBall) {
  const around = (wrist * Math.PI) / 180;
  const [ux, uy] = [Math.sin(around), -Math.cos(around)];
  const length = hasBall ? FINGER.held : FINGER.open;
  const shade = (side) => (side > 0.6 ? skin.dark : skin.light);
  for (const side of [1, -1]) {
    const root = { x: palm.x - uy * side * FINGER.spread * 0.7, y: palm.y + ux * side * FINGER.spread * 0.7 };
    const tip = { x: palm.x + ux * length - uy * side * FINGER.spread, y: palm.y + uy * length + ux * side * FINGER.spread };
    drawRod(img, root, tip, { startRadius: FINGER.radius, endRadius: FINGER.radius, shade });
  }
}

// 相手の投手の頭と手は、専用の絵があれば（氷室・シャーク）それを使う
export function pitcherPart(name, team, rivalLook) {
  const special = `near_${name}_${rivalLook}_${team}`;
  return team === RIVAL_LOOK && hasPart(special) ? special : partName(`near_${name}`, team);
}

export function drawPitcher(img, team, x, { form }, dust, rivalLook) {
  const place = (name, dx, dy) => {
    const at = nearPoint(x, dx, dy);
    blit(img, pitcherPart(name, team, rivalLook), at.x, at.y);
  };
  const ground = nearPoint(x, form.hipX + 2, form.groundY);
  shadow(img, Math.round(ground.x), Math.round(ground.y) - 2, 36);
  const waist = nearPoint(x, 0, form.hipY - 10).y;
  const placeBody = (name, dx, dy) => {
    const at = nearPoint(x, dx, dy);
    blit(img, pitcherPart(name, team, rivalLook), at.x, at.y, form.lean, waist);
  };
  const drawThrowHand = () => {
    drawHandTrail(img, x, form.trail);
    const ball = ballOnFingers(form);
    const tip = nearPoint(x, ball.x, ball.y);
    if (form.hasBall) drawBallDot(img, tip.x, tip.y - (form.tossY ?? 0) * NEAR_SCALE, 4);
    if (form.puffMs >= 0) drawDust(img, 'mitt', tip.x, tip.y, form.puffMs);
    drawFingers(img, nearPoint(x, form.throwX, form.throwY), form.wrist, skinOf(img, pitcherPart('hand_right', team, rivalLook)), form.hasBall);
    place('hand_right', form.throwX, form.throwY);
  };
  const isPivotUp = form.pivotY + (form.forward ?? 0) < -5; // 浮いた軸足は、体より手前に見える

  if (dust) {
    const landing = nearPoint(x, form.frontX, form.frontY);
    drawDust(img, 'stride', landing.x, landing.y, dust.strideMs);
  }
  if (form.pivotDustMs >= 0) { // 振りかぶって、軸足を踏みかえたとき
    const heel = nearPoint(x, form.pivotX, form.pivotY);
    drawDust(img, 'mitt', heel.x - 4, heel.y, form.pivotDustMs);
  }
  if (form.dustMs >= 0) { // 所作で、土をならしたとき
    const toe = nearPoint(x, form.frontX, form.frontY);
    drawDust(img, 'stride', toe.x, toe.y, form.dustMs);
  }
  if (isTwisted(form)) { // 竜巻。胸と顔がこちらを向く
    const { core, head } = twistedView(form);
    const names = { core: partName(`core_${core}`, team), head: batterHead(team, 'base', head === 'side', rivalLook ?? undefined) };
    drawTwisted(movingPen(img), names, form, { at: (dx, dy) => nearPoint(x, dx, dy), place, drawThrowHand, waist, neck: WAIST });
    return;
  }
  if (form.gloveZ < 0) place('glove', form.gloveX, form.gloveY); // 体の前にあるグラブは、体に隠れる
  place('foot_right', form.frontX, form.frontY - 1);
  if (!isPivotUp) place('foot_right', form.pivotX, form.pivotY - 1);
  if (form.throwZ <= 0) drawThrowHand();
  placeBody(`core_back_${form.back}`, form.hipX, form.hipY - WAIST);
  if (isPivotUp) place('foot_sole', form.pivotX, form.pivotY - 1);
  placeBody('head_back', form.headX, form.headY - WAIST);
  if (form.isLookingAway) drawProfile(movingPen(img), batterHead(team, 'base', true, rivalLook ?? undefined), nearPoint(x, form.headX, form.headY - WAIST), form.lean, waist);
  if (form.throwZ > 0) drawThrowHand();
  if (form.gloveZ >= 0) place('glove', form.gloveX, form.gloveY);
}

function drawBallDot(img, x, y, size) {
  const [cx, cy, r] = [Math.round(x), Math.round(y), Math.round(size)];
  ellipse(img, cx, cy, r + 1, r + 1, INK);
  ellipse(img, cx, cy, r, r, COLORS.ball);
}

function ballPoint(spot, at, width) {
  if (spot === 'pitcher') return nearPoint(at.pitcher, at.release.x, at.release.y);
  if (spot === 'plate') return { x: at.plate + 2 + at.course.x, y: BATTER_FOOT - BALL_HEIGHT + at.course.y };
  if (spot === 'mitt') return at.mitt;
  if (spot === 'crouch') return { x: at.catcher + MITT.x, y: CATCHER_FOOT + MITT.y };
  if (spot === 'body') return { x: at.batter - (at.batter > at.plate ? 6 : -6), y: BATTER_FOOT - 26 };
  if (spot === 'head') return { x: at.batter - (at.batter > at.plate ? 9 : -9), y: BATTER_FOOT - 70 }; // 帽子の、投手に向いた側
  if (spot === 'feet') return { x: at.batter + (at.batter > at.plate ? -22 : 22), y: BATTER_FOOT + 4 };
  return { x: spot.x * width, y: spot.y };
}

// 投げた球が通ったあとを、だんだん薄くなる白い帯で残す。share は濃さ（着いたあとに消していく）
const PITCH_TRAIL = { length: 0.8, steps: 44, alpha: 0.8 };
function drawPitchTrail(img, pointAt, q, share = 1) {
  const amounts = new Map();
  for (let i = PITCH_TRAIL.steps; i > 0; i -= 1) {
    const past = q - (PITCH_TRAIL.length * i) / PITCH_TRAIL.steps;
    if (past < 0) continue;
    const { x, y } = pointAt(past);
    const near = 1 - i / (PITCH_TRAIL.steps + 1);
    const radius = 1 + near;
    for (let py = Math.ceil(y - radius); py <= y + radius; py += 1) {
      for (let px = Math.ceil(x - radius); px <= x + radius; px += 1) {
        if (px < 0 || py < 0 || px >= img.w || py >= img.h || Math.hypot(px - x, py - y) > radius) continue;
        const key = (py * img.w + px) * 4;
        amounts.set(key, Math.max(amounts.get(key) ?? 0, near * PITCH_TRAIL.alpha * share));
      }
    }
  }
  for (const [key, amount] of amounts) lighten(img, [key], amount);
}

function drawBall(img, ball, at) {
  const from = ballPoint(ball.from, at, img.w);
  const to = ballPoint(ball.to, at, img.w);
  const lift = (ball.arc ?? 0) * 4 * ball.q * (1 - ball.q);
  const pointAt = (q) => {
    const bend = ball.bend ? bendAt(ball.bend, q) : { x: 0, y: 0 };
    return { x: from.x + (to.x - from.x) * q + bend.x, y: from.y + (to.y - from.y) * q + bend.y };
  };
  if (ball.from === 'pitcher') drawPitchTrail(img, pointAt, ball.q, ball.fade);
  if (ball.fade !== undefined) return; // 着いたあとは、通ったあとだけを残す
  const point = pointAt(ball.q);
  drawBallDot(img, point.x, point.y - lift, ball.size);
}

function flipImage(img) {
  const pixels = new Uint32Array(img.data.buffer, img.data.byteOffset, img.w * img.h);
  for (let y = 0; y < img.h; y += 1) pixels.subarray(y * img.w, (y + 1) * img.w).reverse();
}

// 左打ち・左投げは、画面を左右に返して右の人と同じように描き、元に戻す
export function drawSide(img, x, isLeft, draw) {
  if (!isLeft) { draw(x); return; }
  flipImage(img);
  draw(img.w - 1 - x);
  flipImage(img);
}

// 人のいない球場。試合が終わったときの帯（finish.js）が使う
export function composePark(width, enemyTeam) {
  const park = parkOf(enemyTeam);
  const base = background(width, park);
  const img = { w: base.w, h: base.h, data: base.data.slice() };
  const { sway, lift = 0 } = PARK_ART[park.name] ?? {};
  swayTrees(img, base.trees, POST_TOP - lift, 0, sway);
  return img;
}

// 自操作式の目印。小さな輪が打つ所で、大きな輪がちぢんで重なった時が、振る時。青い輪は、外れる球
const RING_COLORS = { spot: [255, 255, 255, 255], wait: [255, 217, 79, 255], now: [255, 59, 31, 255], ball: [70, 150, 255, 255] };
export function drawRing(img, x, y, { size, outer, color }) {
  const circle = (radius, color) => {
    const steps = Math.ceil(radius * 10);
    for (let i = 0; i < steps; i += 1) {
      const angle = (i / steps) * Math.PI * 2;
      for (const r of [radius, radius + 1]) {
        const px = Math.round(x + Math.cos(angle) * r);
        const py = Math.round(y + Math.sin(angle) * r);
        if (px >= 0 && py >= 0 && px < img.w && py < img.h) img.data.set(color, (py * img.w + px) * 4);
      }
    }
  };
  circle(size, RING_COLORS.spot);
  circle(outer, RING_COLORS[color]);
}

// 九分割の枠。aim は狙うマス（course.js の番号。null なら、狙わない）
const ZONE = { line: [255, 255, 255], alpha: 0.9, back: [16, 24, 40], backAlpha: 0.42, aim: [255, 190, 30], aimAlpha: 0.72 };
function drawZone(img, { x, y }, aim) {
  const blend = (px, py, color, alpha) => {
    if (px < 0 || py < 0 || px >= img.w || py >= img.h) return;
    const key = (py * img.w + px) * 4;
    for (let c = 0; c < 3; c += 1) img.data[key + c] += (color[c] - img.data[key + c]) * alpha;
  };
  const size = CELL * 3;
  const [left, top] = [Math.round(x - size / 2), Math.round(y - size / 2)];
  for (let dy = 0; dy <= size; dy += 1) {
    for (let dx = 0; dx <= size; dx += 1) {
      const isLine = dx % CELL === 0 || dy % CELL === 0;
      const cell = Math.min(2, Math.floor(dy / CELL)) * 3 + Math.min(2, Math.floor(dx / CELL));
      if (cell === aim) blend(left + dx, top + dy, ZONE.aim, ZONE.aimAlpha);
      else blend(left + dx, top + dy, ZONE.back, ZONE.backAlpha);
      if (isLine) blend(left + dx, top + dy, ZONE.line, ZONE.alpha);
    }
  }
}

// enemyTeam は対戦相手のチーム名。相手のユニフォームの色とマークが決まる。windMs は風の時刻（ミリ秒）
export function composeDuel(pose, width, enemyTeam, windMs = 0) {
  const park = parkOf(enemyTeam);
  const { walk, entrance } = pose.batter; // walk は、円から打席へ歩いている途中だけ
  const isPan = Boolean(walk && entrance.isPan);
  const base = isPan ? wideBackground(width, park) : background(width, park);
  const img = { w: base.w, h: base.h, data: base.data.slice(), rival: teamStyle(enemyTeam) };
  const { sway, lift = 0 } = PARK_ART[park.name] ?? {};
  if (park.isDeck) bobSea(img, base, POST_TOP + 1, windMs);
  swayTrees(img, base.trees, POST_TOP - lift, windMs, sway);
  if (park.dapple) drawGlider(img, windMs);
  if (pose.isNight) drawDuelFires(img, width, windMs);
  const spots = layoutFor(width);
  // pose.mitt は、捕手がミットを動かした量
  const mitt = { x: spots.catcher + MITT.x + (pose.mitt?.x ?? 0), y: CATCHER_FOOT + MITT.y + (pose.mitt?.y ?? 0) };
  const isLeftBatter = Boolean(pose.batter.isLeft);
  const isLeftPitcher = Boolean(pose.pitcher.isLeft);
  const release = releasePoint(pose.pitcher.arm);
  const at = {
    ...spots, mitt,
    course: Number.isInteger(pose.course) ? courseOffset(pose.course) : { x: 0, y: 0 }, // 球の来る場所。決まっていなければ、まんなか
    // 左投げの手が画面の左から出ないよう、少し右に立つ。左打者のときは、顔を隠さないように動かさない
    pitcher: spots.pitcher + (isLeftPitcher && !isLeftBatter ? LEFT_PITCHER_SHIFT : 0),
    batter: isLeftBatter ? 2 * spots.plate - spots.batter : spots.batter,
    release: isLeftPitcher ? { ...release, x: -release.x } : release,
  };
  const walkX = walk && spots.batter + CIRCLE_SHIFT + (at.batter - spots.batter - CIRCLE_SHIFT) * walk.share;
  // pose.ownLook は自軍の打者か投手、pose.catcherLook は自軍の捕手の絵（player_looks.js）。相手には使わない。pose.rivalFace は相手の打者か捕手の顔
  const { ownLook = OWN_LOOK, catcherLook = OWN_LOOK, rivalFace } = pose;
  const [batter, pitcher, catcher] = pose.isOwnBatting ? [ownLook, RIVAL_LOOK, RIVAL_LOOK] : [RIVAL_LOOK, ownLook, catcherLook];
  const isHit = pose.ball?.from === 'plate';
  const heat = walk ? null : pose.heat; // 終盤の汗と炎（heat.js）
  if (isPan) drawCircle(img, spots.batter + CIRCLE_SHIFT, park.duel.dirt);
  const drawWalker = () => drawBatter(img, batter, Math.round(walkX), pose.batter, rivalFace);
  const walkerFoot = walk ? BATTER_FOOT - walk.up : VIEW_H; // 左打者は、捕手と審判のうしろを回る
  const isBehind = walkerFoot < CATCHER_FOOT;
  if (walkerFoot < UMPIRE_FOOT) drawWalker();
  drawUmpire(penOf(img), at.catcher, umpireSide(isLeftBatter, walk?.share), pose.umpire);
  if (isBehind && walkerFoot >= UMPIRE_FOOT) drawWalker();
  if (pose.catcher) drawMovingCatcher(movingPen(img), catcher, CATCHER_FOOT - (pose.catcher.up ?? 0), at.catcher + pose.catcher.shift, at.mitt, catcherParts(catcher, pose.catcher.face, rivalFace), { ...pose.catcher, ...(pose.catcher.mask ? { mask: { ...pose.catcher.mask, x: at.catcher + pose.catcher.mask.shift, y: CATCHER_FOOT - 29 } } : {}) });
  else drawCatcher(img, catcher, at.catcher, at.mitt, rivalFace);
  if (pose.zone) drawZone(img, ballPoint('plate', { ...at, course: { x: 0, y: 0 } }, img.w), pose.zone.aim);
  const isOnBody = [pose.ball?.to, pose.ball?.from].some((spot) => spot === 'body' || spot === 'head');
  if (pose.ball && !isHit && !isOnBody) drawBall(img, pose.ball, at);
  if (pose.dust) drawDust(img, 'mitt', at.mitt.x, at.mitt.y, pose.dust.mittMs);
  if (walk && !isBehind) drawWalker();
  if (heat) paintFlame(img, { x: at.batter, foot: BATTER_FOOT, wide: 37, tall: 122 }, { ...heat.batter, isOwn: pose.isOwnBatting, ms: windMs });
  if (!walk) drawSide(img, at.batter + (pose.batter.shake ?? 0), isLeftBatter, (x) => drawBatter(img, batter, x, pose.batter, rivalFace));
  if (heat) {
    paintSweat(img, { head: [at.batter, BATTER_FOOT - 78, BATTER_FOOT - 30, 23], foot: BATTER_FOOT }, { ...heat.batter, ms: windMs });
    paintFlame(img, { x: at.pitcher, foot: PITCHER_FOOT, wide: 47, tall: 138 }, { ...heat.pitcher, isOwn: !pose.isOwnBatting, ms: windMs + 400 });
  }
  drawSide(img, at.pitcher, isLeftPitcher, (x) => drawPitcher(img, pitcher, x, pose.pitcher, pose.dust, enemyPitcherOf({ enemyTeam })?.look));
  if (heat) paintSweat(img, { head: [at.pitcher, PITCHER_FOOT - 86, PITCHER_FOOT - 32, 28], foot: PITCHER_FOOT }, { ...heat.pitcher, ms: windMs });
  if (isHit || isOnBody) drawBall(img, pose.ball, at);
  if (pose.ring) drawRing(img, ballPoint('plate', at, img.w).x, ballPoint('plate', at, img.w).y, pose.ring);
  return isPan ? cropImage(img, Math.round(walkX - (width * CAMERA_AT + (at.batter - width * CAMERA_AT) * walk.share)), width) : img;
}

// 正面を向いた胸から上。にらみ合い（climax.js）が使う。look は自軍の絵の名前か、相手なら null
export function composeFace(look, rivalFace, enemyTeam, { width, height }) {
  const img = { w: width, h: height, data: new Uint8ClampedArray(width * height * 4), rival: teamStyle(enemyTeam) };
  const team = look ?? RIVAL_LOOK;
  const neck = height - 13;
  blit(img, partName('core_front', team), width / 2, neck);
  blit(img, batterHead(team, 'base', false, rivalFace), width / 2, neck);
  return img;
}
