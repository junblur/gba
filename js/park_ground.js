// 打席の画面の、柵の継ぎ板・刈った芝の縞・箒の筋（duel_view.js の背景で使う）。put と rect は、duel_view.js の筆
const INK = [58, 24, 18];

// 継ぎ板で直した所（横の割合・幅・上の板か下の板か）
const FENCE_PATCHES = [[0.04, 19, 0], [0.24, 24, 1], [0.47, 15, 0], [0.71, 26, 1], [0.86, 17, 0]];
export function drawFencePatches(rect, img, { top: fenceY, bottom: grassY }, color) {
  for (const [x, w, row] of FENCE_PATCHES) {
    const left = Math.round(img.w * x);
    const top = row ? fenceY + 8 : fenceY;
    const bottom = row ? grassY : fenceY + 9;
    rect(img, left, top, left + w, bottom, INK);
    rect(img, left + 1, top + 1, left + w - 1, bottom - 1, color);
    for (const nail of [left + 3, left + w - 4]) rect(img, nail, top + 3, nail + 1, top + 4, INK);
  }
}

// 本塁から外野へ広がる、刈りそろえた芝の縞
const MOWN = { width: 22, spread: 0.035 };
export function drawMownGrass(put, img, { plate, top }, [light, dark]) {
  for (let y = top; y < img.h; y++) {
    const width = MOWN.width * (1 + (y - top) * MOWN.spread);
    for (let x = 0; x < img.w; x++) put(img, x, y, Math.floor((x - plate) / width) % 2 ? dark : light);
  }
}

// 土のふちに沿って、箒で掃いた筋。ところどころで切る
const RAKED = { from: 8, step: 7, gap: 9 };
export function drawRakeMarks(put, img, plate, dirtY, color) {
  for (let inset = RAKED.from; inset < 60; inset += RAKED.step) {
    for (let x = 0; x < img.w; x++) {
      const y = Math.round(dirtY - (94 - inset) * Math.sqrt(Math.max(0, 1 - ((x - plate) / (258 - inset)) ** 2)));
      if ((x + inset * 5) % (RAKED.gap * 4) >= RAKED.gap) put(img, x, y, color);
    }
  }
}
