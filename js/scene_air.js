// 試合画面の空気。森を揺らす風と、遠くのかすみ。
// 風は1つだけにして、左から右へ順に届かせる。動きは1ドット単位で、1秒に8回だけ変える（細かくちらつかせない）。
const HOLD_MS = 125;
const MAX_SWAY = 3; // いちばん上が動くドット数
const GUSTS = [
  { periodMs: 4200, length: 420, share: 0.6 },
  { periodMs: 2600, length: 260, share: 0.4 },
];
const HAZE = { color: [184, 232, 250], share: 0.2 };

// 横位置 x の風の強さ（-1〜1）
export function windAt(x, ms) {
  const heldMs = Math.floor(ms / HOLD_MS) * HOLD_MS;
  return GUSTS.reduce((sum, { periodMs, length, share }) =>
    sum + share * Math.sin((heldMs / periodMs - x / length) * Math.PI * 2), 0);
}

// 上から bottom 行目までを風で横にずらす。葉先ほど大きく、茂みや幹の根元はほとんど動かさない。base は揺れる前の絵
export function swayTrees(img, base, bottom, ms, maxSway = MAX_SWAY) {
  const winds = Array.from({ length: img.w }, (_, x) => windAt(x, ms));
  for (let y = 0; y < bottom; y++) {
    const reach = maxSway * (1 - y / bottom) ** 2;
    for (let x = 0; x < img.w; x++) {
      const from = Math.min(img.w - 1, Math.max(0, x - Math.round(winds[x] * reach)));
      const to = (y * img.w + x) * 4;
      const at = (y * img.w + from) * 4;
      if (base.data[at + 3]) for (let i = 0; i < 3; i++) img.data[to + i] = base.data[at + i]; // 透ける所は、うしろの空を残す
    }
  }
}

// 遠くの景色を空の色に寄せて、手前の人物を目立たせる
export function hazeColor(color) {
  return HAZE.color.map((sky, i) => Math.round(color[i] + (sky - color[i]) * HAZE.share));
}
