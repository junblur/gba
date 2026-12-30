// 闇競蜥蜴の蜥蜴の絵。4つの体形と12匹の色から、ドットをコードで打つ。人は描かない
import { LIZARDS } from './lizard_race.js';

export const PX = 2; // ドット1つを、画面の2倍で見せる
export const SPRITE = { w: 36, h: 16, frames: 5, nap: 4 };
// k＝線 b＝体 d＝背の模様 l＝腹 e＝目 f・g＝襟
const SHAPES = {
  slim: { hip: 11, shoulder: 23, legTop: 9, rows: ['', '', '..........................kkkk....', '.........................kbbbbkk..', 'k........................kbbbebbk.', 'kk......kkkkkkkkkkkkkkk.kbbbbbbbbk', 'kbkk.kkkbdbbdbbdbbdbbdbkbbbbbkkkk.', '.kbbkbbbbbbbbbbbbbbbbbbbbbbllk....', '..kkbbblllllllllllllllbblkkkk.....', '....kkkkkkkkkkkkkkkkkkkkk.........'] },
  stout: { hip: 9, shoulder: 21, legTop: 10, rows: ['', '', '......................kkkkk.......', '..........kkkkkkkkk..kbbbbbkk.....', '........kkbbdbbdbbdkkbbbbebbbk....', '.......kbbdbbdbbdbbdbbbbbbbbbbk...', 'kkk...kbdbbdbbdbbdbbbbbbbbbbbbk...', 'kbbkkkbbbbbbbbbbbbbbbbbbbbkkkk....', '.kkbbbbbbllllllllllllbblllk.......', '...kkkbbblllllllllllllllkk........', '......kkkkkkkkkkkkkkkkkk..........'] },
  horn: { hip: 9, shoulder: 21, legTop: 9, rows: ['.........................k...k....', '........................kek.kek...', '.........k...k...k...k..kekkkek...', '........kek.kek.kek.kek.kbbbbbkk..', '.......kkekkkekkkekkkekkbbbbebbbk.', 'kk...kkbdbbdbbdbbdbbdbbbbbbbbbbbbk', 'kbkkkbbbbbbbbbbbbbbbbbbbbbbbkkkkk.', '.kbbbbbbblllllllllllllbbbllk......', '..kkkkbbbllllllllllllllllkk.......', '......kkkkkkkkkkkkkkkkkkk.........'] },
  frill: { hip: 9, shoulder: 21, legTop: 9, rows: ['....................kkkk..........', '..................kkffffk.........', '.................kfgfgffgk.kkkk...', '.................kffgfgffkkbbbbkk.', '.........kkkkkkk.kfgffgfgkbbbbebbk', '.......kkbdbbdbbkkffgfgffkbbbbbbbk', 'kk...kkbbbdbbdbbdkfgffgfgkbbbkkkk.', 'kbkkkbbbbbbbbbbbbbkffgffkbbllk....', '.kbbbbbbblllllllllkkfffkkkkkk.....', '..kkkkkkkllllllllllkkkkk..........', '........kkkkkkkkkkkkk.............'] },
};
const LOOKS = {
  hofuku: { b: '#7d9450', d: '#4d6231', l: '#cfd79a' }, deinei: { b: '#8a6238', d: '#543a1f', l: '#c39a68' }, tama: { b: '#8f99a3', d: '#59636e', l: '#d5dce2', f: '#d98a5a', g: '#a14f2c' },
  zanpan: { b: '#d3a13a', d: '#8e6413', l: '#f4e0a0' }, haya: { b: '#d0643f', d: '#8a331b', l: '#f3bf9c' }, yonaki: { b: '#5a5a92', d: '#34345f', l: '#b3b3dd', f: '#c9b4e6', g: '#7a5fb0' },
  karagenki: { b: '#e6c63a', d: '#b05f1d', l: '#fff0a8' }, tomawari: { b: '#4f9a86', d: '#27594d', l: '#b9e2d3' }, nurenezumi: { b: '#6f7f8c', d: '#3c4a56', l: '#a9c3d2' },
  nabezoko: { b: '#5b5049', d: '#2f2823', l: '#94857a' }, okitegami: { b: '#e9dfc4', d: '#a3946c', l: '#fffaf0' }, inokori: { b: '#a76b8c', d: '#6a3b57', l: '#e3bcd0' },
};
// 枠の色。独自の6色
export const CAPS = [{ bg: '#c23b22', ink: '#fff' }, { bg: '#f3ead2', ink: '#111' }, { bg: '#1f7a6d', ink: '#fff' }, { bg: '#f2b61c', ink: '#111' }, { bg: '#5b3f98', ink: '#fff' }, { bg: '#4a3a2c', ink: '#fff' }];
export const canvasOf = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
export const dot = (pen, color, x, y, w = 1, h = 1) => { pen.fillStyle = color; pen.fillRect(Math.round(x), Math.round(y), w, h); };
const LEG_STRIDE = [[-4, 4], [1, 0], [4, -4], [0, 1]]; // 走りの4コマ。[手前の足, 奥の足] の開き
function drawLeg(pen, x, y, lean, colors, isLifted) {
  const length = isLifted ? 3 : 5;
  Array.from({ length }, (_, n) => n).forEach((n) => { const at = x + Math.round((lean * n) / 4); dot(pen, colors.k, at - 1, y + n, 4); dot(pen, colors.b, at, y + n, 2); });
  dot(pen, colors.k, x + lean - 1, y + length - 1, 5);
}
function spriteOf({ id, shape }) {
  const canvas = canvasOf(SPRITE.w * SPRITE.frames, SPRITE.h);
  const pen = canvas.getContext('2d');
  const colors = { k: '#1b1510', e: '#fff', ...LOOKS[id] };
  const { rows, hip, shoulder, legTop } = SHAPES[shape];
  Array.from({ length: SPRITE.frames }, (_, frame) => {
    const isNap = frame === SPRITE.nap;
    const left = frame * SPRITE.w + 1;
    const lift = isNap ? SPRITE.h - rows.length : frame % 2;
    const [near, far] = LEG_STRIDE[frame % 4];
    const shade = { k: colors.k, b: colors.d };
    if (!isNap) { drawLeg(pen, left + hip + 2, legTop + lift - 1, far, shade, frame % 2 === 1); drawLeg(pen, left + shoulder + 1, legTop + lift - 1, near, shade, frame % 2 === 1); }
    rows.forEach((row, y) => [...row].forEach((mark, x) => { if (mark !== '.') dot(pen, isNap && mark === 'e' && x > 24 && y > 3 ? colors.k : colors[mark], left + x, y + lift); }));
    if (!isNap) { drawLeg(pen, left + hip - 1, legTop + lift, near, colors, false); drawLeg(pen, left + shoulder - 2, legTop + lift, far, colors, false); }
  });
  return canvas;
}

let sheets = null; // はじめて使うときに、1回だけ描く
export const sheetOf = (id) => (sheets ??= LIZARDS.map(spriteOf))[id];
const urls = new Map();
// HTML に置く絵。画面のない所（テスト）では、空にする
export function sheetUrl(id) {
  if (typeof document === 'undefined') return '';
  if (!urls.has(id)) urls.set(id, sheetOf(id).toDataURL());
  return urls.get(id);
}
