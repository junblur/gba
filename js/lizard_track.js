// 闇競蜥蜴の走路の絵。空・ヤシ・土・缶の目印・ゴールと、走る蜥蜴を、時刻から1コマずつ描く
import { canvasOf, dot, sheetOf, SPRITE } from './lizard_art.js';
import { FIELD, mulberry, NENS, placeAt, SEGMENTS } from './lizard_race.js';

export const VIEW = { h: 134, rail: 54, lane: 11, first: 71, course: 1500, lead: 0.8, goal: 0.74, start: 74 };
const PALETTES = {
  dry: { top: ['#33264f', '#6b3f66', '#b9605a', '#eda05c'], sea: '#7d5a78', far: '#3b2d4c', near: '#1f1a2c', turf: '#4c5a2e', soil: '#cda86a', dark: '#b18a50', light: '#e3c688', dust: '#f0dcae' },
  mud: { top: ['#2b3040', '#454c5c', '#6c7078', '#959488'], sea: '#59636c', far: '#2f3a3f', near: '#1a2224', turf: '#34452c', soil: '#7b5b3a', dark: '#5b4028', light: '#96764f', dust: '#4a3320' },
  dew: { top: ['#101a3a', '#1b2c55', '#2c4a72', '#4d7590'], sea: '#33567a', far: '#16283f', near: '#0c1626', turf: '#24473b', soil: '#8d9273', dark: '#707a5f', light: '#b4bd97', dust: '#cdeef2' },
};
function drawPalm(pen, x, foot, height, color) {
  Array.from({ length: height }, (_, n) => n).forEach((n) => dot(pen, color, x + (n * n) / (height * 7), foot - n, n < height * 0.35 ? 3 : 2));
  const crownX = x + height / 7;
  const crownY = foot - height;
  [[-1, 0.9, 13], [1, 0.9, 14], [-1, 0.35, 15], [1, 0.35, 15], [-1, -0.2, 12], [1, -0.2, 12], [0.3, 1.2, 8]].forEach(([side, rise, reach]) => Array.from({ length: reach }, (_, n) => n).forEach((n) => {
    const y = crownY - rise * n + n * n * 0.085;
    dot(pen, color, crownX + side * n, y, 2, 2);
    if (n % 2 === 0 && n > 2) dot(pen, color, crownX + side * n, y, 1, 4);
  }));
  dot(pen, color, crownX - 2, crownY + 1, 5, 3);
}
const TILE = { sky: 256, palms: 288, soil: 128 };
function sceneOf(ground) {
  const p = PALETTES[ground];
  const random = mulberry(77);
  const skyCanvas = canvasOf(TILE.sky, VIEW.rail);
  const sky = skyCanvas.getContext('2d');
  p.top.forEach((color, n) => { dot(sky, color, 0, n * 11, TILE.sky, 12); if (n) Array.from({ length: TILE.sky / 2 }, (_, x) => dot(sky, color, x * 2, n * 11 - 1)); });
  dot(sky, p.sea, 0, 41, TILE.sky, 13);
  Array.from({ length: 26 }, () => dot(sky, p.top[3], random() * TILE.sky, 42 + random() * 9, 3 + random() * 7));
  if (ground === 'dew') Array.from({ length: 30 }, () => dot(sky, '#dfe9ff', random() * TILE.sky, random() * 26));
  if (ground !== 'mud') [[5, 0], [9, 1], [11, 2], [12, 4], [12, 8], [11, 10], [9, 11], [5, 12]].forEach(([w, y]) => dot(sky, ground === 'dew' ? '#f4f0cf' : '#ffd98a', 176 - w / 2, 10 + y, w, y === 4 ? 4 : 1)); // 月と夕日
  if (ground === 'mud') Array.from({ length: 12 }, (_, n) => dot(sky, p.top[1], n * 23 - 6, 6 + random() * 20, 26, 3)); // 低い雲
  const palmsCanvas = canvasOf(TILE.palms, VIEW.rail);
  const palms = palmsCanvas.getContext('2d');
  [20, 58, 86, 140, 186, 214, 254].forEach((x) => drawPalm(palms, x, VIEW.rail, 24 + Math.floor(random() * 10), p.far));
  Array.from({ length: 48 }, (_, n) => dot(palms, p.far, n * 6, VIEW.rail - 5 - random() * 5, 7, 12));
  [38, 118, 232].forEach((x) => drawPalm(palms, x, VIEW.rail, 38 + Math.floor(random() * 5), p.near));
  Array.from({ length: 48 }, (_, n) => dot(palms, p.near, n * 6, VIEW.rail - 2 - random() * 4, 7, 9));
  const soilCanvas = canvasOf(TILE.soil, VIEW.h - VIEW.rail);
  const soil = soilCanvas.getContext('2d');
  dot(soil, p.turf, 0, 0, TILE.soil, 5);
  dot(soil, p.soil, 0, 5, TILE.soil, VIEW.h);
  Array.from({ length: 120 }, () => dot(soil, random() < 0.5 ? p.dark : p.light, random() * TILE.soil, 6 + random() * 70, 1 + random() * 3));
  if (ground === 'mud') [[14, 20, 22], [70, 38, 26], [36, 60, 20], [96, 66, 18]].forEach(([x, y, w]) => { dot(soil, p.dark, x, y, w, 4); dot(soil, '#8fa0a6', x + 2, y + 1, w - 5); });
  if (ground === 'dew') Array.from({ length: 34 }, () => dot(soil, '#e6fbff', random() * TILE.soil, 7 + random() * 66));
  Array.from({ length: FIELD - 1 }, (_, n) => Array.from({ length: 8 }, (__, k) => dot(soil, p.dark, k * 16, VIEW.first - VIEW.rail + n * VIEW.lane + 3, 6)));
  dot(soil, p.turf, 0, VIEW.h - VIEW.rail - 4, TILE.soil, 4);
  return { p, skyCanvas, palmsCanvas, soilCanvas };
}
const scenes = new Map(); // はじめて走る走路だけ描く
const sceneFor = (ground) => { if (!scenes.has(ground)) scenes.set(ground, sceneOf(ground)); return scenes.get(ground); };
const tiled = (pen, canvas, offset, y, width) => { const size = canvas.width; const start = -(((Math.round(offset) % size) + size) % size); Array.from({ length: Math.ceil((width - start) / size) }, (_, n) => pen.drawImage(canvas, start + n * size, y)); };
function drawCan(pen, x, y) { dot(pen, '#1b1510', x - 3, y, 8, 10); dot(pen, '#c9ced2', x - 2, y + 1, 6, 8); dot(pen, '#b5452c', x - 2, y + 3, 6, 4); dot(pen, '#fff', x - 1, y + 1, 1, 8); }
// 残りの缶。奥の柵に、缶を1〜3個つるす
function drawMarker(pen, x, count) {
  dot(pen, '#1b1510', x - 1, VIEW.rail - 25, 3, 31);
  dot(pen, '#1b1510', x - 1, VIEW.rail - 25, 7 + count * 10, 2);
  Array.from({ length: count }, (_, n) => { dot(pen, '#1b1510', x + 8 + n * 10, VIEW.rail - 24, 1, 5); drawCan(pen, x + 7 + n * 10, VIEW.rail - 19); });
  dot(pen, 'rgba(255, 246, 208, 0.6)', x, VIEW.rail + 6, 1, 74);
}
function drawLine(pen, x, isGoal) {
  Array.from({ length: 37 }, (_, n) => [0, 1, 2].forEach((k) => dot(pen, (n + k) % 2 ? '#1b1510' : '#fffbe9', x + k * 2, VIEW.rail + 5 + n * 2, 2, 2)));
  if (!isGoal) return;
  dot(pen, '#1b1510', x, VIEW.rail - 34, 4, 40); dot(pen, '#1b1510', x - 12, VIEW.rail - 34, 28, 11); dot(pen, '#fffbe9', x - 11, VIEW.rail - 33, 26, 9);
  Array.from({ length: 26 }, (_, n) => dot(pen, n % 6 < 3 ? '#c23b22' : '#fffbe9', x - 11 + n, VIEW.rail - 33, 1, 9));
}
// 足元の土ぼこり・泥はね・夜露。時刻だけで決まる
function drawDust(pen, x, y, t, i, color) {
  [0, 1, 2, 3].forEach((n) => { const phase = (t * 3.2 + n * 0.25 + i * 0.17) % 1; dot(pen, color, x + 6 - phase * 15, y - 1 - Math.sin(phase * Math.PI) * 5, phase < 0.5 ? 2 : 1, phase < 0.5 ? 2 : 1); });
}
const cameraAt = (leader, width) => Math.max(-VIEW.start, Math.min(VIEW.course - width * VIEW.goal, leader - width * VIEW.lead));
// 1コマ描く。glow は、念じの「間」の暗さ（0〜1）
export function paintTrack(pen, width, race, t, glow) {
  const { card, speeds, times, effect } = race;
  const { p, skyCanvas, palmsCanvas, soilCanvas } = sceneFor(card.ground);
  const spots = speeds.map((list) => (placeAt(list, t) / 100) * VIEW.course);
  const camera = cameraAt(Math.max(...spots), width);
  tiled(pen, skyCanvas, camera * 0.06, 0, width);
  tiled(pen, palmsCanvas, camera * 0.4, 0, width);
  tiled(pen, soilCanvas, camera, VIEW.rail, width);
  [1, 2, 3].forEach((n) => drawMarker(pen, (VIEW.course * n) / SEGMENTS - camera, SEGMENTS - n));
  drawLine(pen, -camera + 1, false);
  drawLine(pen, VIEW.course - camera, true);
  const drawRunner = (i) => {
    const x = spots[i] - camera - SPRITE.w;
    const y = VIEW.first + i * VIEW.lane;
    const isMoving = t > 0 && t < times[i] + 0.9;
    const frame = isMoving ? Math.floor(spots[i] / 8 + i) % 4 : 1;
    dot(pen, 'rgba(20, 14, 8, 0.35)', x + 5, y - 1, 25, 3);
    if (isMoving) drawDust(pen, x, y, t, i, p.dust);
    const [from, to] = NENS[effect.nen].segments; // 念じが効いている間だけ、うしろに線を引く
    if (effect.reached === i && isMoving && spots[i] > (from * VIEW.course) / SEGMENTS + 40 && spots[i] < ((to + 1) * VIEW.course) / SEGMENTS) [2, 6, 10].forEach((dy, n) => dot(pen, '#fff6d0', x - 14 + ((t * 40 + n * 5) % 8), y - dy - 2, 11));
    pen.drawImage(sheetOf(card.entrants[i]), frame * SPRITE.w, 0, SPRITE.w, SPRITE.h, Math.round(x), y - SPRITE.h + 1, SPRITE.w, SPRITE.h);
  };
  spots.forEach((_, i) => drawRunner(i));
  if (glow > 0) { dot(pen, `rgba(14, 8, 34, ${(0.72 * glow).toFixed(2)})`, 0, 0, width, VIEW.h); if (effect.reached !== null) drawRunner(effect.reached); }
  return { spots, camera };
}
