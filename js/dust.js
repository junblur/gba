// 試合画面の土ぼこり。勢いよく出てすぐ遅くなり、広がりながら薄れて消える。
// 乱数は使わず、同じ時刻なら必ず同じ形にする。
export const DUST_MS = 560;
const FADE = [0.9, 0.8, 0.64, 0.42, 0.2]; // 時間とともに薄くする段階
const DRAG = 3.2; // 大きいほど、すぐに失速する
const START = 0.5; // 足やミットに隠れないよう、行き先までのこの割合の所から出す
const UNDERSIDE = 0.3; // この割合より下は陰の色にする

// puffs は粒ごとの、横と上へ進むドット数と、消える直前の半径
const KINDS = {
  // 投手が踏み込んだ足元
  stride: {
    light: [255, 240, 208], shade: [238, 208, 158],
    puffs: [{ x: -30, y: 1, r: 4 }, { x: -20, y: 5, r: 6 }, { x: 18, y: 13, r: 5 }, { x: 27, y: 9, r: 8 }, { x: 38, y: 4, r: 7 }, { x: 48, y: 0, r: 4 }],
  },
  // 球を受けた捕手のミット
  mitt: {
    light: [252, 244, 224], shade: [230, 212, 180],
    puffs: [{ x: -25, y: 1, r: 4 }, { x: -18, y: 4, r: 6 }, { x: -13, y: 10, r: 4 }, { x: 14, y: 12, r: 3 }, { x: 18, y: 6, r: 6 }, { x: 26, y: 2, r: 5 }],
  },
};

// 出てから ageMs 後の、粒の位置・大きさ・濃さ。出る前と消えたあとは空
export function dustPuffs(kind, ageMs) {
  if (ageMs < 0 || ageMs >= DUST_MS) return [];
  const q = ageMs / DUST_MS;
  const spread = (1 - Math.exp(-DRAG * q)) / (1 - Math.exp(-DRAG));
  const reach = START + (1 - START) * spread;
  const alpha = FADE[Math.floor(q * FADE.length)];
  return KINDS[kind].puffs.map(({ x, y, r }) => ({
    x: Math.round(x * reach),
    y: Math.round(-y * reach),
    r: Math.max(2, Math.round(r * (0.4 + 0.6 * spread))),
    alpha,
  }));
}

// 粒が重なっても濃くならないよう、1画素につき1回だけ混ぜる
export function drawDust(img, kind, x, y, ageMs) {
  const { light, shade } = KINDS[kind];
  const touched = new Set();
  for (const puff of dustPuffs(kind, ageMs)) {
    const [cx, cy] = [Math.round(x) + puff.x, Math.round(y) + puff.y];
    for (let dy = -puff.r; dy <= puff.r; dy++) {
      for (let dx = -puff.r; dx <= puff.r; dx++) {
        const [px, py] = [cx + dx, cy + dy];
        const at = (py * img.w + px) * 4;
        if (Math.hypot(dx, dy) > puff.r + 0.3 || px < 0 || py < 0 || px >= img.w || py >= img.h || touched.has(at)) continue;
        touched.add(at);
        const color = dy > puff.r * UNDERSIDE ? shade : light;
        for (let i = 0; i < 3; i++) img.data[at + i] += (color[i] - img.data[at + i]) * puff.alpha;
      }
    }
  }
}
