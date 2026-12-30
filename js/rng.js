// シード付き乱数（mulberry32）。同じシードなら同じ列になる。
// 状態は1つの整数で持つので、保存して続きから再開できる。
export function createRng(seed) {
  let a = seed | 0;

  // 0以上1未満の乱数を1つ返し、状態を進める
  function next() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // 状態は0以上2^32未満の整数として取り出す
  function getState() {
    return a >>> 0;
  }

  // 保存した状態に戻す
  function setState(s) {
    a = s | 0;
  }

  return { next, getState, setState };
}

// 乱数を種から作って run を動かす。終わったら、元の乱数に戻す
export function withSeed(seed, run) {
  const { random } = Math;
  Math.random = createRng(seed).next;
  try {
    return run();
  } finally {
    Math.random = random;
  }
}
