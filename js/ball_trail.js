// 上から見た守備の画面に描く、地面のくせで向きが変わった球の、通った跡（fielding_view.js が使う）
const INK = [30, 24, 34];
const TRAIL = { straight: [255, 252, 238], bent: [255, 214, 64] };

// path は、球が通った所を、時刻の順に並べた画面の位置。at は向きが変わった所、since はそれからの時間（まだなら負）
export function paintTrail(put, { before, at, after }, since) {
  const dot = ([x, y], color) => {
    for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) put(Math.round(x) + i, Math.round(y) + j, i >= 0 && i < 2 && j >= 0 && j < 2 ? color : INK);
  };
  const line = (points, color) => { // 6ドットおきに点を打つ
    let last = points[0];
    for (const point of points) if (Math.hypot(point[0] - last[0], point[1] - last[1]) >= 6) { dot(point, color); last = point; }
  };
  line(before, TRAIL.straight);
  if (since < 0) return;
  line(after, TRAIL.bent);
  const q = since / 620;
  if (q < 1) for (let k = 0; k < 8; k++) { // 向きが変わった所から、四方へ広がる印
    const [cos, sin] = [Math.cos((k * Math.PI) / 4 + 0.4), Math.sin((k * Math.PI) / 4 + 0.4)];
    for (let r = 6 + 6 * q; r < 6 + 6 * q + 7 * (1 - q); r += 0.7) for (const i of [0, 1]) put(Math.round(at[0] + cos * r) + i, Math.round(at[1] + sin * r), TRAIL.bent);
  }
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (Math.abs(i) + Math.abs(j) < 4) put(Math.round(at[0]) + i, Math.round(at[1]) + j, Math.abs(i) + Math.abs(j) === 3 ? INK : TRAIL.bent); // 角の印は、残しておく
}
