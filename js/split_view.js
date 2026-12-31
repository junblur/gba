// 同時に起きた2つの場面を、上下に分けて1枚の絵にする（重盗）
const BAND = { h: 99, top: 97, gap: 2 }; // 1段の高さ・元の絵の切り取る所・さかい目
const GAP_COLOR = [30, 22, 16];

export function stack(upper, lower) {
  const { w, h } = upper;
  const data = new Uint8ClampedArray(w * h * 4).fill(255);
  for (let i = BAND.h * w * 4; i < (BAND.h + BAND.gap) * w * 4; i += 4) [data[i], data[i + 1], data[i + 2]] = GAP_COLOR;
  [upper, lower].forEach((img, i) => data.set(img.data.subarray(BAND.top * w * 4, (BAND.top + BAND.h) * w * 4), i * (BAND.h + BAND.gap) * w * 4));
  return { w, h, data };
}
