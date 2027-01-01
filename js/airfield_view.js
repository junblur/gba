// 柵のない球場「前線飛行場」の地面の絵。打席の画面では地平線まで続く草原、上から見た画面では外野の奥の滑走路と、とまっている飛行機。
// 遠くの格納庫や飛行機は airfield_park_art.js、決まりは park_traits.js の OPEN
const rollOf = (a, b) => Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1;

// 打席の画面。top（地平線）から bottom（いつもの芝の始まり）まで
export function paintMeadow(put, { w, top, bottom }, { far, strip, stripMark, grass }) {
  for (let y = top; y < bottom; y++) for (let x = 0; x < w; x++) {
    const isStrip = y >= top + 4 && y < top + 9; // 遠くの滑走路
    const base = isStrip ? strip : y < top + 4 ? far : grass[y < bottom - 4 ? 1 : 0];
    put(x, y, isStrip && y === top + 6 && Math.floor((x + 5) / 9) % 3 === 0 ? stripMark : rollOf(x, y) > 0.9 && !isStrip ? far : base);
  }
}

// 上から見た飛行機。p 機体, d 影の側, g 風防, w プロペラ
const PLANE = [
  '........ww........', '.......pddp.......', '.......pddp.......', 'pppppppppppppppppp', 'pppppppppppppppppd', '.dddddddggddddddd.', '.......pggd.......', '........pd........', '........pd........', '......pppppd......', '......ddddd.......',
];
const PARKED = [[0.27, 3], [0.4, 3], [0.6, 3], [0.73, 3]]; // 横の割合と縦

// 滑走路に並ぶ、飛び立つ前の戦闘機。鼻は画面の右。打球や外野手と重ならないよう、左右の端に置く（横の割合）。実在の機体の印は付けない
const LINED = [0.065, 0.165, 0.845, 0.945];
const PROP = [5, 3, 1]; // 回っているプロペラの、見える長さ
function fighterAt(put, cx, cy, [body, dark, glass, wood, light], beat) {
  const span = (x0, x1, y, color) => { for (let x = Math.round(x0); x <= x1; x++) put(cx + x, cy + y, color); };
  for (let y = -9; y <= 9; y++) { // 主翼。先ほど細い
    const far = Math.abs(y) / 9;
    span(-2 + far * 2, 5 - far * 2, y, y > 0 ? dark : body);
    put(cx + Math.round(5 - far * 2), cy + y, light);
  }
  for (let y = -4; y <= 4; y++) span(-11 + Math.abs(y) * 0.4, -8, y, y > 0 ? dark : body); // 尾翼
  for (let y = -2; y <= 2; y++) span(Math.abs(y) === 2 ? -4 : -11, Math.abs(y) === 2 ? 7 : 9, y, y === 2 ? dark : y === -2 ? light : body); // 胴
  span(-1, 3, 0, glass);
  span(0, 2, -1, glass);
  for (let y = -PROP[beat]; y <= PROP[beat]; y++) put(cx + 11, cy + y, wood);
  put(cx + 10, cy, dark);
}

// 上から見た画面の、いちばん下の地面。柵も客席もない。beat は、プロペラの回り方（0〜2）
export function paintAirfield(put, width, height, { grass, long, strip, stripEdge, stripMark, plane, shade }, beat = 0) {
  const home = [width / 2, 192];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const radius = Math.hypot((x - home[0]) * 0.8, (y - home[1]) * 1.25);
    const wild = (150 - radius) / 40 + rollOf(x >> 1, y >> 1) * 0.9; // 遠いほど、草が伸びている
    put(x, y, wild < 0.2 && rollOf(x, y) > 0.35 ? long : grass[Math.floor(radius / 15) % 2]);
  }
  const [from, to] = [17, 40]; // 滑走路。土を固めただけで、段はなく、球はその上も転がる
  for (let y = from; y <= to; y++) for (let x = 0; x < width; x++) {
    const isEdge = y === from || y === to || (y < from + 2 || y > to - 2) && rollOf(x, y) > 0.55;
    put(x, y, isEdge ? stripEdge : (y === 28 || y === 29) && Math.floor(x / 11) % 2 === 0 ? stripMark : strip);
  }
  const under = [0, 1, 2].map((i) => Math.round(strip[i] * 0.72));
  for (const share of LINED) {
    const cx = Math.round(width * share);
    fighterAt(put, cx + 2, 31, [under, under, under, under, under], beat);
    fighterAt(put, cx, 28, plane, beat);
  }
  for (const [share, top] of PARKED) {
    const left = Math.round(width * share) - 9;
    const colors = { p: plane[0], d: plane[1], g: plane[2], w: plane[3] };
    PLANE.forEach((row, j) => [...row].forEach((code, i) => { if (code !== '.') put(left + i + 2, top + j + 2, shade); }));
    PLANE.forEach((row, j) => [...row].forEach((code, i) => { if (code !== '.') put(left + i, top + j, colors[code]); }));
  }
  for (let i = 0; i < 46; i++) { // 草むら
    const [x, y] = [Math.round(rollOf(i, 3) * width), 46 + Math.round(rollOf(i, 7) * 70)];
    for (let k = -2; k <= 2; k++) put(x + k, y - ((k + 2) % 2), long);
  }
}

