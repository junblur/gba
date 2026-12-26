// 時刻ごとの姿勢を、なめらかな曲線でつなぐ。行きすぎて戻る動きが出ないよう、傾きを決める（単調な3次補間）
function slopesOf(times, values) {
  const last = times.length - 1;
  const rise = times.slice(1).map((time, i) => (values[i + 1] - values[i]) / (time - times[i]));
  return times.map((_, i) => {
    if (i === 0 || i === last) return 0;
    const [before, after] = [rise[i - 1], rise[i]];
    if (before * after <= 0) return 0; // 向きが変わる所では、いったん止まる
    const [w1, w2] = [2 * (times[i + 1] - times[i]) + (times[i] - times[i - 1]), (times[i + 1] - times[i]) + 2 * (times[i] - times[i - 1])];
    return (w1 + w2) / (w1 / before + w2 / after);
  });
}

// keys は { at, ...値 } を時刻の順に並べたもの。戻り値は、時刻から姿勢を返す関数
export function createCurve(keys, names) {
  const times = keys.map(({ at }) => at);
  const tracks = names.map((name) => {
    const values = keys.map((key) => key[name]);
    return { name, values, slopes: slopesOf(times, values) };
  });
  return (ms) => {
    const next = times.findIndex((time) => time > ms);
    if (next <= 0) return Object.fromEntries(tracks.map(({ name, values }) => [name, values[next === 0 ? 0 : values.length - 1]]));
    const span = times[next] - times[next - 1];
    const q = (ms - times[next - 1]) / span;
    const [q2, q3] = [q * q, q * q * q];
    return Object.fromEntries(tracks.map(({ name, values, slopes }) => [name,
      (2 * q3 - 3 * q2 + 1) * values[next - 1] + (q3 - 2 * q2 + q) * span * slopes[next - 1]
      + (3 * q2 - 2 * q3) * values[next] + (q3 - q2) * span * slopes[next]]));
  };
}
