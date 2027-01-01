// 打席の結果から、そこへ至るまでの1球ごとの判定を作る。結果そのもの（打率など）には影響しない。
// 4つ目のボールは四球の「最後の1球」なので、ここで作る並びのボールは3つまで。

const MAX_BALLS = 3;
const MAX_STRIKES = 2; // 決着の前までに取れる数
const MAX_CALLS = 6;
const LONG_CALLS = 4;
const FINISH_CHANCE = 0.38; // 決着できるカウントで、次の球が最後になる割合
const [LONG_FINISH, LONG_MAX] = [0.2, 8]; // 粘る打席
const SPOTS = 3; // コースの種類の数（位置は duel_motion.js）
const CALLS = [
  { call: 'ball', weight: 42 },
  { call: 'looking', weight: 20 },
  { call: 'swinging', weight: 14 },
  { call: 'foul', weight: 24 },
];

function canCall(call, { balls, strikes }) {
  if (call === 'ball') return balls < MAX_BALLS;
  return call === 'foul' || strikes < MAX_STRIKES;
}

// 結果を決められるカウントか。初球では決着させない
function canFinish(kind, calls, { balls, strikes }) {
  if (kind === 'strikeout') return strikes === MAX_STRIKES;
  if (kind === 'walk') return balls === MAX_BALLS;
  return calls.length > 0;
}

function pickCall(count, random) {
  const choices = CALLS.filter(({ call }) => canCall(call, count));
  let rest = random() * choices.reduce((sum, { weight }) => sum + weight, 0);
  return (choices.find(({ weight }) => (rest -= weight) < 0) ?? choices[choices.length - 1]).call;
}

function nextCount(call, { balls, strikes }) {
  if (call === 'ball') return { balls: balls + 1, strikes };
  return { balls, strikes: Math.min(MAX_STRIKES, strikes + 1) };
}

// 最後の1球を除いた判定の並び。balls・strikes は、その球のあとのカウント。
// isLong は、打者が粘る作戦（feint_tactics.js の消耗戦）のとき
export function rollPitchCalls(kind, random = Math.random, isLong = false) {
  const [finish, most] = isLong ? [LONG_FINISH, LONG_MAX] : [FINISH_CHANCE, MAX_CALLS];
  const calls = [];
  let count = { balls: 0, strikes: 0 };
  for (;;) {
    if (canFinish(kind, calls, count) && (calls.length >= most || random() < finish)) return calls;
    // 四球の打席が長引いたら、ボールを続けて決着へ進める
    const mustWalk = kind === 'walk' && calls.length >= LONG_CALLS && count.balls < MAX_BALLS;
    const picked = mustWalk ? 'ball' : pickCall(count, random);
    const call = isLong && picked === 'swinging' ? 'looking' : picked; // 粘る打者は、空振りせずに見送る
    count = nextCount(call, count);
    calls.push({ call, ...count, spot: Math.floor(random() * SPOTS) });
  }
}
