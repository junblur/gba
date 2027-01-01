// 判定への抗議の場面。球審と隊長の大写しで選ばせ、そのあと結果を見せる。規則は protest.js
import { parkOf } from './ballparks.js';
import { drawPerson, GROUND, REST } from './cheer.js';
import { between, drawSweat, ease, INK, mix } from './comic_parts.js';
import { paintDeck } from './deck_view.js';
import { composePark, penOf } from './duel_view.js';
import { drawDust } from './fine_parts.js';
import { paintFlame } from './heat_view.js';
import { drawUmpire } from './plate_gear.js';
import { protestLine, resultTitle } from './protest.js';

const [W, H] = [210, 200];
const ARRIVE = 620; // 球審のもとに着く時刻
const TURN = 1750; // 抗議の結果が出る時刻
const TIMES = { stirred: 3700, ignored: 3500, warned: 3700, calm: 2700 };
export const protestMs = (id) => TIMES[id];
export const PROTEST_ASK_CUES = [['murmur', 0.7, 0], ['heart', 0.8, 350]];
export const PROTEST_CUES = {
  stirred: [['dash', 0.6, 0], ['murmur', 0.8, ARRIVE], ['don', 0.9, TURN], ['bigcheer', 0.8, TURN + 120]],
  ignored: [['dash', 0.6, 0], ['murmur', 0.8, ARRIVE], ['flip', 0.6, TURN], ['groan', 0.5, TURN + 300]],
  warned: [['dash', 0.6, 0], ['murmur', 0.8, ARRIVE], ['outcall', 1, TURN], ['groan', 0.8, TURN + 200], ['dash', 0.5, TURN + 900]],
  calm: [['heart', 0.8, 100], ['heart', 0.6, 850], ['swing', 0.3, 1300], ['cheer', 0.4, 1600]],
};

const newSheet = () => ({ w: 130, h: 190, data: new Uint8ClampedArray(130 * 190 * 4) });
// 別の紙に描いた人を、大きくして貼る。neck は、紙の中の首の場所
function pasteBig(img, sheet, neck, [x, y], zoom) {
  for (let row = 0; row < img.h; row++) for (let col = 0; col < img.w; col++) {
    const [sx, sy] = [Math.round(sheet.w / 2 + (col - x) / zoom), Math.round(neck + (row - y) / zoom)];
    if (sx < 0 || sy < 0 || sx >= sheet.w || sy >= sheet.h) continue;
    const from = (sy * sheet.w + sx) * 4;
    if (sheet.data[from + 3]) img.data.set(sheet.data.subarray(from, from + 4), (row * img.w + col) * 4);
  }
}
function paintGround(img, pen, enemyTeam) {
  const { duel, isDeck } = parkOf(enemyTeam);
  if (isDeck) paintDeck((x, y, color) => pen.rect(x, y, x + 1, y + 1, color), { w: W, h: H, plate: W / 2, top: 84 }, duel);
  else for (let y = 90; y < H; y++) pen.rect(0, y, W, y + 1, y < 112 ? duel.grass[Math.floor((y - 90) / 9) % 2] : duel.dirt);
}
function drawSteam(pen, x, y, ms) { // 頭から上がる湯気
  for (let i = 0; i < 4; i++) {
    const age = (ms / 620 + i / 4) % 1;
    const size = Math.round(4 * (1 - age) + 1);
    pen.ellipse(Math.round(x + (i % 2 ? 9 : -9) + Math.sin(age * 6 + i) * 3), Math.round(y - 20 * age), size, size, [250, 246, 236]);
  }
}
function drawShout(pen, x, y, ms, way) { // 言いつのる声の、短い線
  for (let i = 0; i < 3; i++) if (Math.floor(ms / 110 + i) % 3) for (let r = 0; r < 9; r++) {
    const angle = (i - 1) * 0.5;
    pen.rect(Math.round(x + way * r * Math.cos(angle)), Math.round(y + r * Math.sin(angle)), Math.round(x + way * r * Math.cos(angle)) + 2, Math.round(y + r * Math.sin(angle)) + 2, [255, 252, 238]);
  }
}

// 選ぶあいだの絵。左に、こぶしをふるわせる隊長、右に、判定を下した球審
export function composeProtestAsk({ look, kind, enemyTeam }, ms) {
  const img = composePark(W, enemyTeam);
  const pen = { ...penOf(img) };
  paintGround(img, pen, enemyTeam);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { // 左は赤、右は黒。ななめに分ける
    const isOwn = x < W / 2 + (100 - y) * 0.22;
    const stripe = (x + y * 2 + Math.floor(ms / 30) * (isOwn ? 1 : -1)) % 26 < 9;
    img.data.set([...(isOwn ? (stripe ? [150, 52, 34] : [122, 38, 28]) : (stripe ? [58, 60, 76] : [42, 44, 58])), 255], (y * W + x) * 4);
  }
  const shake = Math.sin(ms / 24) * 1.2;
  const [own, judge] = [newSheet(), newSheet()];
  const paper = { ...penOf(own), shadow: () => {} };
  paper.dyed(null, (blit) => drawPerson({ ...paper, blit }, { look, x: 65, ground: 150, face: 'kiai', hands: { left: [-22 + shake, 2], right: [22 + shake, 2] } }));
  drawUmpire({ ...penOf(judge), shadow: () => {} }, 65, 0, { call: ['walk', 'safe'].includes(kind) ? 'safe' : 'out', sinceMs: Math.min(300, ms) });
  pasteBig(img, own, 121, [54 + shake, 117], 1.45);
  pasteBig(img, judge, 90, [153, 117], 1.3);
  drawSteam(pen, 54 - 40, 84, ms);
  drawSteam(pen, 54 + 42, 84, ms + 200);
  return img;
}

const COMRADES = [[30, 150], [180, 150], [66, 142]];
// 結果の絵。id は stirred・ignored・warned・calm
export function composeProtest({ look, mates = [], id, enemyTeam }, ms) {
  const img = composePark(W, enemyTeam);
  const pen = { ...penOf(img) };
  paintGround(img, pen, enemyTeam);
  if (id === 'calm') return composeCalm(img, pen, { look, mates }, ms);
  const since = ms - TURN;
  const near = ease(between(ms, 0, ARRIVE));
  const talk = ms > ARRIVE && since < 0;
  const umpireX = 152 + (id === 'ignored' ? Math.round(16 * ease(between(since, 500, 1300))) : 0);
  const lunge = id === 'warned' && since >= 0 ? Math.round(-9 * ease(between(since, 0, 120))) : 0;
  const leave = id === 'warned' ? ease(between(since, 900, 1700)) : 0;
  const press = talk ? Math.round(Math.abs(Math.sin(ms / 130)) * 7) : 0; // 身を乗り出す
  const x = Math.round(-30 + 104 * near + press - 120 * leave);
  const wave = (from) => Math.sin(ms / 85 + from) * 9;
  const glow = id === 'stirred' ? ease(between(since, 0, 200)) : 0;
  if (glow > 0) { // 燃える味方
    for (let y = 0; y < H; y++) for (let col = 0; col < W; col++) {
      if ((((Math.atan2(y - 130, col - x) / Math.PI) * 11 + 22 + ms / 900) % 2) >= 1) continue;
      const i = (y * W + col) * 4;
      [255, 190, 90].forEach((color, k) => { img.data[i + k] += (color - img.data[i + k]) * 0.42 * glow; });
    }
    mates.slice(0, COMRADES.length).forEach((mate, i) => {
      const [mx, ground] = COMRADES[i];
      const rise = ease(between(since, 60 + i * 90, 320 + i * 90));
      const hop = Math.round(Math.abs(Math.sin(since / 130 + i)) * 10 * rise);
      if (rise > 0) pen.dyed(null, (blit) => drawPerson({ ...pen, blit }, { look: mate, x: Math.round(mx + (mx < W / 2 ? -60 : 60) * (1 - rise)), ground, hop, face: 'kiai', hands: { left: [-21, -30], right: [21, -30] } }));
    });
  }
  const call = id === 'warned' && since >= 0 ? { call: 'out', sinceMs: Math.min(300, since) } : id === 'ignored' && since >= 0 ? since < 1000 ? { call: 'safe', sinceMs: Math.min(300, since) } : { call: 'safe', sinceMs: since - 400 } : null;
  drawJudge(img, umpireX + lunge, GROUND - 2, call, talk ? Math.round(Math.sin(ms / 130) * 1) : 0);
  if (id === 'stirred' && since > 0) paintFlame(img, { x, foot: GROUND, wide: 50, tall: 84 }, { isOwn: true, flame: 2, ms });
  const sag = id === 'ignored' ? ease(between(since, 200, 600)) : 0;
  const shrink = id === 'warned' && since >= 0 ? ease(between(since, 40, 200)) : 0;
  const win = id === 'stirred' ? ease(between(since, 0, 180)) : 0;
  const arguing = { left: [-20, -6 + (talk ? wave(0) : 0)], right: [28 + (talk ? wave(1.5) * 0.5 : 0), -3 + (talk ? wave(2.2) : 0)] };
  const goal = id === 'ignored' ? { left: [-16, 20], right: [16, 20] } : id === 'warned' ? { left: [-14, -14], right: [14, -14] } : { left: [-20, 8], right: [23, -38] };
  const q = Math.max(sag, shrink, win);
  pen.dyed(null, (blit) => drawPerson({ ...pen, blit }, {
    look, x, ground: GROUND, bend: Math.round(9 * shrink * (1 - leave) + 3 * sag), headY: Math.round(6 * sag + 3 * shrink), hop: id === 'stirred' && since > 0 ? Math.round(Math.abs(Math.sin(since / 130)) * 7) : 0,
    face: shrink > 0.3 ? 'shock' : sag > 0.3 ? 'base' : 'kiai', stepMs: near < 1 || leave > 0 ? ms : null, hands: { left: mix(arguing.left, goal.left, q), right: mix(arguing.right, goal.right, q) },
  }));
  if (near < 1) drawDust(pen, x - 20, GROUND, ms, -1, 7);
  if (talk) { drawShout(pen, x + 30, GROUND - 46, ms, 1); drawSteam(pen, x, GROUND - 82, ms); }
  if (shrink > 0) drawSweat(pen, x, GROUND - 62, since);
  if (id === 'warned' && since > 0) { // 球審の一喝
    drawShout(pen, umpireX + lunge - 32, GROUND - 48, since, -1);
    if (since < 110) for (let i = 0; i < img.data.length; i += 4) { img.data[i] += (255 - img.data[i]) * 0.6; }
  }
  if (sag > 0) for (let i = 0; i < 3; i++) if (since > 500 + i * 220) { // 「…」
    pen.ellipse(x - 12 + i * 12, GROUND - 88, 4, 4, INK);
    pen.ellipse(x - 12 + i * 12, GROUND - 88, 3, 3, [255, 252, 238]);
  }
  return img;
}
// 球審を、足もとを ground に合わせて描く
function drawJudge(img, x, ground, call, nod) {
  const sheet = newSheet();
  drawUmpire({ ...penOf(sheet), shadow: () => {} }, 65, 0, call);
  penOf(img).shadow(x, ground, 30);
  pasteBig(img, sheet, 90, [x, ground - 47 + nod], 1);
}
// こらえる。こぶしをにぎってふるえ、ひと息ついて、帽子のつばに手をやる
function composeCalm(img, pen, { look, mates }, ms) {
  const release = ease(between(ms, 950, 1300));
  const salute = ease(between(ms, 1350, 1650));
  const shake = Math.round(Math.sin(ms / 22) * 2 * (1 - release));
  for (let i = 0; i < img.data.length; i++) if (i % 4 < 3) img.data[i] *= 0.72 + 0.28 * release;
  pen.dyed(null, (blit) => {
    mates.slice(0, 2).forEach((mate, i) => drawPerson({ ...pen, blit }, { look: mate, x: i ? 168 : 42, ground: 156, face: release > 0.5 ? 'smirk' : 'shock', hands: REST }));
    drawPerson({ ...pen, blit }, { look, x: 105 + shake, ground: GROUND + 4, face: release > 0.5 ? 'base' : 'kiai', headY: Math.round(4 * release * (1 - salute)), hands: { left: mix([-17, 12], REST.left, release), right: mix(mix([17, 12], REST.right, release), [20, -24], salute) } });
  });
  if (release < 0.5) drawSteam(pen, 105, GROUND - 78, ms);
  const puff = between(ms, 1000, 1700);
  if (puff > 0 && puff < 1) for (let i = 0; i < 4; i++) pen.ellipse(Math.round(132 + (14 + i * 8) * puff), Math.round(GROUND - 46 - i * 2 - 8 * puff), Math.max(1, Math.round((6 - i) * (1 - puff))), Math.max(1, Math.round((5 - i) * (1 - puff))), [250, 250, 250]);
  return img;
}

// 場面を重ねる。選んだら onPick（結果の id を返す）、見せ終わったら onEnd。pick は、下のA・Bボタン用
export function showProtest(stage, { kind, name, place, look, mates, enemyTeam }, { onPick, onEnd }) {
  const doc = stage.ownerDocument;
  const layer = doc.createElement('div');
  layer.className = 'ch-layer';
  layer.innerHTML = `<canvas></canvas><div class="hm-ask"><p><span></span><br>球審に、抗議するか？</p><div><button type="button" data-action="home-pick">抗議スル！<small>六割で燃え、一割で怒られる</small></button><button type="button" data-action="home-pick">コラエル<small>必ず、少し落ち着く</small></button></div></div>`;
  layer.querySelector('span').textContent = protestLine({ kind, name, place }); // 名前は、選手が自由に付けられる
  const canvas = layer.querySelector('canvas');
  const context = canvas.getContext('2d');
  let startMs = performance.now();
  let id = null;
  let frameId = null;
  const close = () => {
    cancelAnimationFrame(frameId);
    layer.remove();
  };
  const finish = () => {
    if (id === null) return; // 選ぶまでは、押しても進まない
    close();
    onEnd();
  };
  const pick = (isProtesting) => {
    if (id !== null) return;
    id = onPick(isProtesting);
    startMs = performance.now();
    layer.querySelector('.hm-ask').remove();
    const title = doc.createElement('b');
    title.textContent = resultTitle(id);
    title.style.visibility = 'hidden';
    layer.append(title);
  };
  const tick = () => {
    const ms = performance.now() - startMs;
    if (id !== null && ms >= TIMES[id]) return void finish();
    const image = id === null ? composeProtestAsk({ look, kind, enemyTeam }, ms) : composeProtest({ look, mates, id, enemyTeam }, ms);
    if (canvas.width !== image.w) Object.assign(canvas, { width: image.w, height: image.h });
    context.putImageData(new ImageData(image.data, image.w, image.h), 0, 0);
    if (id !== null && ms >= (id === 'calm' ? 1000 : TURN)) layer.querySelector(':scope > b').style.visibility = '';
    frameId = requestAnimationFrame(tick);
  };
  layer.querySelectorAll('button').forEach((button, i) => button.addEventListener('click', (event) => {
    event.stopPropagation();
    pick(i === 0);
  }));
  layer.addEventListener('click', (event) => {
    event.stopPropagation();
    finish();
  });
  stage.append(layer);
  tick();
  return { close, finish, pick };
}
