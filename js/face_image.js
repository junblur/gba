// 選手の顔（胸から上）を、試合と同じ絵から作る。1人につき1回だけ描いて、使い回す
import { composeFace } from './duel_view.js';
import { lookOf } from './player_looks.js';

const SIZE = { width: 64, height: 64 };
const cache = new Map();

function paint(look) {
  const { w, h, data } = composeFace(look, null, undefined, SIZE);
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  canvas.getContext('2d').putImageData(new ImageData(data, w, h), 0, 0);
  return canvas.toDataURL();
}

// 絵を作れない所（試験など）では、空の場所だけを返す
export function renderFace(id) {
  const look = lookOf(id);
  try {
    if (!cache.has(look)) cache.set(look, paint(look));
    return `<img class="face-img" src="${cache.get(look)}" alt="">`;
  } catch {
    return '<i class="face-img"></i>';
  }
}
