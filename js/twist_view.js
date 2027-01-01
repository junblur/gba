// 竜巻（トルネード）で、体をひねって胸と顔をこちらへ向けた投手。手前の投手にはうしろ姿の部品しかないので、打者の部品を伸ばして使う
import { NEAR_SCALE } from './soldier_art.js';

// 体と頭の向き。side は斜め、front は正面。isLeft なら、一塁のほう（画面の左）を向く
const VIEWS = {
  twist: { core: 'side', head: 'side' }, front: { core: 'front', head: 'front' }, over: { core: 'side', head: 'side', isLeft: true },
  peek: { core: 'side', head: 'front', isLeft: true }, // 頭が先に戻り、打者のほうをうかがう
};
export const isTwisted = ({ back }) => Boolean(VIEWS[back]);
export const twistedView = ({ back }) => VIEWS[back];

// 部品を NEAR_SCALE 倍に伸ばして描く。打者の部品は左向きなので、三塁側の右を向かせるときは、左右を返す
// clipX があれば、それより右だけを描く
function drawGrown(pen, name, x, y, lean, waist, isLeft, clipX = -Infinity) {
  const { w, h, ox, oy, data } = pen.sprite(name);
  const [wide, high] = [w, h].map((size) => Math.round(size * NEAR_SCALE));
  const [left, top] = [Math.round(x + (isLeft ? ox : -(ox + w)) * NEAR_SCALE), Math.round(y + oy * NEAR_SCALE)];
  const from = (i, size) => Math.min(size - 1, Math.floor((i + 0.5) / NEAR_SCALE));
  for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) {
    const at = (from(j, h) * w + (isLeft ? from(i, w) : w - 1 - from(i, w))) * 4;
    const px = left + i + Math.round((waist - top - j) * lean);
    if (data[at + 3] && px > clipX) pen.dot(px, top + j, data.subarray(at, at + 3));
  }
}

// よそ見（伝説ノ型）。うしろ頭の右がわだけを顔にして、三塁のほうを向いた横顔に見せる
export const drawProfile = (pen, face, { x, y }, lean, waist) => drawGrown(pen, face, x - 5, y, lean, waist, false, x + 3);

// 打者のうしろ姿。手前の投手の部品を、打者の大きさに縮めて描く
export function drawBehind(pen, name, x, y, lean, pivotY) {
  const { w, h, ox, oy, data } = pen.sprite(name);
  const size = 1 / NEAR_SCALE;
  const [left, top] = [Math.round(x + ox * size), Math.round(y + oy * size)];
  for (let j = 0; j < Math.floor(h * size); j++) for (let i = 0; i < Math.floor(w * size); i++) {
    const at = (Math.floor(j * NEAR_SCALE) * w + Math.floor(i * NEAR_SCALE)) * 4;
    if (data[at + 3]) pen.dot(left + i + Math.round((pivotY - top - j) * lean), top + j, data.subarray(at, at + 3));
  }
}

// 足・体・頭・上げた足・手・グラブの順に重ねる。ふつうの投げ方と違い、手とグラブは体より手前に来る
export function drawTwisted(pen, { core, head }, form, { at, place, drawThrowHand, waist, neck }) {
  place('foot_right', form.pivotX, form.pivotY - 1);
  for (const [name, dx, dy] of [[core, form.hipX, form.hipY], [head, form.headX, form.headY]]) {
    const { x, y } = at(dx, dy - neck);
    drawGrown(pen, name, x, y, form.lean, waist, VIEWS[form.back].isLeft);
  }
  place('foot_right', form.frontX, form.frontY - 1);
  drawThrowHand();
  place('glove', form.gloveX, form.gloveY);
}
