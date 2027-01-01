// 灰カラ甦ルの場面。投手がマウンドにくずれ、灰になったかと思うと、火の粉が集まって立ち上がる。試合の計算には影響しない
import { drawPerson, REST } from './cheer.js';
import { composePark, penOf } from './duel_view.js';
import { parkOf } from './ballparks.js';
import { teamStyle } from './team_colors.js';

const W = 210;
const GROUND = 154; // 画面の下の、字の帯にかくれない高さ
const T = { fall: 900, still: 1700, gather: 2500, rise: 3500, end: 5000 };
export const RISE_MS = T.end;
export const RISE_CUES = [['donlow', 0.8, T.fall - 250], ['heart', 0.6, T.still], ['heart', 0.8, T.still + 700], ['heart', 1, T.gather + 500], ['don', 1, T.rise], ['bigcheer', 0.5, T.rise + 250]];
const LINES = [[0, (name) => `${name}、ついに力尽きた…！`], [T.still, () => '……'], [T.gather, () => '灰が、集まっていく……？'], [T.rise, (name) => `${name}、灰カラ甦ル！`]];
export const riseLine = (name, ms) => LINES.findLast(([from]) => ms >= from)[1](name);

const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const between = (ms, from, to) => ease(clamp01((ms - from) / (to - from)));
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);
const [ASH, EMBER, FLAME, CORE] = [[92, 88, 84], [214, 74, 30], [255, 142, 40], [255, 226, 130]];

// scene は { look, rivalFace, enemyTeam }
export function composeRise({ look = 'rival', rivalFace, enemyTeam }, ms) {
  const img = composePark(W, enemyTeam);
  const pen = { ...penOf(img) };
  const { grass, dirt, dirtEdge } = parkOf(enemyTeam).duel;
  for (let y = 90; y < img.h; y++) pen.rect(0, y, W, y + 1, grass[Math.floor((y - 90) / 9) % 2]);
  pen.ellipse(105, GROUND + 4, 74, 20, dirtEdge);
  pen.ellipse(105, GROUND + 3, 71, 18, dirt);
  const fall = between(ms, 250, T.fall);
  const up = between(ms, T.rise - 260, T.rise);
  const down = fall * (1 - up);
  const gather = between(ms, T.still + 300, T.rise - 200);
  const dark = between(ms, T.fall, T.still) * (1 - between(ms, T.rise, T.rise + 500) * 0.55);
  for (let y = 0; y < img.h; y++) for (let x = 0; x < W; x++) { // まわりが沈み、投手のところだけ火の色に照らされる
    const near = Math.max(0, 1 - Math.hypot(x - 105, (y - GROUND + 30) * 1.1) / 92);
    const glow = near * (gather * 0.5 + up * 0.25);
    const i = (y * W + x) * 4;
    for (let k = 0; k < 3; k++) {
      img.data[i + k] += ([16, 12, 22][k] - img.data[i + k]) * dark * (0.74 - near * 0.34);
      img.data[i + k] += (FLAME[k] - img.data[i + k]) * glow * dark;
    }
  }
  // うしろの炎。外の赤から内の黄まで、3枚を重ねる。先は、ゆらゆらと細くとがる
  const burn = up * (1 - 0.25 * between(ms, T.rise + 700, T.end));
  for (const [color, wide, tall] of [[EMBER, 60, 156], [FLAME, 48, 122], [CORE, 34, 76]]) {
    for (let dx = -wide; dx <= wide && burn > 0; dx++) {
      const tongue = 0.6 + 0.27 * Math.sin(dx * 0.42 + ms / 95) + 0.13 * Math.sin(dx * 0.93 - ms / 61 + wide);
      const height = Math.round(tall * burn * (1 - (dx / wide) ** 2) * tongue);
      if (height > 1) pen.rect(105 + dx, GROUND + 2 - height, 106 + dx, GROUND + 2, color);
    }
  }
  for (let i = 0; i < 18 && burn > 0; i++) { // 舞い上がる火の粉
    const age = (ms * 0.0009 + i * 0.137) % 1;
    const [x, y] = [Math.round(105 + Math.sin(i * 2.4) * 52 + Math.sin(ms / 160 + i) * 4), Math.round(GROUND - 20 - age * 118)];
    pen.rect(x, y, x + 2, y + 2, age < 0.5 ? CORE : FLAME);
  }
  const shake = ms > T.gather && ms < T.rise ? Math.round(Math.sin(ms / 28)) : 0;
  const reach = { left: mix(mix(REST.left, [-13, 19], down), [-25, -34], up), right: mix(mix(REST.right, [13, 19], down), [25, -34], up) };
  pen.dyed(teamStyle(enemyTeam), (blit) => drawPerson({ ...pen, blit }, { look, rivalFace, x: 105 + shake, ground: GROUND, face: up > 0.4 ? 'kiai' : 'base', bend: Math.round(14 * down), headY: Math.round(9 * down), hop: ms >= T.rise ? Math.round(Math.sin(Math.PI * clamp01((ms - T.rise) / 380)) * 9) : 0, hands: reach }));
  // 散った灰が、火の粉に変わりながら集まる
  for (let i = 0; i < 46; i++) {
    const start = T.fall - 300 + (i * 37) % 700;
    if (ms < start || ms > T.rise + 120) continue;
    const spread = between(ms, start, start + 800) * (1 - gather);
    const angle = i * 2.399 + gather * 3.2;
    const far = 14 + (i % 9) * 9;
    const [x, y] = [105 + Math.cos(angle) * far * spread * 1.25, GROUND - 28 + Math.sin(angle) * far * spread * 0.62 - spread * 14];
    const size = 1 + (i % 3 === 0);
    pen.rect(Math.round(x), Math.round(y), Math.round(x) + size + 1, Math.round(y) + size + 1, gather > 0.25 + (i % 5) * 0.1 ? (i % 3 ? FLAME : CORE) : ASH);
  }
  const flash = ms >= T.rise ? Math.max(0, 1 - (ms - T.rise) / 190) : 0;
  if (flash > 0) for (let i = 0; i < img.data.length; i += 4) for (let k = 0; k < 3; k++) img.data[i + k] += (255 - img.data[i + k]) * flash * 0.85;
  return img;
}

// 試合の絵の上に重ねて見せる。押すか、時間が来たら onEnd
export function showRise(stage, scene, onEnd) {
  const doc = stage.ownerDocument;
  const layer = doc.createElement('div');
  layer.className = 'ch-layer ar-layer';
  layer.innerHTML = '<canvas></canvas><b></b>';
  const words = layer.querySelector('b');
  const canvas = layer.querySelector('canvas');
  const context = canvas.getContext('2d');
  const startMs = performance.now();
  let frameId = null;
  const close = () => {
    cancelAnimationFrame(frameId);
    layer.remove();
  };
  const finish = () => {
    close();
    onEnd();
  };
  const tick = () => {
    const ms = performance.now() - startMs;
    if (ms >= RISE_MS) return void finish();
    const line = riseLine(scene.name, ms);
    if (words.textContent !== line) words.textContent = line;
    layer.classList.toggle('is-risen', ms >= T.rise);
    const image = composeRise(scene, ms);
    if (canvas.width !== image.w) Object.assign(canvas, { width: image.w, height: image.h });
    context.putImageData(new ImageData(image.data, image.w, image.h), 0, 0);
    frameId = requestAnimationFrame(tick);
  };
  layer.addEventListener('click', (event) => {
    event.stopPropagation();
    finish();
  });
  stage.append(layer);
  tick();
  return { close, finish };
}
