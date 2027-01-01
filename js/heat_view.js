// 打席の絵に重ねる、汗と炎。いつ出すかは heat.js が決める。炎は人のうしろ、汗は人の前に描く
const FLAMES = { own: [[196, 38, 20], [255, 122, 30], [255, 226, 110]], foe: [[36, 62, 190], [60, 150, 246], [196, 240, 255]] }; // 味方は赤、相手は青。外側から順に
const [SWEAT, SWEAT_LIGHT, SWEAT_EDGE] = [[120, 200, 244], [226, 246, 255], [44, 104, 160]];
const TONGUES = [[-0.92, 0.5, 0.26], [-0.62, 0.76, 0.34], [-0.22, 0.94, 0.38], [0.2, 1, 0.38], [0.6, 0.8, 0.34], [0.92, 0.54, 0.26]]; // 炎の舌。[横の位置, 高さ, 太さ]
const noise = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;

function blend(img, x, y, color, share) {
  if (x < 0 || y < 0 || x >= img.w || y >= img.h) return;
  const i = (y * img.w + x) * 4;
  for (let k = 0; k < 3; k++) img.data[i + k] += (color[k] - img.data[i + k]) * share;
}
function put(img, x, y, color) {
  if (x >= 0 && y >= 0 && x < img.w && y < img.h) img.data.set(color, (y * img.w + x) * 4);
}

// 体をつつんで燃え上がる炎。foot は足元、wide は半分の幅、tall は高さ
export function paintFlame(img, { x, foot, wide, tall }, { isOwn, flame: level, ms }) {
  if (!level) return;
  const [dark, mid, light] = FLAMES[isOwn ? 'own' : 'foe'];
  const size = level > 1 ? 1.16 : 1;
  const half = wide * size;
  const tongues = TONGUES.map(([at, high, thick], i) => ({
    at: at * half, high: tall * size * high * (1 + 0.1 * Math.sin(ms / 88 + i * 2.1) + 0.06 * Math.sin(ms / 43 + i * 4.7)), thick: half * thick, seed: i * 1.7,
  }));
  const top = Math.ceil(Math.max(...tongues.map(({ high }) => high)));
  for (let up = 0; up < top; up++) for (let dx = Math.ceil(-half * 1.25); dx <= half * 1.25; dx++) {
    let depth = 9; // 炎のふちまでの近さ。0が芯で、1がふち
    for (const { at, high, thick, seed } of tongues) {
      const q = up / high;
      if (q >= 1) continue;
      const wide = thick * (1 - q) ** 0.8 * (1 + 0.5 * Math.sin(Math.PI * Math.min(1, q * 1.6))); // 下がふくらみ、先がとがる
      const center = at * (1 - 0.25 * q) + Math.sin(ms / 150 + seed + q * 4) * 6 * q;
      depth = Math.min(depth, Math.abs(dx - center) / Math.max(wide, 0.1) + q * 0.28);
    }
    if (depth >= 1) continue;
    blend(img, Math.round(x + dx), foot - up, depth > 0.8 ? dark : depth > 0.46 ? mid : light, depth > 0.8 ? 0.88 : 0.78);
  }
  for (let i = 0; i < 9 * level; i++) { // 舞い上がる火の粉
    const age = (ms / (700 + noise(i) * 500) + noise(i + 9)) % 1;
    const px = Math.round(x + (noise(i + 3) - 0.5) * half * 2.2 + Math.sin(ms / 160 + i) * 4);
    const py = Math.round(foot - tall * size * (0.2 + age * 1.1));
    const dot = age < 0.6 ? 2 : 1;
    for (let j = 0; j < dot; j++) for (let k = 0; k < dot; k++) put(img, px + k, py + j, age < 0.45 ? light : mid);
  }
}

// しずく。上がとがって、下がまるい
const DROPS = [['.e.', 'ele', 'ewe', '.e.'], ['..e..', '.ewe.', '.ewe.', 'elwwe', 'ewwwe', '.eee.']];
const TONES = { e: SWEAT_EDGE, w: SWEAT, l: SWEAT_LIGHT };
function drop(img, x, y, isBig) {
  DROPS[Number(isBig)].forEach((row, j) => [...row].forEach((tone, i) => { if (TONES[tone]) put(img, x + i - 1, y + j, TONES[tone]); }));
}

// 頭から落ちる汗。head は [頭の中心の横, 頭の上, あごの高さ, 頭の半分の幅]。sweat が2なら、滝のように流れ、足元にたまる
export function paintSweat(img, { head: [x, top, chin, half], foot }, { sweat, ms }) {
  if (!sweat) return;
  const many = sweat > 1;
  for (let i = 0; i < (many ? 10 : 3); i++) { // 顔のふちを伝い、あごから足元へ落ちる
    const age = (ms / (many ? 640 : 1300) + noise(i + 2)) % 1;
    const side = i % 2 ? 1 : -1;
    const from = x + side * half * (0.62 + noise(i + 5) * 0.4);
    const y = top + (chin - top) * 0.3 + (foot - top - (chin - top) * 0.3) * age ** 1.5;
    drop(img, Math.round(from + side * 5 * age), Math.round(y), many && i % 3 > 0);
  }
  if (!many) return;
  for (let i = 0; i < 6; i++) { // 頭から、左右へ飛び散る
    const age = (ms / 520 + i / 6) % 1;
    const side = i % 2 ? 1 : -1;
    drop(img, Math.round(x + side * (half + 3 + age * 17)), Math.round(top + 9 + (i % 3) * 5 - 15 * age + 30 * age * age), false);
  }
  for (let j = -2; j <= 2; j++) for (let i = -20; i <= 20; i++) if ((i / 20) ** 2 + (j / 2.4) ** 2 < 1) blend(img, Math.round(x + i), foot + j, SWEAT, 0.55); // 足元の水たまり
}
